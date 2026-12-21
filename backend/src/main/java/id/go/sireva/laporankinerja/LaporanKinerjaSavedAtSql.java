package id.go.sireva.laporankinerja;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.LinkedHashMap;
import java.util.Map;

/** Waktu simpan terakhir sebagai string ISO — aman untuk JSON (tanpa objek LocalDateTime). */
public final class LaporanKinerjaSavedAtSql {
    public static final String SAVED_AT_SELECT =
            "COALESCE(updated_at, created_at) AS saved_at";

    private LaporanKinerjaSavedAtSql() {
    }

    public static void putSavedAtOnMap(Map<String, Object> target, ResultSet result) throws SQLException {
        Object raw = result.getObject("saved_at");
        if (raw == null) {
            return;
        }
        String iso = toIsoString(raw);
        if (iso == null || iso.isBlank()) {
            return;
        }
        target.put("savedAt", iso);
        target.put("createdAt", iso);
    }

    static String toIsoString(Object raw) {
        if (raw instanceof java.time.OffsetDateTime odt) {
            return odt.toString();
        }
        if (raw instanceof java.time.Instant instant) {
            return instant.toString();
        }
        if (raw instanceof java.time.LocalDateTime ldt) {
            return ldt.atZone(java.time.ZoneId.of("Asia/Jakarta")).toOffsetDateTime().toString();
        }
        if (raw instanceof java.sql.Timestamp ts) {
            return ts.toInstant().toString();
        }
        String text = String.valueOf(raw).trim();
        if (text.isEmpty() || "null".equalsIgnoreCase(text)) {
            return null;
        }
        if (text.indexOf(' ') > 0 && text.indexOf('T') < 0) {
            text = text.replaceFirst(" ", "T");
        }
        return text;
    }

    public static Map<String, Object> baseRow(ResultSet result, long id, int tahun, String unitKerja, String status)
            throws SQLException {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", id);
        m.put("tahun", tahun);
        m.put("unitKerja", unitKerja);
        m.put("status", status);
        putSavedAtOnMap(m, result);
        return m;
    }
}