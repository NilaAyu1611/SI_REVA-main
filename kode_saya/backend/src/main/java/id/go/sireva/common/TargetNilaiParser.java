package id.go.sireva.common;

import java.math.BigDecimal;

import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

/** Normalisasi nilai target ke BigDecimal untuk kolom PostgreSQL numeric. */
public final class TargetNilaiParser {

    private TargetNilaiParser() {
    }

    public static BigDecimal fromJson(JsonNode body, String field) {
        if (body == null || !body.has(field) || body.path(field).isNull()) {
            return null;
        }
        JsonNode node = body.path(field);
        if (node.isNumber()) {
            return node.decimalValue();
        }
        return fromString(node.asText(null));
    }

    public static BigDecimal fromString(String raw) {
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
