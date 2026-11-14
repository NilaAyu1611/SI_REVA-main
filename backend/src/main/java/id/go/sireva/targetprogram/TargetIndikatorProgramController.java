package id.go.sireva.targetprogram;

import java.math.BigDecimal;
import java.util.List;

import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/target-indikator-program")
public class TargetIndikatorProgramController {
    private final JdbcTemplate jdbcTemplate;

    public TargetIndikatorProgramController(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    private static final org.springframework.jdbc.core.RowMapper<TargetIndikatorProgram> ROW_MAPPER =
            (result, rowNumber) -> new TargetIndikatorProgram(result.getLong("id"),
                    result.getInt("indikator_id"), result.getInt("tahun"), result.getBigDecimal("target"));

    @GetMapping
    public List<TargetIndikatorProgram> find(@RequestParam(required = false) Integer indikatorId) {
        String sql = "SELECT id, indikator_id, tahun, target FROM sireva.target_indikator_program"
                + (indikatorId == null ? "" : " WHERE indikator_id = ?");
        return indikatorId == null ? jdbcTemplate.query(sql, ROW_MAPPER)
                : jdbcTemplate.query(sql, ROW_MAPPER, indikatorId);
    }

    @PostMapping
    public List<TargetIndikatorProgram> create(@RequestBody JsonNode body) {
        int indicatorId = requiredInt(body, "indikatorId");
        int year = requiredInt(body, "tahun");
        BigDecimal target = parseTarget(body);

        List<Long> existing = jdbcTemplate.query("""
                SELECT id FROM sireva.target_indikator_program
                WHERE indikator_id = ? AND tahun = ?
                ORDER BY id
                LIMIT 1
                """, (result, rowNumber) -> result.getLong("id"), indicatorId, year);
        if (!existing.isEmpty()) {
            return jdbcTemplate.query("""
                    UPDATE sireva.target_indikator_program SET target = ? WHERE id = ?
                    RETURNING id, indikator_id, tahun, target
                    """, ROW_MAPPER, target, existing.get(0));
        }
        return jdbcTemplate.query("""
                INSERT INTO sireva.target_indikator_program (indikator_id, tahun, target)
                VALUES (?, ?, ?)
                RETURNING id, indikator_id, tahun, target
                """, ROW_MAPPER, indicatorId, year, target);
    }

    @PutMapping
    public List<TargetIndikatorProgram> update(@RequestBody JsonNode body) {
        if (!body.hasNonNull("id")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "ID is required");
        }
        return jdbcTemplate.query("""
                UPDATE sireva.target_indikator_program SET indikator_id = ?, tahun = ?, target = ? WHERE id = ?
                RETURNING id, indikator_id, tahun, target
                """, ROW_MAPPER, body.path("indikatorId").asInt(), body.path("tahun").asInt(),
                parseTarget(body), body.path("id").asLong());
    }

    @DeleteMapping
    public List<TargetIndikatorProgram> delete(@RequestBody JsonNode body) {
        if (!body.hasNonNull("id")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "ID is required");
        }
        return jdbcTemplate.query(
                "DELETE FROM sireva.target_indikator_program WHERE id = ? RETURNING id, indikator_id, tahun, target",
                ROW_MAPPER, body.path("id").asLong());
    }

    private int requiredInt(JsonNode body, String field) {
        if (!body.hasNonNull(field) || !body.path(field).canConvertToInt()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, field + " wajib diisi");
        }
        return body.path(field).asInt();
    }

    /** Kolom target numeric; string dari frontend dinormalisasi ke BigDecimal. */
    private BigDecimal parseTarget(JsonNode body) {
        if (!body.has("target") || body.path("target").isNull()) {
            return null;
        }
        JsonNode node = body.path("target");
        if (node.isNumber()) {
            return node.decimalValue();
        }
        String raw = node.asText(null);
        if (raw == null || raw.isBlank()) {
            return null;
        }
        String normalized = raw.trim().replace(',', '.');
        try {
            return new BigDecimal(normalized);
        } catch (NumberFormatException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Nilai target tidak valid: " + raw.trim());
        }
    }
}
