package id.go.sireva.laporankinerjatahunan;

import java.util.Map;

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

    public LaporanKinerjaTahunanController(LaporanKinerjaTahunanService service) {
        this.service = service;
    }

    @GetMapping
    public Object find(
            @RequestParam(required = false) Long id,
            @RequestParam(required = false) Integer tahun,
            @RequestParam(required = false) String unitKerja) {
        return service.find(id, tahun, unitKerja);
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> save(@RequestBody LaporanKinerjaTahunan report) {
        return ResponseEntity.ok(service.save(report));
    }

    @DeleteMapping
    public ResponseEntity<Map<String, Object>> delete(@RequestParam(required = false) Long id,
            @RequestBody(required = false) Map<String, Object> body) {
        Long reportId = id;
        if (reportId == null && body != null && body.get("id") != null) {
            reportId = Long.valueOf(body.get("id").toString());
        }
        return ResponseEntity.ok(service.delete(reportId));
    }

    @PostMapping("/{id}/approve")
    public ResponseEntity<Map<String, Object>> approve(@PathVariable Long id) {
        return ResponseEntity.ok(service.approve(id));
    }
}