package id.go.sireva.planning;

import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.fasterxml.jackson.databind.JsonNode;

@RestController
@RequestMapping("/api/perencanaan/iku-pelaksanaan")
public class IkuPelaksanaanTahunanController {
    private final IkuPelaksanaanTahunanService service;

    public IkuPelaksanaanTahunanController(IkuPelaksanaanTahunanService service) {
        this.service = service;
    }

    @GetMapping
    public List<Map<String, Object>> list(
            @RequestParam(required = false) Integer tahun,
            @RequestParam(required = false) String level,
            @RequestParam(name = "unit_kerja_id", required = false) Long unitKerjaId,
            @RequestParam(required = false) String pelaksanaan) {
        return service.list(tahun, level, unitKerjaId, pelaksanaan);
    }

    @PutMapping
    public Map<String, Object> upsert(@RequestBody JsonNode body) {
        return service.upsert(body);
    }

    @DeleteMapping
    public ResponseEntity<Void> delete(@RequestBody JsonNode body) {
        service.delete(body);
        return ResponseEntity.noContent().build();
    }
}