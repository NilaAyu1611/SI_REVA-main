package id.go.sireva.planning;

import java.util.Map;

import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/planning-input-access")
public class PlanningInputAccessController {

    private final PlanningInputAccessRepository inputAccessRepository;

    public PlanningInputAccessController(PlanningInputAccessRepository inputAccessRepository) {
        this.inputAccessRepository = inputAccessRepository;
    }

    @GetMapping
    public Map<String, Object> getInputAccess(@RequestParam String scope) {
        return inputAccessRepository.get(scope);
    }

    @PutMapping
    public ResponseEntity<Void> putInputAccess(@RequestBody JsonNode body) {
        String scope = body.path("scopeKey").asText("");
        if (scope.isBlank()) {
            scope = body.path("scope").asText("");
        }
        if (scope.isBlank()) {
            return ResponseEntity.badRequest().build();
        }
        boolean globalOpen = !body.has("globalOpen") || body.get("globalOpen").asBoolean(true);
        String rowOpen = body.has("rowOpen") ? body.get("rowOpen").toString() : "{}";
        inputAccessRepository.save(scope, globalOpen, rowOpen);
        return ResponseEntity.noContent().build();
    }
}