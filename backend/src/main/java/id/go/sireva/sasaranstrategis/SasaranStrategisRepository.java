package id.go.sireva.sasaranstrategis;

import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.StringJoiner;
import java.util.regex.Pattern;

import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

@Repository
public class SasaranStrategisRepository {
    private static final RowMapper<SasaranStrategis> ROW_MAPPER = thisRowMapper();
    private final JdbcTemplate jdbcTemplate;

    public SasaranStrategisRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    private static RowMapper<SasaranStrategis> thisRowMapper() {
        return (result, rowNumber) -> {
            int order = result.getInt("nomor_urut");
            boolean active = result.getBoolean("is_active");
            Boolean nullableActive = result.wasNull() ? null : active;
            Timestamp deletedAt = result.getTimestamp("deleted_at");
            Timestamp createdAt = result.getTimestamp("created_at");
            Timestamp updatedAt = result.getTimestamp("updated_at");
            return new SasaranStrategis(result.getLong("id"), result.getString("tahun"), order,
                    result.getString("kode_ss"), result.getString("nama_ss"), result.getString("pengampu"),
                    result.getString("instansi_terkait"), nullableActive,
                    deletedAt == null ? null : deletedAt.toLocalDateTime(),
                    createdAt == null ? null : createdAt.toLocalDateTime(),
                    updatedAt == null ? null : updatedAt.toLocalDateTime());
        };
    }

    public List<Map<String, Object>> findAllFlattened() {
        return jdbcTemplate.query("""
                SELECT ss.id, ss.kode_ss, ss.nama_ss, ss.nomor_urut, ss.tahun, ss.unit_kerja_id,
                       ss.instansi_terkait,
                       COALESCE(uk.nama, ss.pengampu) AS pengampu,
                       uk.nama AS owner_unit_name,
                       ik.id AS indikator_id, ik.kode AS indikator_kode, ik.nama AS indikator_nama,
                       ik.satuan AS indikator_satuan, ik.instansi_terkait AS indikator_instansi_terkait,
                       tik.tahun AS target_tahun, tik.target AS target_value
                FROM sireva.sasaran_strategis ss
                LEFT JOIN sireva.unit_kerja uk ON uk.id = ss.unit_kerja_id
                LEFT JOIN sireva.indikator_strategis ik ON ik.sasaran_strategis_id = ss.id
                LEFT JOIN sireva.target_indikator_strategis tik ON tik.indikator_id = ik.id
                WHERE ss.deleted_at IS NULL
                ORDER BY ss.nomor_urut, ik.id, tik.tahun
                """,
                (org.springframework.jdbc.core.ResultSetExtractor<List<Map<String, Object>>>) result -> flattenRows(
                        result));
    }

    private List<Map<String, Object>> flattenRows(ResultSet result) throws SQLException {
        List<Map<String, Object>> flattened = new ArrayList<>();
        Map<Long, Map<Long, Map<String, Object>>> rowsBySasaran = new LinkedHashMap<>();
        while (result.next()) {
            long sasaranId = result.getLong("id");
            Long indicatorId = nullableLong(result, "indikator_id");
            Map<Long, Map<String, Object>> indicatorRows = rowsBySasaran.computeIfAbsent(sasaranId,
                    ignored -> new LinkedHashMap<>());
            if (indicatorId == null) {
                if (indicatorRows.isEmpty()) {
                    flattened.add(baseRow(result, sasaranId, null));
                }
                continue;
            }

            Map<String, Object> row = indicatorRows.get(indicatorId);
            if (row == null) {
                row = baseRow(result, sasaranId, indicatorId);
                row.put("indikatorId", indicatorId);
                row.put("indikatorKode", result.getString("indikator_kode"));
                row.put("indikatorNama", result.getString("indikator_nama"));
                row.put("indikatorSatuan", result.getString("indikator_satuan"));
                row.put("indikatorInstansiTerkait", result.getString("indikator_instansi_terkait"));
                row.put("instansi_terkait", result.getString("indikator_instansi_terkait"));
                row.put("instansiTerkait", result.getString("indikator_instansi_terkait"));
                row.put("targets", new ArrayList<Map<String, Object>>());
                indicatorRows.put(indicatorId, row);
                flattened.add(row);
            }

            Integer targetYear = nullableInteger(result, "target_tahun");
            BigDecimal target = result.getBigDecimal("target_value");
            if (targetYear != null && target != null) {
                @SuppressWarnings("unchecked")
                List<Map<String, Object>> targets = (List<Map<String, Object>>) row.get("targets");
                targets.add(Map.of("tahun", targetYear, "target", target));
            }
        }
        return flattened;
    }

    private Map<String, Object> baseRow(ResultSet result, long id, Long indicatorId) throws SQLException {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id", indicatorId == null ? id : id + "-" + indicatorId);
        row.put("ssId", id);
        row.put("kodeSs", result.getString("kode_ss"));
        row.put("kode", result.getString("kode_ss"));
        row.put("namaSs", result.getString("nama_ss"));
        row.put("sasaranText", result.getString("nama_ss"));
        row.put("nomorUrut", result.getInt("nomor_urut"));
        row.put("unitKerjaId", nullableLong(result, "unit_kerja_id"));
        row.put("pengampu", result.getString("pengampu"));
        String instansi = result.getString("instansi_terkait");
        row.put("instansi_terkait", instansi);
        row.put("instansiTerkait", instansi);
        row.put("unit_kerja", result.getString("pengampu"));
        row.put("ownerUnitName", result.getString("owner_unit_name"));
        row.put("tahun", result.getString("tahun"));
        if (indicatorId == null) {
            row.put("indikatorNama", null);
            row.put("indikatorSatuan", null);
            row.put("targets", List.of());
        }
        return row;
    }

    public Optional<SasaranStrategis> findActiveById(Long id) {
        return jdbcTemplate.query("""
                SELECT id, tahun, nomor_urut, kode_ss, nama_ss, pengampu, instansi_terkait,
                       is_active, deleted_at, created_at, updated_at
                FROM sireva.sasaran_strategis WHERE id = ? AND deleted_at IS NULL
                """, ROW_MAPPER, id).stream().findFirst();
    }

    public List<Map<String, Object>> findIndicatorsAndTargets(Long sasaranId) {
        return jdbcTemplate.query("""
                SELECT ik.id, ik.kode, ik.nama, ik.satuan, tik.tahun, tik.target
                FROM sireva.indikator_strategis ik
                LEFT JOIN sireva.target_indikator_strategis tik ON tik.indikator_id = ik.id
                WHERE ik.sasaran_strategis_id = ?
                ORDER BY ik.id, tik.tahun
                """, result -> {
            Map<Long, Map<String, Object>> indicators = new LinkedHashMap<>();
            while (result.next()) {
                long id = result.getLong("id");
                Map<String, Object> indicator = indicators.computeIfAbsent(id, ignored -> {
                    Map<String, Object> value = new LinkedHashMap<>();
                    value.put("id", id);
                    try {
                        value.put("kode", result.getString("kode"));
                        value.put("nama", result.getString("nama"));
                        value.put("satuan", result.getString("satuan"));
                    } catch (SQLException exception) {
                        throw new IllegalStateException(exception);
                    }
                    value.put("targets", new ArrayList<Map<String, Object>>());
                    return value;
                });
                Integer year = nullableInteger(result, "tahun");
                BigDecimal target = result.getBigDecimal("target");
                if (year != null && target != null) {
                    @SuppressWarnings("unchecked")
                    List<Map<String, Object>> targets = (List<Map<String, Object>>) indicator.get("targets");
                    targets.add(Map.of("tahun", year, "target", target));
                }
            }
            return new ArrayList<>(indicators.values());
        });
    }

    public void lockYear(String year) {
        long lockId = Math.abs((long) year.hashCode());
        jdbcTemplate.query("SELECT pg_advisory_xact_lock(?)", result -> null, lockId);
    }

    public int maxOrderForYear(String year) {
        Integer max = jdbcTemplate.queryForObject(
                "SELECT coalesce(max(nomor_urut), 0) FROM sireva.sasaran_strategis WHERE tahun = ?",
                Integer.class, year);
        return max == null ? 0 : max;
    }

    private static final Pattern SS_KODE = Pattern.compile("^SS[.\\-](\\d+)$", Pattern.CASE_INSENSITIVE);

    public int nextFreeSsSequence(String year) {
        List<String> codes = jdbcTemplate.query("""
                SELECT DISTINCT kode_ss FROM sireva.sasaran_strategis
                WHERE tahun = ? AND deleted_at IS NULL AND kode_ss IS NOT NULL AND trim(kode_ss) <> ''
                """, (rs, rowNum) -> rs.getString("kode_ss"), year);
        Set<Integer> used = new HashSet<>();
        for (String code : codes) {
            if (code == null) {
                continue;
            }
            var matcher = SS_KODE.matcher(code.trim());
            if (matcher.matches()) {
                used.add(Integer.parseInt(matcher.group(1)));
            }
        }
        int n = 1;
        while (used.contains(n)) {
            n++;
        }
        return n;
    }

    public int nextFreeNomorUrut(String year) {
        List<Integer> orders = jdbcTemplate.query("""
                SELECT nomor_urut FROM sireva.sasaran_strategis WHERE tahun = ?
                """, (rs, rowNum) -> rs.getInt("nomor_urut"), year);
        Set<Integer> used = new HashSet<>(orders);
        int n = 1;
        while (used.contains(n)) {
            n++;
        }
        return n;
    }

    public Optional<Long> findSoftDeletedIdByYearAndSsSequence(String year, int sequence) {
        List<Map.Entry<Long, String>> rows = jdbcTemplate.query("""
                SELECT id, kode_ss FROM sireva.sasaran_strategis
                WHERE tahun = ? AND deleted_at IS NOT NULL
                """, (rs, rowNum) -> Map.entry(rs.getLong("id"), rs.getString("kode_ss")), year);
        for (var row : rows) {
            var seq = id.go.sireva.common.RenstraKodeStandar.parseSasaranSequence("SS", row.getValue());
            if (seq.isPresent() && seq.getAsInt() == sequence) {
                return Optional.of(row.getKey());
            }
        }
        return Optional.empty();
    }

    public Optional<Long> findActiveIdByYearAndKode(String year, String kodeSs) {
        List<Long> ids = jdbcTemplate.query("""
                SELECT id FROM sireva.sasaran_strategis
                WHERE tahun = ? AND upper(trim(kode_ss)) = upper(trim(?)) AND deleted_at IS NULL
                LIMIT 1
                """, (rs, rowNum) -> rs.getLong("id"), year, kodeSs);
        return ids.stream().findFirst();
    }

    public Optional<String> findActiveKodeByYearAndKode(String year, String kodeSs) {
        List<String> codes = jdbcTemplate.query("""
                SELECT kode_ss FROM sireva.sasaran_strategis
                WHERE tahun = ? AND upper(trim(kode_ss)) = upper(trim(?)) AND deleted_at IS NULL
                LIMIT 1
                """, (rs, rowNum) -> rs.getString("kode_ss"), year, kodeSs);
        return codes.stream().findFirst();
    }

    /** Record soft-deleted dengan kode yang sama — bisa diaktifkan kembali (master CRUD). */
    public Optional<Long> findSoftDeletedIdByYearAndKode(String year, String kodeSs) {
        List<Long> ids = jdbcTemplate.query("""
                SELECT id FROM sireva.sasaran_strategis
                WHERE tahun = ? AND upper(trim(kode_ss)) = upper(trim(?)) AND deleted_at IS NOT NULL
                ORDER BY id DESC
                LIMIT 1
                """, (rs, rowNum) -> rs.getLong("id"), year, kodeSs);
        return ids.stream().findFirst();
    }

    public boolean existsOtherActiveWithKode(String year, String kodeSs, long excludeId) {
        Boolean exists = jdbcTemplate.queryForObject("""
                SELECT EXISTS(
                    SELECT 1 FROM sireva.sasaran_strategis
                    WHERE tahun = ? AND upper(trim(kode_ss)) = upper(trim(?))
                      AND deleted_at IS NULL AND id <> ?
                )
                """, Boolean.class, year, kodeSs, excludeId);
        return Boolean.TRUE.equals(exists);
    }

    public Optional<SasaranStrategis> reactivateMaster(
            long id, String name, String code, String owner, String related, Integer unitKerjaId) {
        return jdbcTemplate.query("""
                UPDATE sireva.sasaran_strategis
                SET deleted_at = NULL, is_active = true, nama_ss = ?, kode_ss = ?, pengampu = ?,
                    instansi_terkait = ?, unit_kerja_id = coalesce(?, unit_kerja_id),
                    updated_at = CURRENT_TIMESTAMP
                WHERE id = ?
                RETURNING id, tahun, nomor_urut, kode_ss, nama_ss, pengampu, instansi_terkait,
                          is_active, deleted_at, created_at, updated_at
                """, ROW_MAPPER, name, code, owner, related, unitKerjaId, id).stream().findFirst();
    }

    public Integer findLanUnitId() {
        List<Integer> ids = jdbcTemplate.query("""
                SELECT id FROM sireva.unit_kerja
                WHERE upper(kode) = 'LAN' OR level = 0
                ORDER BY CASE WHEN upper(kode) = 'LAN' THEN 0 ELSE 1 END, id
                LIMIT 1
                """, (rs, rowNum) -> rs.getInt("id"));
        return ids.stream().findFirst().orElse(null);
    }

    public String findLanUnitName() {
        List<String> names = jdbcTemplate.query("""
                SELECT nama FROM sireva.unit_kerja
                WHERE upper(kode) = 'LAN' OR level = 0
                ORDER BY CASE WHEN upper(kode) = 'LAN' THEN 0 ELSE 1 END, id
                LIMIT 1
                """, (rs, rowNum) -> rs.getString("nama"));
        return names.stream().findFirst().orElse("Lembaga Administrasi Negara");
    }

    public SasaranStrategis create(String year, int order, String code, String name, String owner, String related) {
        Integer unitId = findLanUnitId();
        String pengampu = owner == null || owner.isBlank() ? findLanUnitName() : owner;
        return jdbcTemplate.query("""
                INSERT INTO sireva.sasaran_strategis
                    (tahun, nomor_urut, kode_ss, nama_ss, pengampu, instansi_terkait, unit_kerja_id)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                RETURNING id, tahun, nomor_urut, kode_ss, nama_ss, pengampu, instansi_terkait,
                          is_active, deleted_at, created_at, updated_at
                """, ROW_MAPPER, year, order, code, name, pengampu, related, unitId).get(0);
    }

    public Optional<SasaranStrategis> update(Long id, JsonNode body) {
        StringJoiner assignments = new StringJoiner(", ");
        List<Object> parameters = new ArrayList<>();
        addUpdate(body, "nama_ss", "nama_ss", assignments, parameters);
        addUpdate(body, "sasaranText", "nama_ss", assignments, parameters);
        addUpdate(body, "namaSs", "nama_ss", assignments, parameters);
        addUpdate(body, "kode_ss", "kode_ss", assignments, parameters);
        addUpdate(body, "kode", "kode_ss", assignments, parameters);
        addUpdate(body, "kodeSs", "kode_ss", assignments, parameters);
        addUpdate(body, "pengampu", "pengampu", assignments, parameters);
        addInstansiTerkaitUpdate(body, assignments, parameters);
        if (body.has("is_active")) {
            assignments.add("is_active = ?");
            parameters.add(body.get("is_active").isNull() ? null : body.get("is_active").asBoolean());
        }
        assignments.add("updated_at = CURRENT_TIMESTAMP");
        parameters.add(id);
        return jdbcTemplate.query("""
                UPDATE sireva.sasaran_strategis SET %s WHERE id = ? AND deleted_at IS NULL
                RETURNING id, tahun, nomor_urut, kode_ss, nama_ss, pengampu, instansi_terkait,
                          is_active, deleted_at, created_at, updated_at
                """.formatted(assignments), ROW_MAPPER, parameters.toArray()).stream().findFirst();
    }

    public int countActiveChildren(Long id) {
        Integer count = jdbcTemplate.queryForObject("""
                SELECT count(*) FROM sireva.sasaran_program WHERE ss_id = ? AND deleted_at IS NULL
                """, Integer.class, id);
        return count == null ? 0 : count;
    }

    public int countIndikator(Long ssId) {
        Integer count = jdbcTemplate.queryForObject("""
                SELECT count(*) FROM sireva.indikator_strategis WHERE sasaran_strategis_id = ?
                """, Integer.class, ssId);
        return count == null ? 0 : count;
    }

    /** Hapus permanen (master uji / tanpa anak) — nomor kode SS bisa dipakai lagi. */
    public boolean hardDeleteMaster(Long id) {
        return jdbcTemplate.update("DELETE FROM sireva.sasaran_strategis WHERE id = ?", id) > 0;
    }

    public boolean softDelete(Long id) {
        return jdbcTemplate.update("""
                UPDATE sireva.sasaran_strategis
                SET is_active = false, deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
                WHERE id = ? AND deleted_at IS NULL
                """, id) > 0;
    }

    private Integer nullableInteger(ResultSet result, String column) throws SQLException {
        int value = result.getInt(column);
        return result.wasNull() ? null : value;
    }

    private Long nullableLong(ResultSet result, String column) throws SQLException {
        long value = result.getLong(column);
        return result.wasNull() ? null : value;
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
            parameters.add(value == null || value.isNull() ? null : value.asText());
        }
    }
}