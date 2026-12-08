package id.go.sireva.planning;

import java.util.Map;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import id.go.sireva.common.JdbcRows;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class PlanningInputAccessRepository {
    private final JdbcTemplate jdbcTemplate;
    private final ObjectMapper objectMapper;

    public PlanningInputAccessRepository(JdbcTemplate jdbcTemplate, ObjectMapper objectMapper) {
        this.jdbcTemplate = jdbcTemplate;
        this.objectMapper = objectMapper;
    }

    public Map<String, Object> get(String scopeKey) {
        var rows = jdbcTemplate.query(
                """
                        SELECT scope_key, global_open, row_open::text AS row_open, updated_at::text AS updated_at
                        FROM sireva.planning_input_access WHERE scope_key = ?
                        """,
                JdbcRows.CAMEL_MAP,
                scopeKey);
        if (rows.isEmpty()) {
            return Map.of("scopeKey", scopeKey, "globalOpen", true, "rowOpen", "{}");
        }
        return rows.get(0);
    }

    public void save(String scopeKey, boolean globalOpen, String rowOpenJson) {
        jdbcTemplate.update(
                """
                        INSERT INTO sireva.planning_input_access (scope_key, global_open, row_open, updated_at)
                        VALUES (?, ?, ?::jsonb, CURRENT_TIMESTAMP)
                        ON CONFLICT (scope_key) DO UPDATE SET
                            global_open = EXCLUDED.global_open,
                            row_open = EXCLUDED.row_open,
                            updated_at = CURRENT_TIMESTAMP
                        """,
                scopeKey,
                globalOpen,
                rowOpenJson == null || rowOpenJson.isBlank() ? "{}" : rowOpenJson);
    }

    public String toJson(Map<String, Boolean> rowOpen) {
        try {
            return objectMapper.writeValueAsString(rowOpen);
        } catch (JsonProcessingException e) {
            return "{}";
        }
    }
}
