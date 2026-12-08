package id.go.sireva.dashboard;

import java.util.Locale;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import id.go.sireva.auth.AuthService;
import id.go.sireva.auth.AuthSessionService;
import id.go.sireva.auth.AuthUserResponse;
import id.go.sireva.auth.KinerjaAuthorizationService;
import jakarta.servlet.http.HttpServletRequest;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {
    private final DashboardService service;
    private final AuthService authService;
    private final AuthSessionService sessions;
    private final KinerjaAuthorizationService kinerjaAuth;

    public DashboardController(
            DashboardService service,
            AuthService authService,
            AuthSessionService sessions,
            KinerjaAuthorizationService kinerjaAuth) {
        this.service = service;
        this.authService = authService;
        this.sessions = sessions;
        this.kinerjaAuth = kinerjaAuth;
    }

    @GetMapping("/stats")
    public Map<String, Object> stats(
            @RequestParam(name = "tahun", required = false) Integer tahun,
            @RequestParam(name = "unitKerja", required = false) String unitKerja,
            @RequestParam(name = "unitKelompokId", required = false) Long unitKelompokId,
            HttpServletRequest request) {
        Long penugasanId = unitKelompokId;
        long userId = sessions.requireUserId(request);
        AuthUserResponse user = authService.profile(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sesi berakhir."));
        if (isPimpinan(user)) {
            penugasanId = inferKelompokPenugasan(user);
        } else if ((unitKerja == null || unitKerja.isBlank()) && penugasanId == null) {
            penugasanId = inferKelompokPenugasan(user);
        }
        if (isPimpinan(user) && penugasanId == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unit penugasan pimpinan belum tersedia");
        }
        String unitFilter = unitKerja;
        if (isPimpinan(user)) {
            unitFilter = service.resolveUnitKerjaName(penugasanId);
            if (unitFilter == null || unitFilter.isBlank()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unit penugasan pimpinan tidak ditemukan");
            }
        } else if ("unit_kerja".equals(kinerjaAuth.roleKode(user))) {
            unitFilter = kinerjaAuth.effectiveUnitNameFilter(user, unitKerja);
            penugasanId = null;
        } else if (unitKerja != null && !unitKerja.isBlank() && !kinerjaAuth.hasLanWideReadAccess(user)) {
            kinerjaAuth.requireUnitKerjaNameAccess(user, unitKerja);
            unitFilter = unitKerja.trim();
        }

        return service.stats(tahun, unitFilter, penugasanId, isPimpinan(user));
    }

    private Long inferKelompokPenugasan(AuthUserResponse user) {
        if (user == null || !roleUsesKelompokDashboard(user) || user.unitKerjaId() == null
                || user.unitKerjaId() <= 0) {
            return null;
        }
        return user.unitKerjaId().longValue();
    }

    private boolean roleUsesKelompokDashboard(AuthUserResponse user) {
        String kode = user.roleKode() == null ? "" : user.roleKode().trim().toLowerCase(Locale.ROOT);
        if (kode.isEmpty() && user.role() != null) {
            kode = user.role().trim().toLowerCase(Locale.ROOT).replace(' ', '_');
        }
        return kode.equals("pimpinan")
                || kode.equals("user_admin");
    }

    private boolean isPimpinan(AuthUserResponse user) {
        String kode = user.roleKode() == null ? "" : user.roleKode().trim().toLowerCase(Locale.ROOT);
        if (kode.isEmpty() && user.role() != null) {
            kode = user.role().trim().toLowerCase(Locale.ROOT).replace(' ', '_');
        }
        return kode.equals("pimpinan");
    }

    @GetMapping("/unit-series")
    public Map<String, Object> unitSeries(
            @RequestParam(name = "unitKerja") String unitKerja,
            @RequestParam(name = "mode", defaultValue = "tahun") String mode,
            @RequestParam(name = "tahun", required = false) Integer tahun,
            HttpServletRequest request) {
        AuthUserResponse user = kinerjaAuth.requireUser(request);
        kinerjaAuth.requireUnitKerjaNameAccess(user, unitKerja);
        return service.unitCapaianSeries(unitKerja, mode, tahun);
    }

    @GetMapping("/unit-indicators")
    public Map<String, Object> unitIndicators(
            @RequestParam(name = "unitKerja") String unitKerja,
            @RequestParam(name = "mode", defaultValue = "triwulan") String mode,
            @RequestParam(name = "tahun", required = false) Integer tahun,
            HttpServletRequest request) {
        AuthUserResponse user = kinerjaAuth.requireUser(request);
        kinerjaAuth.requireUnitKerjaNameAccess(user, unitKerja);
        return service.unitIndicatorDrilldown(unitKerja, mode, tahun);
    }
}
