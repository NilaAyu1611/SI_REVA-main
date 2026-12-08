package id.go.sireva.planning;

import java.util.List;
import java.util.Map;

import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/perencanaan/rencana-aksi/paket-usulan")
public class RaPaketUsulanController {
    private final RaPaketUsulanService service;

    public RaPaketUsulanController(RaPaketUsulanService service) {
        this.service = service;
    }

    @GetMapping
    public List<Map<String, Object>> list(
            @RequestParam(required = false) Integer tahun,
            @RequestParam(name = "unit_kerja_id", required = false) Long unitKerjaId,
            @RequestParam(required = false) String status) {
        return service.list(tahun, unitKerjaId, status);
    }

    @PostMapping("/submit")
    public Map<String, Object> submit(@RequestBody JsonNode body) {
        return service.submit(body);
    }

    @PostMapping("/approve")
    public Map<String, Object> approve(@RequestBody JsonNode body) {
        return service.approve(body);
    }

    @PostMapping("/reject")
    public Map<String, Object> reject(@RequestBody JsonNode body) {
        return service.reject(body);
    }
}