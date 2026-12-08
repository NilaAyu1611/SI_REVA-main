package id.go.sireva.pemantauanlaporanversi;

import java.util.List;
import java.util.Map;

import id.go.sireva.auth.AuthUserResponse;
import id.go.sireva.auth.KinerjaAuthorizationService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/pemantauan-laporan-versi")
public class PemantauanLaporanVersiController {
    private final PemantauanLaporanVersiService service;
    private final KinerjaAuthorizationService kinerjaAuth;

    public PemantauanLaporanVersiController(
            PemantauanLaporanVersiService service,
            KinerjaAuthorizationService kinerjaAuth) {
        this.service = service;
        this.kinerjaAuth = kinerjaAuth;
    }

    @GetMapping
    public List<Map<String, Object>> listVersi(
            @RequestParam(required = false) Integer tahun,
            @RequestParam(name = "unit_kerja_id", required = false) Long unitKerjaIdSnake,
            @RequestParam(name = "unitKerjaId", required = false) Long unitKerjaIdCamel,
            @RequestParam(required = false) String triwulan,
            HttpServletRequest request) {
        AuthUserResponse user = kinerjaAuth.requireUser(request);
        Long unitIdParam = unitKerjaIdSnake != null ? unitKerjaIdSnake : unitKerjaIdCamel;
        Long unitId = kinerjaAuth.effectiveUnitKerjaIdFilter(user, unitIdParam);
        return service.listVersi(tahun, unitId, triwulan);
    }

    @GetMapping("/riwayat")
    public List<Map<String, Object>> listRiwayat(
            @RequestParam(required = false) Integer tahun,
            @RequestParam(name = "unit_kerja_id", required = false) Long unitKerjaIdSnake,
            @RequestParam(name = "unitKerjaId", required = false) Long unitKerjaIdCamel,
            @RequestParam(required = false) String triwulan,
            HttpServletRequest request) {
        AuthUserResponse user = kinerjaAuth.requireUser(request);
        Long unitIdParam = unitKerjaIdSnake != null ? unitKerjaIdSnake : unitKerjaIdCamel;
        Long unitId = kinerjaAuth.effectiveUnitKerjaIdFilter(user, unitIdParam);
        return service.listRiwayat(tahun, unitId, triwulan);
    }

    @GetMapping("/compare")
    public Map<String, Object> compare(
            @RequestParam(name = "left_id", required = false) Long leftSnake,
            @RequestParam(name = "leftId", required = false) Long leftCamel,
            @RequestParam(name = "right_id", required = false) Long rightSnake,
            @RequestParam(name = "rightId", required = false) Long rightCamel,
            HttpServletRequest request) {
        AuthUserResponse user = kinerjaAuth.requireUser(request);
        Long left = leftSnake != null ? leftSnake : leftCamel;
        Long right = rightSnake != null ? rightSnake : rightCamel;
        if (left == null || right == null) {
            return Map.of("success", false, "message", "Parameter leftId dan rightId wajib");
        }
        return service.compare(left, right, user);
    }

    @GetMapping("/{id}")
    public Map<String, Object> getVersi(@PathVariable long id, HttpServletRequest request) {
        AuthUserResponse user = kinerjaAuth.requireUser(request);
        return service.getVersi(id, user);
    }
}