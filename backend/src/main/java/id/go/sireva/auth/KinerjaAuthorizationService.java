package id.go.sireva.auth;

import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.Optional;
import java.util.function.Function;

import id.go.sireva.dashboard.DashboardRepository;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

/**
 * Otorisasi kinerja/pemantauan/laporan berdasarkan peran dan unit penugasan yang sudah ada di profil sesi.
 */
@Service
public class KinerjaAuthorizationService {
    private final AuthSessionService sessions;
    private final AuthService authService;
    private final DashboardRepository dashboardRepository;

    public KinerjaAuthorizationService(
            AuthSessionService sessions,
            AuthService authService,
            DashboardRepository dashboardRepository) {
        this.sessions = sessions;
        this.authService = authService;
        this.dashboardRepository = dashboardRepository;
    }

    public AuthUserResponse requireUser(HttpServletRequest request) {
        long userId = sessions.requireUserId(request);
        return authService.profile(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sesi berakhir."));
    }

    /** Sesi opsional — untuk akses baca publik (mis. cascading) yang tetap memakai jalur sama bila user sudah login. */
    public Optional<AuthUserResponse> optionalUser(HttpServletRequest request) {
        try {
            return Optional.of(requireUser(request));
        } catch (ResponseStatusException ex) {
            if (ex.getStatusCode() == HttpStatus.UNAUTHORIZED) {
                return Optional.empty();
            }
            throw ex;
        }
    }

    public String roleKode(AuthUserResponse user) {
        return AuthAccessResolver.normalizeLegacyRoleKode(user.roleKode(), user.roleId());
    }

    public boolean isSuperAdmin(AuthUserResponse user) {
        return "super_admin".equals(roleKode(user));
    }

    public boolean isVerifikator(AuthUserResponse user) {
        return "verifikator".equals(roleKode(user));
    }

    public boolean canApproveLaporan(AuthUserResponse user) {
        String role = roleKode(user);
        return "verifikator".equals(role) || "super_admin".equals(role);
    }

    public void requireApproveLaporan(AuthUserResponse user) {
        if (!canApproveLaporan(user)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Tidak memiliki kewenangan menyetujui laporan kinerja.");
        }
    }

    public boolean hasLanWideReadAccess(AuthUserResponse user) {
        String role = roleKode(user);
        return "verifikator".equals(role) || "super_admin".equals(role);
    }

    public boolean usesKelompokScope(AuthUserResponse user) {
        String role = roleKode(user);
        return "pimpinan".equals(role) || "user_admin".equals(role);
    }

    /** Penyimpan laporan dari sisi operator unit (bukan pimpinan/user admin/verifikator). */
    public boolean shouldNotifyKelompokOnLaporanSave(AuthUserResponse user) {
        if (user == null) {
            return false;
        }
        if (hasLanWideReadAccess(user)) {
            return false;
        }
        return !usesKelompokScope(user);
    }

    public void requireSuperAdmin(AuthUserResponse user) {
        if (!isSuperAdmin(user)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Hanya Super Admin yang dapat melakukan aksi ini.");
        }
    }

    public void assertVerifikatorSyncStatus(AuthUserResponse user, String status) {
        String normalized = normalizeStatus(status);
        if ("approved".equals(normalized) || "rejected".equals(normalized)) {
            if (!canApproveLaporan(user)) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                        "Hanya verifikator yang dapat memperbarui status disetujui atau dikembalikan.");
            }
        }
    }

    public void requireUnitKerjaIdAccess(AuthUserResponse user, Long unitKerjaId) {
        if (unitKerjaId == null || unitKerjaId <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unit kerja wajib ditentukan.");
        }
        if (hasLanWideReadAccess(user)) {
            return;
        }
        if (usesKelompokScope(user)) {
            assertKelompokContainsUnit(user, unitKerjaId);
            return;
        }
        assertSameUnitKerjaId(user, unitKerjaId);
    }

    public void requireUnitKerjaNameAccess(AuthUserResponse user, String unitKerjaName) {
        if (unitKerjaName == null || unitKerjaName.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unit kerja wajib ditentukan.");
        }
        if (hasLanWideReadAccess(user)) {
            return;
        }
        if (usesKelompokScope(user)) {
            assertKelompokContainsUnitName(user, unitKerjaName.trim());
            return;
        }
        String assigned = user.unitKerja();
        if (assigned == null || assigned.isBlank() || !unitNameMatches(assigned, unitKerjaName)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Tidak memiliki akses ke unit kerja tersebut.");
        }
    }

    /**
     * Untuk pembacaan daftar: pengguna unit hanya boleh melihat unit sendiri; peran LAN lebar boleh tanpa filter ketat.
     */
    public String effectiveUnitNameFilter(AuthUserResponse user, String requestedUnit) {
        if (hasLanWideReadAccess(user)) {
            return blankToNull(requestedUnit);
        }
        if (usesKelompokScope(user)) {
            return blankToNull(requestedUnit);
        }
        String assigned = user.unitKerja();
        if (assigned == null || assigned.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unit penugasan belum tersedia.");
        }
        if (requestedUnit != null && !requestedUnit.isBlank() && !unitNameMatches(assigned, requestedUnit)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Tidak memiliki akses ke unit kerja tersebut.");
        }
        return assigned.trim();
    }

    public Long effectiveUnitKerjaIdFilter(AuthUserResponse user, Long requestedUnitId) {
        if (hasLanWideReadAccess(user)) {
            return requestedUnitId;
        }
        if (usesKelompokScope(user)) {
            if (requestedUnitId != null && requestedUnitId > 0) {
                assertKelompokContainsUnit(user, requestedUnitId);
            }
            return requestedUnitId;
        }
        Integer assigned = user.unitKerjaId();
        if (assigned == null || assigned <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unit penugasan belum tersedia.");
        }
        long own = assigned.longValue();
        if (requestedUnitId != null && requestedUnitId > 0 && !Objects.equals(requestedUnitId, own)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Tidak memiliki akses ke unit kerja tersebut.");
        }
        return own;
    }

  public void requireVersiRecordAccess(AuthUserResponse user, Long versiUnitKerjaId) {
    requireUnitKerjaIdAccess(user, versiUnitKerjaId);
  }

    public void assertLaporanUnitWritable(AuthUserResponse user, String unitKerjaName) {
        requireUnitKerjaNameAccess(user, unitKerjaName);
        if (hasLanWideReadAccess(user) && !isSuperAdmin(user)) {
            // Verifikator tidak menulis dokumen laporan unit; super admin kecualikan bila diperlukan nanti.
            if (isVerifikator(user)) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                        "Verifikator tidak dapat mengubah laporan kinerja unit.");
            }
        }
    }

    private void assertSameUnitKerjaId(AuthUserResponse user, long unitKerjaId) {
        Integer assigned = user.unitKerjaId();
        if (assigned == null || assigned.longValue() != unitKerjaId) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Tidak memiliki akses ke unit kerja tersebut.");
        }
    }

    /**
     * Pimpinan / user admin: daftar laporan tanpa filter unit hanya menampilkan unit dalam kelompok penugasan.
     * Verifikator dan super admin melihat semua; operator unit sudah difilter di query.
     */
    public <T> List<T> filterLaporanSummariesByKelompok(
            AuthUserResponse user,
            List<T> rows,
            Function<T, String> unitKerjaExtractor) {
        if (rows == null || rows.isEmpty()) {
            return rows;
        }
        if (hasLanWideReadAccess(user) || !usesKelompokScope(user)) {
            return rows;
        }
        DashboardRepository.KelompokUnitsInclusive kelompok = kelompokForAssignedUser(user);
        return rows.stream()
                .filter(row -> {
                    String name = unitKerjaExtractor.apply(row);
                    return name != null && !name.isBlank() && unitReportMatchesKelompok(name, kelompok);
                })
                .toList();
    }

    private void assertKelompokContainsUnit(AuthUserResponse user, long unitKerjaId) {
        Integer assigned = user.unitKerjaId();
        if (assigned == null || assigned <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unit penugasan belum tersedia.");
        }
        DashboardRepository.KelompokUnitsInclusive kelompok =
                dashboardRepository.kelompokUnitsForDashboard(assigned.longValue());
        List<Long> ids = kelompok.unitIds();
        if (ids.stream().noneMatch(id -> id == unitKerjaId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Tidak memiliki akses ke unit kerja tersebut.");
        }
    }

    private void assertKelompokContainsUnitName(AuthUserResponse user, String unitKerjaName) {
        DashboardRepository.KelompokUnitsInclusive kelompok = kelompokForAssignedUser(user);
        if (!unitReportMatchesKelompok(unitKerjaName, kelompok)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Tidak memiliki akses ke unit kerja tersebut.");
        }
    }

    private DashboardRepository.KelompokUnitsInclusive kelompokForAssignedUser(AuthUserResponse user) {
        Integer assigned = user.unitKerjaId();
        if (assigned == null || assigned <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unit penugasan belum tersedia.");
        }
        return dashboardRepository.kelompokUnitsForDashboard(assigned.longValue());
    }

    /** Apakah unit penugasan pimpinan/user admin mencakup unit kerja pembuat laporan. */
    public boolean kelompokScopeContainsUnitName(long assignedUnitKerjaId, String reportUnitName) {
        return kelompokScopeContainsUnit(assignedUnitKerjaId, reportUnitName, null);
    }

    public boolean kelompokScopeContainsUnit(long assignedUnitKerjaId, String reportUnitName, Long reportUnitId) {
        if (assignedUnitKerjaId <= 0) {
            return false;
        }
        try {
            DashboardRepository.KelompokUnitsInclusive kelompok =
                    dashboardRepository.kelompokUnitsForDashboard(assignedUnitKerjaId);
            if (reportUnitId != null && reportUnitId > 0
                    && kelompok.unitIds().stream().anyMatch(id -> id == reportUnitId)) {
                return true;
            }
            if (reportUnitName == null || reportUnitName.isBlank()) {
                return false;
            }
            return unitReportMatchesKelompok(reportUnitName, kelompok);
        } catch (RuntimeException ignored) {
            return false;
        }
    }

    /** Selaras `DashboardService.unitNameContainsMember` untuk nama unit di laporan/pemantauan. */
    static boolean unitReportMatchesKelompok(
            String reportUnit,
            DashboardRepository.KelompokUnitsInclusive kelompok) {
        if (reportUnit == null || reportUnit.isBlank() || kelompok == null) {
            return false;
        }
        for (String member : kelompok.unitNames()) {
            if (member == null || member.isBlank()) {
                continue;
            }
            if (unitNameContainsKelompokMember(reportUnit, member)) {
                return true;
            }
        }
        return false;
    }

    private static boolean unitNameContainsKelompokMember(String reportUnit, String memberName) {
        if (reportUnit.trim().equalsIgnoreCase(memberName.trim())) {
            return true;
        }
        for (String segment : reportUnit.split(",")) {
            if (segment.trim().equalsIgnoreCase(memberName.trim())) {
                return true;
            }
        }
        return false;
    }

    public static boolean unitNameMatches(String assigned, String requested) {
        if (assigned == null || requested == null) {
            return false;
        }
        String a = assigned.trim().toLowerCase(Locale.ROOT);
        String b = requested.trim().toLowerCase(Locale.ROOT);
        return a.equals(b) || a.contains(b) || b.contains(a);
    }

    private static String normalizeStatus(String status) {
        return status == null ? "" : status.trim().toLowerCase(Locale.ROOT);
    }

    private static String blankToNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }
}