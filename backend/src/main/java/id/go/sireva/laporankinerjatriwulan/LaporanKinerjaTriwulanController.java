package id.go.sireva.laporankinerjatriwulan;

import java.util.List;
import java.util.Map;

import id.go.sireva.auth.AuthUserResponse;
import id.go.sireva.auth.KinerjaAuthorizationService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/laporan-kinerja-triwulan")
public class LaporanKinerjaTriwulanController {
    private final LaporanKinerjaTriwulanService service;
    private final KinerjaAuthorizationService kinerjaAuth;

    public LaporanKinerjaTriwulanController(
            LaporanKinerjaTriwulanService service,
            KinerjaAuthorizationService kinerjaAuth) {
        this.service = service;
        this.kinerjaAuth = kinerjaAuth;
    }

    @GetMapping
    public Object find(@RequestParam(required = false) Long id,
            @RequestParam(required = false) Integer tahun,
            @RequestParam(required = false) String triwulan,
            @RequestParam(required = false) String unitKerja,
            HttpServletRequest request) {
        AuthUserResponse user = kinerjaAuth.requireUser(request);
        if (id != null) {
            LaporanKinerjaTriwulan report = service.requireReport(id);
            kinerjaAuth.requireUnitKerjaNameAccess(user, report.unitKerja());
            return report;
        }
        String unit = kinerjaAuth.effectiveUnitNameFilter(user, unitKerja);
        var summaries = service.findSummaryMaps(tahun, triwulan, unit);
        return kinerjaAuth.filterLaporanSummariesByKelompok(user, summaries, m -> (String) m.get("unitKerja"));
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> save(@RequestBody LaporanKinerjaTriwulan report,
            HttpServletRequest request) {
        AuthUserResponse user = kinerjaAuth.requireUser(request);
        kinerjaAuth.assertLaporanUnitWritable(user, report.unitKerja());
        return ResponseEntity.ok(service.save(report, user));
    }

    @PutMapping
    public ResponseEntity<Map<String, Object>> update(@RequestBody LaporanKinerjaTriwulan report,
            HttpServletRequest request) {
        AuthUserResponse user = kinerjaAuth.requireUser(request);
        LaporanKinerjaTriwulan existing = service.requireReport(report.id());
        kinerjaAuth.assertLaporanUnitWritable(user, existing.unitKerja());
        kinerjaAuth.assertLaporanUnitWritable(user, report.unitKerja());
        return ResponseEntity.ok(service.update(report.id(), report, user));
    }

    @DeleteMapping
    public ResponseEntity<Map<String, Object>> delete(@RequestParam(required = false) Long id,
            @RequestBody(required = false) Map<String, Object> body, HttpServletRequest request) {
        AuthUserResponse user = kinerjaAuth.requireUser(request);
        Long reportId = id;
        if (reportId == null && body != null && body.get("id") != null) {
            reportId = Long.valueOf(body.get("id").toString());
        }
        LaporanKinerjaTriwulan report = service.requireReport(reportId);
        kinerjaAuth.assertLaporanUnitWritable(user, report.unitKerja());
        return ResponseEntity.ok(service.delete(reportId));
    }

    @PostMapping("/sync")
    public ResponseEntity<Map<String, Object>> syncLevelLaporan(
            @RequestBody List<LaporanKinerjaTriwulan.LevelLaporanSync> levelLaporans,
            HttpServletRequest request) {
        AuthUserResponse user = kinerjaAuth.requireUser(request);
        return ResponseEntity.ok(service.syncLevelLaporan(levelLaporans, user));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Map<String, Object>> updateLaporanDetail(
            @PathVariable Long id,
            @RequestBody Map<String, Object> updateData, HttpServletRequest request) {
        AuthUserResponse user = kinerjaAuth.requireUser(request);
        kinerjaAuth.requireSuperAdmin(user);
        return ResponseEntity.ok(service.updateWithAudit(user, id, updateData));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, Object>> deleteLaporanDetail(
            @PathVariable Long id,
            @RequestBody(required = false) Map<String, Object> deleteData, HttpServletRequest request) {
        AuthUserResponse user = kinerjaAuth.requireUser(request);
        kinerjaAuth.requireSuperAdmin(user);
        return ResponseEntity.ok(service.deleteWithAudit(user, id, deleteData));
    }

    @GetMapping("/{id}/history")
    public ResponseEntity<List<Map<String, Object>>> getLaporanHistory(@PathVariable Long id,
            HttpServletRequest request) {
        AuthUserResponse user = kinerjaAuth.requireUser(request);
        LaporanKinerjaTriwulan report = service.requireReport(id);
        kinerjaAuth.requireUnitKerjaNameAccess(user, report.unitKerja());
        return ResponseEntity.ok(service.getAuditTrail(id));
    }

    @PostMapping("/{id}/approve")
    public ResponseEntity<Map<String, Object>> approveLaporan(@PathVariable Long id, HttpServletRequest request) {
        AuthUserResponse user = kinerjaAuth.requireUser(request);
        kinerjaAuth.requireApproveLaporan(user);
        LaporanKinerjaTriwulan report = service.requireReport(id);
        kinerjaAuth.requireUnitKerjaNameAccess(user, report.unitKerja());
        return ResponseEntity.ok(service.approve(id));
    }
}