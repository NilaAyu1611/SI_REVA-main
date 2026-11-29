package id.go.sireva.planning;

import java.util.List;
import java.util.Map;

import com.fasterxml.jackson.databind.JsonNode;
import id.go.sireva.auth.AuthSessionService;
import jakarta.servlet.http.HttpServletRequest;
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
@RequestMapping("/api/planning-baseline")
public class PlanningBaselineController {
    private final PlanningBaselineService service;
    private final AuthSessionService sessions;

    public PlanningBaselineController(PlanningBaselineService service, AuthSessionService sessions) {
        this.service = service;
        this.sessions = sessions;
    }

    @GetMapping("/overrides")
    public List<Map<String, Object>> listOverrides(
            @RequestParam(name = "tahun_perencanaan", required = false) Integer tahunPerencanaan,
            @RequestParam(name = "tahunPerencanaan", required = false) Integer tahunCamel,
            @RequestParam(required = false) String level,
            @RequestParam(name = "unit_kerja_id", required = false) Long unitKerjaId,
            @RequestParam(name = "unitKerjaId", required = false) Long unitCamel) {
        Integer tahun = tahunPerencanaan != null ? tahunPerencanaan : tahunCamel;
        Long unit = unitKerjaId != null ? unitKerjaId : unitCamel;
        return service.listOverrides(tahun, level, unit);
    }

    @GetMapping("/resolve")
    public Map<String, Object> resolve(
            @RequestParam(name = "tahun_perencanaan", required = false) Integer tahunSnake,
            @RequestParam(name = "tahunPerencanaan", required = false) Integer tahunCamel,
            @RequestParam String level,
            @RequestParam(name = "indikator_id", required = false) Long indikatorSnake,
            @RequestParam(name = "indikatorId", required = false) Long indikatorCamel,
            @RequestParam(name = "unit_kerja_id", required = false) Long unitSnake,
            @RequestParam(name = "unitKerjaId", required = false) Long unitCamel) {
        int tahun = tahunSnake != null ? tahunSnake : (tahunCamel != null ? tahunCamel : 0);
        long indikatorId = indikatorSnake != null ? indikatorSnake : (indikatorCamel != null ? indikatorCamel : 0L);
        long unitKerjaId = unitSnake != null ? unitSnake : (unitCamel != null ? unitCamel : 0L);
        return service.resolve(tahun, level, indikatorId, unitKerjaId);
    }

    @PostMapping("/resolve-map")
    public Map<String, Object> resolveMap(@RequestBody JsonNode body) {
        return service.resolveMapFromBody(body);
    }

    @PutMapping
    public Map<String, Object> upsert(
            HttpServletRequest request,
            @RequestBody JsonNode body,
            @RequestParam(name = "confirm_lock_bypass", required = false, defaultValue = "false") boolean confirmBypass) {
        Long actor = actorUserId(request);
        return service.upsert(body, actor, confirmBypass);
    }

    @DeleteMapping
    public ResponseEntity<Map<String, Object>> delete(
            HttpServletRequest request,
            @RequestBody JsonNode body,
            @RequestParam(name = "confirm_lock_bypass", required = false, defaultValue = "false") boolean confirmBypass) {
        Long actor = actorUserId(request);
        return ResponseEntity.ok(service.delete(body, actor, confirmBypass));
    }

    @GetMapping("/lock")
    public Map<String, Object> getLock(
            @RequestParam(name = "tahun_perencanaan", required = false) Integer tahunSnake,
            @RequestParam(name = "tahunPerencanaan", required = false) Integer tahunCamel,
            @RequestParam String level) {
        int tahun = tahunSnake != null ? tahunSnake : (tahunCamel != null ? tahunCamel : 0);
        return service.getLock(tahun, level);
    }

    @PutMapping("/lock")
    public Map<String, Object> setLock(HttpServletRequest request, @RequestBody JsonNode body) {
        Long actor = actorUserId(request);
        return service.setLock(body, actor);
    }

    @GetMapping("/riwayat")
    public List<Map<String, Object>> riwayat(
            @RequestParam(name = "tahun_perencanaan", required = false) Integer tahunSnake,
            @RequestParam(name = "tahunPerencanaan", required = false) Integer tahunCamel,
            @RequestParam(required = false) String level,
            @RequestParam(name = "unit_kerja_id", required = false) Long unitSnake,
            @RequestParam(name = "unitKerjaId", required = false) Long unitCamel) {
        Integer tahun = tahunSnake != null ? tahunSnake : tahunCamel;
        Long unitKerjaId = unitSnake != null ? unitSnake : unitCamel;
        return service.listHistory(tahun, level, unitKerjaId);
    }

    private Long actorUserId(HttpServletRequest request) {
        try {
            return sessions.requireUserId(request);
        } catch (RuntimeException ignored) {
            return null;
        }
    }
}