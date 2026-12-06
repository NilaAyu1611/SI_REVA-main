package id.go.sireva.laporankinerjatriwulan;

import java.util.List;
import java.util.Map;

import id.go.sireva.auth.AuthSessionService;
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
    private final AuthSessionService sessions;

    public LaporanKinerjaTriwulanController(LaporanKinerjaTriwulanService service, AuthSessionService sessions) {
        this.service = service;
        this.sessions = sessions;
    }

    @GetMapping
    public Object find(@RequestParam(required = false) Long id,
            @RequestParam(required = false) Integer tahun,
            @RequestParam(required = false) String triwulan,
            @RequestParam(required = false) String unitKerja,
            HttpServletRequest request) {
        sessions.requireUserId(request);
        return service.find(id, tahun, triwulan, unitKerja);
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> save(@RequestBody LaporanKinerjaTriwulan report,
            HttpServletRequest request) {
        sessions.requireUserId(request);
        return ResponseEntity.ok(service.save(report));
    }

    @PutMapping
    public ResponseEntity<Map<String, Object>> update(@RequestBody LaporanKinerjaTriwulan report,
            HttpServletRequest request) {
        sessions.requireUserId(request);
        return ResponseEntity.ok(service.update(report.id(), report));
    }

    @DeleteMapping
    public ResponseEntity<Map<String, Object>> delete(@RequestParam(required = false) Long id,
            @RequestBody(required = false) Map<String, Object> body, HttpServletRequest request) {
        sessions.requireUserId(request);
        Long reportId = id;
        if (reportId == null && body != null && body.get("id") != null) {
            reportId = Long.valueOf(body.get("id").toString());
        }
        return ResponseEntity.ok(service.delete(reportId));
    }

    @PostMapping("/sync")
    public ResponseEntity<Map<String, Object>> syncLevelLaporan(
            @RequestBody List<LaporanKinerjaTriwulan.LevelLaporanSync> levelLaporans,
            HttpServletRequest request) {
        sessions.requireUserId(request);
        return ResponseEntity.ok(service.syncLevelLaporan(levelLaporans));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Map<String, Object>> updateLaporanDetail(
            @PathVariable Long id,
            @RequestBody Map<String, Object> updateData, HttpServletRequest request) {
        sessions.requireUserId(request);
        return ResponseEntity.ok(service.updateWithAudit(id, updateData));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, Object>> deleteLaporanDetail(
            @PathVariable Long id,
            @RequestBody(required = false) Map<String, Object> deleteData, HttpServletRequest request) {
        sessions.requireUserId(request);
        return ResponseEntity.ok(service.deleteWithAudit(id, deleteData));
    }

    @GetMapping("/{id}/history")
    public ResponseEntity<List<Map<String, Object>>> getLaporanHistory(@PathVariable Long id,
            HttpServletRequest request) {
        sessions.requireUserId(request);
        return ResponseEntity.ok(service.getAuditTrail(id));
    }

  @PostMapping("/{id}/approve")
    public ResponseEntity<Map<String, Object>> approveLaporan(@PathVariable Long id, HttpServletRequest request) {
        sessions.requireUserId(request);
        return ResponseEntity.ok(service.approve(id));
    }
}