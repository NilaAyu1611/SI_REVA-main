package id.go.sireva.indikatorstrategis;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.StringJoiner;
import java.util.stream.Collectors;

import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

@Repository
public class IndikatorStrategisRepository {
    private static final String COLUMNS = "id, sasaran_strategis_id, kode, nama, satuan, deskripsi, formula, instansi_terkait";
    private static final RowMapper<IndikatorStrategis> ROW_MAPPER = (result, rowNumber) -> {
        int sasaranId = result.getInt("sasaran_strategis_id");
        Integer nullableSasaranId = result.wasNull() ? null : sasaranId;
        return new IndikatorStrategis(result.getLong("id"), nullableSasaranId, result.getString("kode"),
                result.getString("nama"), result.getString("satuan"), result.getString("deskripsi"),
                result.getString("formula"), result.getString("instansi_terkait"));
    };

    private final JdbcTemplate jdbcTemplate;

    public IndikatorStrategisRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public List<IndikatorStrategis> find(Integer sasaranId) {
        if (sasaranId == null) {
            return jdbcTemplate.query("SELECT " + COLUMNS + " FROM sireva.indikator_strategis ORDER BY sasaran_strategis_id, id",
                    ROW_MAPPER);
        }
        List<Integer> groupIds = findSasaranIdsInKodeGroup(sasaranId);
        if (groupIds.isEmpty()) {
            groupIds = List.of(sasaranId);
        }
        String inClause = groupIds.stream().map(ignored -> "?").collect(Collectors.joining(", "));
        List<IndikatorStrategis> rows = jdbcTemplate.query(
                "SELECT " + COLUMNS + " FROM sireva.indikator_strategis WHERE sasaran_strategis_id IN (" + inClause
                        + ") ORDER BY id",
                ROW_MAPPER, groupIds.toArray());
        return dedupeAndSortForDisplay(rows);
    }

    private List<IndikatorStrategis> dedupeAndSortForDisplay(List<IndikatorStrategis> rows) {
        Map<String, IndikatorStrategis> byKey = new LinkedHashMap<>();
        for (IndikatorStrategis row : rows) {
            String kodeKey = row.kode() == null ? "" : row.kode().trim().toUpperCase(Locale.ROOT);
            Integer seq = parseIkssSequenceFromDbKode(row.kode());
            String dedupeKey;
            if (seq != null) {
                dedupeKey = "seq:" + seq;
            } else if (!kodeKey.isBlank()) {
                dedupeKey = "kode:" + kodeKey;
            } else {
                dedupeKey = "id:" + row.id();
            }
            IndikatorStrategis prev = byKey.get(dedupeKey);
            if (prev == null || (row.id() != null && prev.id() != null && row.id() < prev.id())) {
                byKey.put(dedupeKey, row);
            }
        }
        List<IndikatorStrategis> out = new ArrayList<>(byKey.values());
        out.sort(Comparator
                .comparing((IndikatorStrategis r) -> {
                    Integer seq = parseIkssSequenceFromDbKode(r.kode());
                    return seq == null ? 99999 : seq;
                })
                .thenComparing(r -> r.id() == null ? Long.MAX_VALUE : r.id()));
        return out;
    }

    public List<IndikatorStrategis> createBatch(List<IndikatorStrategis> indicators) {
        List<IndikatorStrategis> created = new ArrayList<>();
        for (IndikatorStrategis indicator : indicators) {
            created.addAll(jdbcTemplate.query("""
                    INSERT INTO sireva.indikator_strategis
                        (sasaran_strategis_id, kode, nama, satuan, deskripsi, formula, instansi_terkait)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                    RETURNING %s
                    """.formatted(COLUMNS), ROW_MAPPER, indicator.sasaranStrategisId(), indicator.kode(),
                    indicator.nama(), indicator.satuan(), indicator.deskripsi(), indicator.formula(),
                    indicator.instansiTerkait()));
        }
        return created;
    }

    public List<IndikatorStrategis> update(JsonNode body) {
        StringJoiner assignments = new StringJoiner(", ");
        List<Object> parameters = new ArrayList<>();
        addUpdate(body, "sasaranStrategisId", "sasaran_strategis_id", assignments, parameters);
        addUpdate(body, "kode", "kode", assignments, parameters);
        addUpdate(body, "nama", "nama", assignments, parameters);
        addUpdate(body, "satuan", "satuan", assignments, parameters);
        addUpdate(body, "deskripsi", "deskripsi", assignments, parameters);
        addUpdate(body, "formula", "formula", assignments, parameters);
        addInstansiTerkaitUpdate(body, assignments, parameters);
        parameters.add(body.path("id").asLong());
        return jdbcTemplate.query("UPDATE sireva.indikator_strategis SET " + assignments
                + " WHERE id = ? RETURNING " + COLUMNS, ROW_MAPPER, parameters.toArray());
    }

    public List<IndikatorStrategis> delete(Long id) {
        return jdbcTemplate.query("DELETE FROM sireva.indikator_strategis WHERE id = ? RETURNING " + COLUMNS,
                ROW_MAPPER, id);
    }

    public Optional<IndikatorStrategis> findById(Long id) {
        return jdbcTemplate.query("SELECT " + COLUMNS + " FROM sireva.indikator_strategis WHERE id = ?",
                ROW_MAPPER, id).stream().findFirst();
    }

    public List<Integer> findSasaranIdsInKodeGroup(int sasaranStrategisId) {
        return jdbcTemplate.query("""
                WITH anchor AS (
                  SELECT upper(trim(kode_ss)) AS kk
                  FROM sireva.sasaran_strategis
                  WHERE id = ? AND deleted_at IS NULL
                )
                SELECT ss.id
                FROM sireva.sasaran_strategis ss
                INNER JOIN anchor a ON upper(trim(ss.kode_ss)) = a.kk
                WHERE ss.deleted_at IS NULL
                ORDER BY ss.id
                """, (result, rowNumber) -> result.getInt("id"), sasaranStrategisId);
    }

    /** Satu record induk (id terkecil) untuk menyimpan semua indikator grup SS. */
    public int resolvePrimarySasaranId(int sasaranStrategisId) {
        List<Integer> ids = findSasaranIdsInKodeGroup(sasaranStrategisId);
        if (ids.isEmpty()) {
            return sasaranStrategisId;
        }
        return ids.get(0);
    }

    public boolean existsKodeInKodeGroup(int sasaranStrategisId, String kode, Long excludeIndId) {
        List<Integer> sasaranIds = findSasaranIdsInKodeGroup(sasaranStrategisId);
        if (sasaranIds.isEmpty()) {
            return existsKodeOnSasaran(sasaranStrategisId, kode, excludeIndId);
        }
        return existsKodeOnSasaranIds(sasaranIds, kode, excludeIndId);
    }

    public int nextIkssSequenceForKodeGroup(int sasaranStrategisId) {
        List<Integer> sasaranIds = findSasaranIdsInKodeGroup(sasaranStrategisId);
        if (sasaranIds.isEmpty()) {
            return nextIkssSequenceForSasaran(sasaranStrategisId);
        }
        int max = 0;
        for (int id : sasaranIds) {
            max = Math.max(max, maxIkssSequenceForSasaran(id));
        }
        return max + 1;
    }

    private int maxIkssSequenceForSasaran(int sasaranStrategisId) {
        List<String> kodes = jdbcTemplate.query("""
                SELECT kode FROM sireva.indikator_strategis
                WHERE sasaran_strategis_id = ? AND kode IS NOT NULL AND trim(kode) <> ''
                """, (rs, rowNum) -> rs.getString("kode"), sasaranStrategisId);
        int max = 0;
        for (String kode : kodes) {
            Integer seq = parseIkssSequenceFromDbKode(kode);
            if (seq != null) {
                max = Math.max(max, seq);
            }
        }
        return max;
    }

    public Optional<String> findKodeSsBySasaranId(int sasaranStrategisId) {
        return jdbcTemplate.query("""
                SELECT kode_ss FROM sireva.sasaran_strategis
                WHERE id = ? AND deleted_at IS NULL
                """, (rs, rowNum) -> rs.getString("kode_ss"), sasaranStrategisId).stream()
                .filter(k -> k != null && !k.isBlank())
                .findFirst();
    }

    public int nextIndikatorSuffixForKodeGroup(int sasaranStrategisId) {
        int primaryId = resolvePrimarySasaranId(sasaranStrategisId);
        Optional<String> kodeSs = findKodeSsBySasaranId(primaryId);
        int ssSeq = 1;
        if (kodeSs.isPresent()) {
            var parsed = SasaranStrategisIndikatorCodeHelper.parseSsSasaranSequence(kodeSs.get());
            if (parsed.isPresent()) {
                ssSeq = parsed.getAsInt();
            }
        }
        List<Integer> sasaranIds = findSasaranIdsInKodeGroup(sasaranStrategisId);
        if (sasaranIds.isEmpty()) {
            sasaranIds = List.of(sasaranStrategisId);
        }
        int max = 0;
        for (int id : sasaranIds) {
            List<String> kodes = jdbcTemplate.query("""
                    SELECT kode FROM sireva.indikator_strategis
                    WHERE sasaran_strategis_id = ? AND kode IS NOT NULL AND trim(kode) <> ''
                    """, (rs, rowNum) -> rs.getString("kode"), id);
            for (String kode : kodes) {
                var suffix = SasaranStrategisIndikatorCodeHelper.parseIndikatorSuffix(kode, ssSeq);
                if (suffix.isPresent()) {
                    max = Math.max(max, suffix.getAsInt());
                }
            }
        }
        if (max > 0) {
            return max + 1;
        }
        return nextIkssSequenceForKodeGroup(sasaranStrategisId);
    }

    static Integer parseIkssSequenceFromDbKode(String kode) {
        if (kode == null || kode.isBlank()) {
            return null;
        }
        String raw = kode.trim();
        java.util.regex.Matcher ssDot = java.util.regex.Pattern.compile("(?i)^SS-(\\d+)\\.(\\d+)$").matcher(raw);
        if (ssDot.matches()) {
            return Integer.parseInt(ssDot.group(2));
        }
        java.util.regex.Matcher m = java.util.regex.Pattern.compile("(?i)^IKSS-(\\d+)$").matcher(raw);
        if (m.matches()) {
            return Integer.parseInt(m.group(1));
        }
        m = java.util.regex.Pattern.compile("(?i)^IKSS\\.\\d+\\.(\\d+)$").matcher(raw);
        if (m.matches()) {
            return Integer.parseInt(m.group(1));
        }
        String excelNorm = raw.replaceFirst("(?i)^EXCEL-", "");
        m = java.util.regex.Pattern.compile("(?i)^IKU-(\\d+)$").matcher(excelNorm);
        if (m.matches()) {
            return Integer.parseInt(m.group(1));
        }
        if (raw.toUpperCase(java.util.Locale.ROOT).startsWith("IK")) {
            m = java.util.regex.Pattern.compile("(\\d+)\\s*$").matcher(raw);
            if (m.find()) {
                return Integer.parseInt(m.group(1));
            }
        }
        return null;
    }

    private boolean existsKodeOnSasaranIds(List<Integer> sasaranIds, String kode, Long excludeIndId) {
        if (kode == null || kode.isBlank() || sasaranIds.isEmpty()) {
            return false;
        }
        String inClause = sasaranIds.stream().map(ignored -> "?").collect(Collectors.joining(", "));
        List<Object> params = new ArrayList<>(sasaranIds);
        params.add(kode.trim());
        StringBuilder sql = new StringBuilder("""
                SELECT EXISTS(
                  SELECT 1 FROM sireva.indikator_strategis ik
                  WHERE ik.sasaran_strategis_id IN (
                """);
        sql.append(inClause).append("""
                  )
                    AND ik.kode IS NOT NULL
                    AND upper(trim(ik.kode)) = upper(trim(?))
                """);
        if (excludeIndId != null) {
            sql.append(" AND ik.id <> ?");
            params.add(excludeIndId);
        }
        sql.append(")");
        Boolean exists = jdbcTemplate.queryForObject(sql.toString(), Boolean.class, params.toArray());
        return Boolean.TRUE.equals(exists);
    }

    public boolean existsKodeOnSasaran(int sasaranStrategisId, String kode, Long excludeId) {
        if (kode == null || kode.isBlank()) {
            return false;
        }
        String normalized = kode.trim();
        Boolean exists;
        if (excludeId == null) {
            exists = jdbcTemplate.queryForObject("""
                    SELECT EXISTS(
                      SELECT 1 FROM sireva.indikator_strategis
                      WHERE sasaran_strategis_id = ?
                        AND kode IS NOT NULL
                        AND upper(trim(kode)) = upper(trim(?))
                    )
                    """, Boolean.class, sasaranStrategisId, normalized);
        } else {
            exists = jdbcTemplate.queryForObject("""
                    SELECT EXISTS(
                      SELECT 1 FROM sireva.indikator_strategis
                      WHERE sasaran_strategis_id = ?
                        AND kode IS NOT NULL
                        AND upper(trim(kode)) = upper(trim(?))
                        AND id <> ?
                    )
                    """, Boolean.class, sasaranStrategisId, normalized, excludeId);
        }
        return Boolean.TRUE.equals(exists);
    }

    public int nextIkssSequenceForSasaran(int sasaranStrategisId) {
        return maxIkssSequenceForSasaran(sasaranStrategisId) + 1;
    }

    private void addInstansiTerkaitUpdate(JsonNode body, StringJoiner assignments, List<Object> parameters) {
        if (!body.has("instansi_terkait") && !body.has("instansiTerkait")) {
            return;
        }
        assignments.add("instansi_terkait = ?");
        JsonNode value = body.has("instansi_terkait") ? body.get("instansi_terkait") : body.get("instansiTerkait");
        if (value == null || value.isNull()) {
            parameters.add(null);
            return;
        }
        String text = value.asText().trim();
        parameters.add(text.isEmpty() ? null : text);
    }

    private void addUpdate(JsonNode body, String field, String column, StringJoiner assignments,
            List<Object> parameters) {
        if (body.has(field)) {
            assignments.add(column + " = ?");
            JsonNode value = body.get(field);
            parameters.add(value == null || value.isNull() ? null : value.isNumber() ? value.numberValue() : value.asText());
        }
    }
}