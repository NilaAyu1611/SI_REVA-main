package id.go.sireva.planning;

import java.util.List;
import java.util.Map;

import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/perencanaan/kegiatan/pk-usulan")
public class PkUsulanKegiatanController {
    private final PkUsulanKegiatanService service;
    private final PlanningInputAccessRepository inputAccessRepository;

    public PkUsulanKegiatanController(
            PkUsulanKegiatanService service,
            PlanningInputAccessRepository inputAccessRepository) {
        this.service = service;
        this.inputAccessRepository = inputAccessRepository;
    }

    @GetMapping
    public List<Map<String, Object>> list(
            @RequestParam(required = false) Integer tahun,
            @RequestParam(name = "unit_kerja_id", required = false) Long unitKerjaId,
            @RequestParam(required = false) String status) {
        return service.list(tahun, unitKerjaId, status);
    }

    @GetMapping("/riwayat")
    public List<Map<String, Object>> riwayat(
            @RequestParam(name = "indikator_kinerja_id", required = false, defaultValue = "0") long indikatorKinerjaId,
            @RequestParam(name = "unit_kerja_id") long unitKerjaId,
            @RequestParam int tahun,
            @RequestParam(name = "pk_usulan_id", required = false) Long pkUsulanId) {
        return service.listHistory(indikatorKinerjaId, unitKerjaId, tahun, pkUsulanId);
    }

    @PutMapping
    public Map<String, Object> saveDraft(@RequestBody JsonNode body) {
        return service.saveUsulan(body, false);
    }

    /** Kelola usulan PK (super admin) — override status/nilai. */
    @PutMapping("/admin")
    public Map<String, Object> adminSave(@RequestBody JsonNode body) {
        return service.adminSaveUsulan(body);
    }

    @DeleteMapping
    public ResponseEntity<Void> deleteUsulan(@RequestBody JsonNode body) {
        service.deleteUsulan(body);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/submit")
    public Map<String, Object> submit(@RequestBody JsonNode body) {
        return service.saveUsulan(body, true);
    }

    @PostMapping("/approve")
    public Map<String, Object> approve(@RequestBody JsonNode body) {
        return service.approve(body);
    }

    @PostMapping("/reject")
    public Map<String, Object> reject(@RequestBody JsonNode body) {
        return service.reject(body);
    }

    @GetMapping("/input-access")
    public Map<String, Object> getInputAccess(@RequestParam String scope) {
        return inputAccessRepository.get(scope);
    }

    @PutMapping("/input-access")
    public ResponseEntity<Void> putInputAccess(@RequestBody JsonNode body) {
        String scope = body.path("scopeKey").asText("");
        if (scope.isBlank()) {
            scope = body.path("scope").asText("");
        }
        boolean globalOpen = !body.has("globalOpen") || body.get("globalOpen").asBoolean(true);
        String rowOpen = body.has("rowOpen") ? body.get("rowOpen").toString() : "{}";
        inputAccessRepository.save(scope, globalOpen, rowOpen);
        return ResponseEntity.noContent().build();
    }
}
