package id.go.sireva.pemantauantwaccess;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import id.go.sireva.common.JdbcRows;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class PemantauanTwAccessRepository {

    private final JdbcTemplate jdbcTemplate;
    private final ObjectMapper objectMapper;

    public PemantauanTwAccessRepository(JdbcTemplate jdbcTemplate, ObjectMapper objectMapper) {
        this.jdbcTemplate = jdbcTemplate;
        this.objectMapper = objectMapper;
    }

    public Optional<PemantauanTwAccessResponse> findByScope(String scopeKey) {
        var rows = jdbcTemplate.query(
                """
                        SELECT scope_key, flags::text AS flags
                        FROM sireva.pemantauan_tw_access
                        WHERE scope_key = ?
                        """,
                JdbcRows.CAMEL_MAP,
                scopeKey);
        if (rows.isEmpty()) {
            return Optional.empty();
        }
        return Optional.of(parseRow(scopeKey, rows.get(0).get("flags")));
    }

    public PemantauanTwAccessResponse upsert(String scopeKey, JsonNode flagsJson) {
        String flagsText = flagsJson == null || flagsJson.isNull() ? defaultFlagsText() : flagsJson.toString();
        jdbcTemplate.update(
                """
                        INSERT INTO sireva.pemantauan_tw_access (scope_key, flags, updated_at)
                        VALUES (?, ?::jsonb, CURRENT_TIMESTAMP)
                        ON CONFLICT (scope_key) DO UPDATE SET
                            flags = EXCLUDED.flags,
                            updated_at = CURRENT_TIMESTAMP
                        """,
                scopeKey,
                flagsText);
        return parseRow(scopeKey, flagsText);
    }

    private PemantauanTwAccessResponse parseRow(String scopeKey, Object flagsRaw) {
        try {
            String text = flagsRaw == null ? defaultFlagsText() : String.valueOf(flagsRaw);
            Map<String, Map<String, Boolean>> root =
                    objectMapper.readValue(text, new TypeReference<Map<String, Map<String, Boolean>>>() {});
            return new PemantauanTwAccessResponse(
                    scopeKey,
                    new HashMap<>(root.getOrDefault("twPaksaBuka", Map.of())),
                    new HashMap<>(root.getOrDefault("revBuka", Map.of())),
                    new HashMap<>(root.getOrDefault("twPaksaKunci", Map.of())));
        } catch (Exception e) {
            return PemantauanTwAccessResponse.empty(scopeKey);
        }
    }

    private static String defaultFlagsText() {
        return "{\"twPaksaBuka\":{},\"revBuka\":{},\"twPaksaKunci\":{}}";
    }
}