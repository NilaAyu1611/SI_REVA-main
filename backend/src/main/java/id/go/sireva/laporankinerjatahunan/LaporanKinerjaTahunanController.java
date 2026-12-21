package id.go.sireva.laporankinerjatahunan;

import java.util.Map;

import id.go.sireva.auth.AuthUserResponse;
import id.go.sireva.auth.KinerjaAuthorizationService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/laporan-kinerja-tahunan")
public class LaporanKinerjaTahunanController {
    private final LaporanKinerjaTahunanService service;
    private final KinerjaAuthorizationService kinerjaAuth;
    public LaporanKinerjaTahunanController(
            LaporanKinerjaTahunanService service,
            KinerjaAuthorizationService kinerjaAuth) {
        this.service = service;
        this.kinerjaAuth = kinerjaAuth;
    }

    @GetMapping
    public Object find(
            @RequestParam(required = false) Long id,
            @RequestParam(required = false) Integer tahun,
            @RequestParam(required = false) String unitKerja,
            HttpServletRequest request) {
        AuthUserResponse user = kinerjaAuth.requireUser(request);
        if (id != null) {
            LaporanKinerjaTahunan report = service.requireReport(id);
            kinerjaAuth.requireUnitKerjaNameAccess(user, report.unitKerja());
            return report;
        }
        String unit = kinerjaAuth.effectiveUnitNameFilter(user, unitKerja);
        var summaries = service.findSummaryMaps(tahun, unit);
        return kinerjaAuth.filterLaporanSummariesByKelompok(user, summaries, m -> (String) m.get("unitKerja"));
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> save(@RequestBody LaporanKinerjaTahunan report,
            HttpServletRequest request) {
        AuthUserResponse user = kinerjaAuth.requireUser(request);
        kinerjaAuth.assertLaporanUnitWritable(user, report.unitKerja());
        return ResponseEntity.ok(service.save(report, user));
    }

    @DeleteMapping
    public ResponseEntity<Map<String, Object>> delete(@RequestParam(required = false) Long id,
            @RequestBody(required = false) Map<String, Object> body, HttpServletRequest request) {
        AuthUserResponse user = kinerjaAuth.requireUser(request);
        Long reportId = id;
        if (reportId == null && body != null && body.get("id") != null) {
            reportId = Long.valueOf(body.get("id").toString());
        }
        LaporanKinerjaTahunan report = service.requireReport(reportId);
        kinerjaAuth.assertLaporanUnitWritable(user, report.unitKerja());
        return ResponseEntity.ok(service.delete(reportId));
    }

    @PostMapping("/{id}/approve")
    public ResponseEntity<Map<String, Object>> approve(@PathVariable Long id, HttpServletRequest request) {
        AuthUserResponse user = kinerjaAuth.requireUser(request);
        kinerjaAuth.requireApproveLaporan(user);
        LaporanKinerjaTahunan report = service.requireReport(id);
        kinerjaAuth.requireUnitKerjaNameAccess(user, report.unitKerja());
        return ResponseEntity.ok(service.approve(id));
    }
}