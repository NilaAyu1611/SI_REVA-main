package id.go.sireva.auth;

import java.util.List;
import java.util.Locale;
import java.util.Objects;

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
            Long id = dashboardRepository.resolveUnitKerjaId(unitKerjaName.trim());
            if (id == null) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Tidak memiliki akses ke unit tersebut.");
            }
            assertKelompokContainsUnit(user, id);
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