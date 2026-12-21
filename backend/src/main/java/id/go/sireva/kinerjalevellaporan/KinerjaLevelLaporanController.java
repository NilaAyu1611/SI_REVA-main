package id.go.sireva.kinerjalevellaporan;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import id.go.sireva.auth.AuthUserResponse;
import id.go.sireva.auth.KinerjaAuthorizationService;
import id.go.sireva.laporankinerjatriwulan.LaporanKinerjaTriwulan;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/kinerja-level-laporan")
public class KinerjaLevelLaporanController {
    private final KinerjaLevelLaporanService service;
    private final KinerjaAuthorizationService kinerjaAuth;

    public KinerjaLevelLaporanController(
            KinerjaLevelLaporanService service,
            KinerjaAuthorizationService kinerjaAuth) {
        this.service = service;
        this.kinerjaAuth = kinerjaAuth;
    }

    @GetMapping
    public List<Map<String, Object>> list(
            @RequestParam(required = false) Integer tahun,
            @RequestParam(required = false) String level,
            @RequestParam(required = false) String triwulan,
            @RequestParam(name = "unit_kerja_id", required = false) Long unitKerjaIdSnake,
            @RequestParam(name = "unitKerjaId", required = false) Long unitKerjaIdCamel,
            @RequestParam(required = false) String status,
            @RequestParam(name = "unit_kerja", required = false) String unitKerjaSnake,
            @RequestParam(name = "unitKerja", required = false) String unitKerjaCamel,
            HttpServletRequest request) {
        Optional<AuthUserResponse> userOpt = kinerjaAuth.optionalUser(request);
        if (userOpt.isEmpty()) {
            String publicStatus = status != null && !status.isBlank() ? status : "approved";
            return service.list(tahun, level, triwulan, null, publicStatus, null);
        }
        AuthUserResponse user = userOpt.get();
        Long unitIdParam = unitKerjaIdSnake != null ? unitKerjaIdSnake : unitKerjaIdCamel;
        Long unitId = kinerjaAuth.effectiveUnitKerjaIdFilter(user, unitIdParam);
        String unitNamaParam = unitKerjaSnake != null && !unitKerjaSnake.isBlank()
                ? unitKerjaSnake
                : unitKerjaCamel;
        String unitNama = unitNamaParam;
        if (unitId == null && unitNamaParam != null && !unitNamaParam.isBlank()) {
            kinerjaAuth.requireUnitKerjaNameAccess(user, unitNamaParam);
        } else if (unitId == null && !kinerjaAuth.hasLanWideReadAccess(user)) {
            unitNama = kinerjaAuth.effectiveUnitNameFilter(user, null);
        }
        return service.list(tahun, level, triwulan, unitId, status, unitNama);
    }

    @PostMapping("/sync")
    public Map<String, Object> sync(
            @RequestBody List<LaporanKinerjaTriwulan.LevelLaporanSync> body,
            HttpServletRequest request) {
        AuthUserResponse user = kinerjaAuth.requireUser(request);
        return service.syncBatch(body, user);
    }

    @DeleteMapping
    public Map<String, Object> delete(
            @RequestParam String level,
            @RequestParam(name = "record_id", required = false) String recordIdSnake,
            @RequestParam(name = "recordId", required = false) String recordIdCamel,
            @RequestParam int tahun,
            @RequestParam String triwulan,
            @RequestParam(name = "unit_kerja", required = false) String unitKerjaSnake,
            @RequestParam(name = "unitKerja", required = false) String unitKerjaCamel,
            HttpServletRequest request) {
        AuthUserResponse user = kinerjaAuth.requireUser(request);
        String unitNama = unitKerjaSnake != null && !unitKerjaSnake.isBlank()
                ? unitKerjaSnake
                : unitKerjaCamel;
        if (unitNama != null && !unitNama.isBlank()) {
            kinerjaAuth.assertLaporanUnitWritable(user, unitNama);
        }
        String recordId = recordIdSnake != null ? recordIdSnake : recordIdCamel;
        return service.delete(level, recordId, tahun, triwulan);
    }
}