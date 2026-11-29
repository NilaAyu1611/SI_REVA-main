package id.go.sireva.dashboard;

import java.util.Map;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {
    private final DashboardService service;

    public DashboardController(DashboardService service) {
        this.service = service;
    }

    @GetMapping("/stats")
    public Map<String, Object> stats(
            @RequestParam(name = "tahun", required = false) Integer tahun,
            @RequestParam(name = "unitKerja", required = false) String unitKerja) {
        return service.stats(tahun, unitKerja);
    }

    @GetMapping("/unit-series")
    public Map<String, Object> unitSeries(
            @RequestParam(name = "unitKerja") String unitKerja,
            @RequestParam(name = "mode", defaultValue = "tahun") String mode,
            @RequestParam(name = "tahun", required = false) Integer tahun) {
        return service.unitCapaianSeries(unitKerja, mode, tahun);
    }

    @GetMapping("/unit-indicators")
    public Map<String, Object> unitIndicators(
            @RequestParam(name = "unitKerja") String unitKerja,
            @RequestParam(name = "mode", defaultValue = "triwulan") String mode,
            @RequestParam(name = "tahun", required = false) Integer tahun) {
        return service.unitIndicatorDrilldown(unitKerja, mode, tahun);
    }
}
