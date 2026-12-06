package id.go.sireva.kinerjalevellaporan;

import java.util.List;
import java.util.Map;

import id.go.sireva.laporankinerjatriwulan.LaporanKinerjaTriwulan;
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

    public KinerjaLevelLaporanController(KinerjaLevelLaporanService service) {
        this.service = service;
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
            @RequestParam(name = "unitKerja", required = false) String unitKerjaCamel) {
        Long unitId = unitKerjaIdSnake != null ? unitKerjaIdSnake : unitKerjaIdCamel;
        String unitNama = unitKerjaSnake != null && !unitKerjaSnake.isBlank()
                ? unitKerjaSnake
                : unitKerjaCamel;
        return service.list(tahun, level, triwulan, unitId, status, unitNama);
    }

    @PostMapping("/sync")
    public Map<String, Object> sync(@RequestBody List<LaporanKinerjaTriwulan.LevelLaporanSync> body) {
        return service.syncBatch(body);
    }

    @DeleteMapping
    public Map<String, Object> delete(
            @RequestParam String level,
            @RequestParam(name = "record_id", required = false) String recordIdSnake,
            @RequestParam(name = "recordId", required = false) String recordIdCamel,
            @RequestParam int tahun,
            @RequestParam String triwulan) {
        String recordId = recordIdSnake != null ? recordIdSnake : recordIdCamel;
        return service.delete(level, recordId, tahun, triwulan);
    }
}