package id.go.sireva.planning;

import java.math.BigDecimal;
import java.util.Map;

import com.fasterxml.jackson.databind.JsonNode;
import id.go.sireva.common.JsonValues;

/** Ubah body JSON menjadi baseline tervalidasi atau meta dari baris existing. */
public final class PlanningBaselineBodyParser {

    private PlanningBaselineBodyParser() {}

    public record ParseResult(PlanningBaselineRules.ParsedBaseline parsed, boolean changed) {}

    public static ParseResult resolve(
            JsonNode body,
            boolean adminEdit,
            Map<String, Object> existingRow,
            Long actorUserId) {
        return resolve(body, adminEdit, existingRow, actorUserId, true);
    }

  public static ParseResult resolve(
            JsonNode body,
            boolean adminEdit,
            Map<String, Object> existingRow,
            Long actorUserId,
            boolean requireBaselineReferensi) {
        BigDecimal nilaiLama = decimalFromRow(existingRow == null ? null : existingRow.get("baselineNilai"));
        String urlLama = urlFromRow(existingRow);

        boolean hasNilaiKey = body.has("baselineNilai") || body.has("baseline");
        boolean hasUrlKey = body.has("baselineReferensiUrl") || body.has("baselineLinkReferensi");

        if (!hasNilaiKey && !hasUrlKey && existingRow != null) {
            var meta = metaFromRow(existingRow, actorUserId);
            var stub = new PlanningBaselineRules.ParsedBaseline(
                    meta.nilai(), meta.tahun(), meta.referensiUrl(), meta.sumber());
            return new ParseResult(stub, false);
        }

        boolean explicitClearNilai =
                body.has("baselineNilai") && body.get("baselineNilai").isNull()
                        || body.has("baseline") && body.get("baseline").isNull();

        String raw = "";
        if (body.has("baselineNilai") && !body.get("baselineNilai").isNull()) {
            raw = body.get("baselineNilai").asText().trim();
        } else if (body.has("baseline") && !body.get("baseline").isNull()) {
            raw = body.get("baseline").asText().trim();
        } else if (!explicitClearNilai && existingRow != null && existingRow.get("baselineNilai") != null) {
            raw = String.valueOf(existingRow.get("baselineNilai")).trim();
        }

        Integer tahun = intFromBody(body, "baselineTahun");
        if (tahun == null && existingRow != null && existingRow.get("baselineTahun") != null) {
            tahun = ((Number) existingRow.get("baselineTahun")).intValue();
        }
        if (tahun == null && !raw.isEmpty()) {
            tahun = intFromBody(body, "tahun");
        }

        String urlFromBody = JsonValues.firstText(body, "baselineReferensiUrl", "baselineLinkReferensi");
        if (urlFromBody == null) {
            urlFromBody = "";
        }
        String url = urlFromBody;
        if (url.isEmpty() && !hasUrlKey && existingRow != null) {
            url = urlFromRow(existingRow);
        }

        String alasan = JsonValues.firstText(body, "baselineAlasan", "alasanBaseline");
        String actorSumber = adminEdit ? "manual_admin" : "manual_unit";
        if (existingRow != null && "otomatis".equals(String.valueOf(existingRow.get("baselineSumber")))) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.CONFLICT,
                    "Baseline otomatis tidak dapat diubah manual.");
        }

        var parsed = PlanningBaselineRules.parseAndValidate(
                raw, tahun, url, actorSumber, adminEdit, alasan, requireBaselineReferensi);
        boolean changed = baselineChanged(nilaiLama, urlLama, parsed);
        return new ParseResult(parsed, changed);
    }

    public static PlanningBaselineMeta toMeta(PlanningBaselineRules.ParsedBaseline parsed, Long actorUserId) {
        if (parsed.nilai() == null) {
            return PlanningBaselineMeta.empty();
        }
        return new PlanningBaselineMeta(
                parsed.nilai(),
                parsed.tahun(),
                parsed.sumber(),
                parsed.referensiUrl(),
                actorUserId);
    }

    public static PlanningBaselineMeta metaFromRow(Map<String, Object> row, Long actorUserId) {
        if (row == null) {
            return PlanningBaselineMeta.empty();
        }
        BigDecimal nilai = decimalFromRow(row.get("baselineNilai"));
        Integer tahun = row.get("baselineTahun") != null ? ((Number) row.get("baselineTahun")).intValue() : null;
        String sumber = row.get("baselineSumber") != null ? String.valueOf(row.get("baselineSumber")) : null;
        String url = urlFromRow(row);
        Long oleh = row.get("baselineDiisiOleh") != null
                ? ((Number) row.get("baselineDiisiOleh")).longValue()
                : actorUserId;
        return new PlanningBaselineMeta(nilai, tahun, sumber, url.isEmpty() ? null : url, oleh);
    }

    private static boolean baselineChanged(
            BigDecimal lama, String urlLama, PlanningBaselineRules.ParsedBaseline baru) {
        if (lama == null && baru.nilai() == null) {
            return !normalize(urlLama).equals(normalize(baru.referensiUrl()));
        }
        if (lama == null || baru.nilai() == null) {
            return true;
        }
        if (lama.compareTo(baru.nilai()) != 0) {
            return true;
        }
        return !normalize(urlLama).equals(normalize(baru.referensiUrl()));
    }

    private static String normalize(String url) {
        return url == null ? "" : url.trim();
    }

    private static String urlFromRow(Map<String, Object> row) {
        if (row == null) {
            return "";
        }
        String url = row.get("baselineReferensiUrl") != null
                ? String.valueOf(row.get("baselineReferensiUrl")).trim()
                : "";
        if (url.isEmpty() && row.get("baselineLinkReferensi") != null) {
            url = String.valueOf(row.get("baselineLinkReferensi")).trim();
        }
        return url;
    }

    private static BigDecimal decimalFromRow(Object raw) {
        if (raw == null) {
            return null;
        }
        if (raw instanceof BigDecimal bd) {
            return bd;
        }
        String s = String.valueOf(raw).trim();
        if (s.isEmpty()) {
            return null;
        }
        return new BigDecimal(s);
    }

    private static Integer intFromBody(JsonNode body, String key) {
        Long v = JsonValues.longValue(body, key);
        return v == null ? null : v.intValue();
    }
}