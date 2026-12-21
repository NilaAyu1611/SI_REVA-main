package id.go.sireva.sasaranprogram;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.StringJoiner;

import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

@Repository
public class SasaranProgramRepository {
    private static final RowMapper<SasaranProgram> ROW_MAPPER = (result, rowNumber) -> {
        int ssId = result.getInt("ss_id");
        Integer nullableSsId = result.wasNull() ? null : ssId;
        int order = result.getInt("nomor_urut");
        int ikssId = result.getInt("ikss_id");
        Integer nullableIkssId = result.wasNull() ? null : ikssId;
        boolean active = result.getBoolean("is_active");
        Boolean nullableActive = result.wasNull() ? null : active;
        Timestamp deletedAt = result.getTimestamp("deleted_at");
        Timestamp createdAt = result.getTimestamp("created_at");
        Timestamp updatedAt = result.getTimestamp("updated_at");
        return new SasaranProgram(result.getLong("id"), nullableSsId, order, result.getString("kode_sp"),
                result.getString("nama_sp"), result.getString("pengampu"), result.getString("instansi_terkait"),
                nullableIkssId, nullableActive, deletedAt == null ? null : deletedAt.toLocalDateTime(),
                createdAt == null ? null : createdAt.toLocalDateTime(),
                updatedAt == null ? null : updatedAt.toLocalDateTime());
    };

    private final JdbcTemplate jdbcTemplate;

    public SasaranProgramRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public List<Map<String, Object>> findFlattened(Long id, Integer ssId, Long indicatorId) {
        return jdbcTemplate.query("""
                SELECT sp.id, sp.ss_id, sp.unit_kerja_id, sp.ikss_id, isg.nama AS is_nama,
                       ss.kode_ss AS ss_kode, ss.nama_ss AS ss_nama,
                       sp.nomor_urut, sp.kode_sp,
                       sp.nama_sp, sp.pengampu, sp.instansi_terkait,
                       COALESCE(uk_sp.nama, sp.pengampu) AS unit_nama,
                       ip.id AS indikator_id, ip.kode AS kode_iku,
                       ip.nama AS indikator_nama, ip.satuan, ip.instansi_terkait AS indikator_instansi_terkait,
                       MAX(CASE WHEN tip.tahun = 2025 THEN tip.target::text END) AS target_1,
                       MAX(CASE WHEN tip.tahun = 2026 THEN tip.target::text END) AS target_2,
                       MAX(CASE WHEN tip.tahun = 2027 THEN tip.target::text END) AS target_3,
                       MAX(CASE WHEN tip.tahun = 2028 THEN tip.target::text END) AS target_4,
                       MAX(CASE WHEN tip.tahun = 2029 THEN tip.target::text END) AS target_5
                FROM sireva.sasaran_program sp
                LEFT JOIN sireva.sasaran_strategis ss ON ss.id = sp.ss_id AND ss.deleted_at IS NULL
                LEFT JOIN sireva.unit_kerja uk_sp ON uk_sp.id = sp.unit_kerja_id
                LEFT JOIN sireva.indikator_program ip ON ip.sasaran_program_id = sp.id
                LEFT JOIN sireva.indikator_strategis isg ON isg.id = sp.ikss_id
                LEFT JOIN sireva.target_indikator_program tip ON tip.indikator_id = ip.id
                                WHERE sp.deleted_at IS NULL
                                    AND (CAST(? AS BIGINT) IS NULL OR sp.id = CAST(? AS BIGINT))
                                    AND (CAST(? AS INTEGER) IS NULL OR sp.ss_id = CAST(? AS INTEGER))
                                    AND (CAST(? AS BIGINT) IS NULL OR ip.id = CAST(? AS BIGINT))
                GROUP BY sp.id, sp.ss_id, sp.unit_kerja_id, sp.ikss_id, isg.nama, ss.kode_ss, ss.nama_ss,
                         sp.nomor_urut, sp.kode_sp, sp.nama_sp, sp.pengampu, sp.instansi_terkait,
                         uk_sp.nama, ip.id, ip.kode, ip.nama, ip.satuan, ip.instansi_terkait
                ORDER BY sp.nomor_urut, ip.id
                """, (org.springframework.jdbc.core.ResultSetExtractor<List<Map<String, Object>>>) result -> flattened(
                result), id, id, ssId, ssId, indicatorId, indicatorId);
    }

    private List<Map<String, Object>> flattened(ResultSet result) throws SQLException {
        List<Map<String, Object>> rows = new ArrayList<>();
        while (result.next()) {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", result.getLong("id"));
            row.put("ssId", nullableInt(result, "ss_id"));
            row.put("unitKerjaId", nullableInt(result, "unit_kerja_id"));
            row.put("unit_kerja_id", nullableInt(result, "unit_kerja_id"));
            row.put("ikssId", nullableInt(result, "ikss_id"));
            row.put("isNama", result.getString("is_nama"));
            row.put("ssKode", result.getString("ss_kode"));
            row.put("ssNama", result.getString("ss_nama"));
            row.put("nomorUrut", result.getInt("nomor_urut"));
            row.put("kode", result.getString("kode_sp"));
            row.put("sasaran_program_text", result.getString("nama_sp"));
            String indikatorInstansi = result.getString("indikator_instansi_terkait");
            String sasaranInstansi = result.getString("instansi_terkait");
            String instansi = indikatorInstansi != null && !indikatorInstansi.isBlank()
                    ? indikatorInstansi : sasaranInstansi;
            row.put("instansi_terkait", instansi);
            row.put("instansiTerkait", instansi);
            row.put("indikatorInstansiTerkait", indikatorInstansi);
            row.put("unit_kerja", result.getString("unit_nama"));
            row.put("unitKerjaNama", result.getString("unit_nama"));
            row.put("indikatorId", nullableLong(result, "indikator_id"));
            row.put("kode_iku", result.getString("kode_iku"));
            row.put("indikatorNama", result.getString("indikator_nama"));
            row.put("satuan", result.getString("satuan"));
            row.put("indikatorSatuan", result.getString("satuan"));
            row.put("target_1", result.getString("target_1"));
            row.put("target_2", result.getString("target_2"));
            row.put("target_3", result.getString("target_3"));
            row.put("target_4", result.getString("target_4"));
            row.put("target_5", result.getString("target_5"));
            rows.add(row);
        }
        return rows;
    }

    public List<Map<String, Object>> findForUnit(Long unitId) {
        return jdbcTemplate.query("""
                SELECT sp.id, sp.ss_id, sp.nomor_urut, sp.kode_sp, sp.nama_sp,
                       (SELECT string_agg(uk.nama, ', ')
                        FROM sireva.sasaran_program_unit_kerja spuk
                        JOIN sireva.unit_kerja uk ON uk.id = spuk.unit_kerja_id
                        WHERE spuk.sasaran_program_id = sp.id) AS unit_names,
                       ip.id AS indikator_id, ip.kode AS kode_iku, ip.nama AS indikator_nama, ip.satuan,
                       (SELECT tip.target::text FROM sireva.target_indikator_program tip
                        WHERE tip.indikator_id = ip.id AND tip.tahun = 2025 LIMIT 1) AS target_1,
                       (SELECT tip.target::text FROM sireva.target_indikator_program tip
                        WHERE tip.indikator_id = ip.id AND tip.tahun = 2026 LIMIT 1) AS target_2,
                       (SELECT tip.target::text FROM sireva.target_indikator_program tip
                        WHERE tip.indikator_id = ip.id AND tip.tahun = 2027 LIMIT 1) AS target_3,
                       (SELECT tip.target::text FROM sireva.target_indikator_program tip
                        WHERE tip.indikator_id = ip.id AND tip.tahun = 2028 LIMIT 1) AS target_4,
                       (SELECT tip.target::text FROM sireva.target_indikator_program tip
                        WHERE tip.indikator_id = ip.id AND tip.tahun = 2029 LIMIT 1) AS target_5
                FROM sireva.sasaran_program sp
                LEFT JOIN sireva.indikator_program ip ON ip.sasaran_program_id = sp.id
                WHERE sp.deleted_at IS NULL
                  AND (
                      sp.unit_kerja_id = ?
                      OR sp.unit_kerja_id = (SELECT parent_id FROM sireva.unit_kerja WHERE id = ?)
                      OR sp.unit_kerja_id IN (SELECT id FROM sireva.unit_kerja WHERE parent_id = ?)
                      OR EXISTS (
                          SELECT 1 FROM sireva.sasaran_program_unit_kerja spuk
                          WHERE spuk.sasaran_program_id = sp.id
                            AND (
                                spuk.unit_kerja_id = ?
                                OR spuk.unit_kerja_id = (SELECT parent_id FROM sireva.unit_kerja WHERE id = ?)
                                OR spuk.unit_kerja_id IN (SELECT id FROM sireva.unit_kerja WHERE parent_id = ?)
                            )
                      )
                      OR EXISTS (
                          SELECT 1 FROM sireva.sasaran_kegiatan sk
                          WHERE sk.sp_id = sp.id AND sk.deleted_at IS NULL
                            AND (
                                sk.unit_kerja_id = ?
                                OR sk.unit_kerja_id = (SELECT parent_id FROM sireva.unit_kerja WHERE id = ?)
                                OR sk.unit_kerja_id IN (SELECT id FROM sireva.unit_kerja WHERE parent_id = ?)
                            )
                      )
                  )
                ORDER BY sp.nomor_urut, ip.id
                """, (result, rowNumber) -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", result.getLong("id"));
            row.put("ssId", nullableInt(result, "ss_id"));
            row.put("nomorUrut", result.getInt("nomor_urut"));
            row.put("kode", result.getString("kode_sp"));
            row.put("sasaran_program_text", result.getString("nama_sp"));
            row.put("unit_kerja", result.getString("unit_names"));
            row.put("unitKerjaNama", result.getString("unit_names"));
            row.put("indikatorId", nullableLong(result, "indikator_id"));
            row.put("kode_iku", result.getString("kode_iku"));
            row.put("indikatorNama", result.getString("indikator_nama"));
            row.put("satuan", result.getString("satuan"));
            row.put("indikatorSatuan", result.getString("satuan"));
            for (int year = 1; year <= 5; year++) {
                row.put("target_" + year, result.getString("target_" + year));
            }
            return row;
        }, unitId, unitId, unitId, unitId, unitId, unitId, unitId, unitId, unitId);
    }

    public Optional<SasaranProgram> findActiveById(Long id) {
        return jdbcTemplate.query("""
                SELECT id, ss_id, nomor_urut, kode_sp, nama_sp, pengampu, instansi_terkait, ikss_id,
                       is_active, deleted_at, created_at, updated_at
                FROM sireva.sasaran_program WHERE id = ? AND deleted_at IS NULL
                """, ROW_MAPPER, id).stream().findFirst();
    }

    public String lockParentCode(Long ssId) {
        return jdbcTemplate.query("""
                SELECT kode_ss FROM sireva.sasaran_strategis
                WHERE id = ? AND deleted_at IS NULL FOR UPDATE
                """, result -> result.next() ? result.getString("kode_ss") : null, ssId);
    }

    public int maxOrderForParent(Long ssId) {
        Integer max = jdbcTemplate.queryForObject(
                "SELECT coalesce(max(nomor_urut), 0) FROM sireva.sasaran_program WHERE ss_id = ?",
                Integer.class, ssId);
        return max == null ? 0 : max;
    }

    public boolean kodeSpExistsForSs(long ssId, String kodeSp) {
        if (kodeSp == null || kodeSp.isBlank()) {
            return false;
        }
        Integer count = jdbcTemplate.queryForObject("""
                SELECT count(*) FROM sireva.sasaran_program
                WHERE ss_id = ? AND upper(trim(kode_sp)) = upper(trim(?))
                """, Integer.class, ssId, kodeSp);
        return count != null && count > 0;
    }

    /** Nomor SP (1, 2, …) pada ss_id — termasuk soft-delete (unique DB masih berlaku). */
    public java.util.Set<Integer> usedSpNumbersForSs(long ssId) {
        List<String> kodes = jdbcTemplate.query("""
                SELECT kode_sp FROM sireva.sasaran_program
                WHERE ss_id = ?
                """, (rs, rowNum) -> rs.getString("kode_sp"), ssId);
        java.util.Set<Integer> used = new java.util.LinkedHashSet<>();
        for (String kode : kodes) {
            String norm = RenstraSpKodeUtil.normalizeDisplayKode(kode, 0);
            java.util.regex.Matcher m = java.util.regex.Pattern.compile("^SP[.\\-](\\d+)$").matcher(norm);
            if (m.matches()) {
                used.add(Integer.parseInt(m.group(1)));
            }
        }
        return used;
    }

    /** SP-1 … SP-6 yang sudah dipakai unit (pengampu) — untuk kode master baru. */
    public java.util.Set<Integer> usedOfficialSpNumbersForPengampu(String pengampu) {
        if (pengampu == null || pengampu.isBlank()) {
            return java.util.Set.of();
        }
        List<String> kodes = jdbcTemplate.query("""
                SELECT kode_sp FROM sireva.sasaran_program
                WHERE deleted_at IS NULL
                  AND lower(trim(coalesce(pengampu, ''))) = lower(trim(?))
                """, (rs, rowNum) -> rs.getString("kode_sp"), pengampu);
        java.util.Set<Integer> used = new java.util.LinkedHashSet<>();
        for (String kode : kodes) {
            String norm = RenstraSpKodeUtil.normalizeDisplayKode(kode, 0);
            java.util.regex.Matcher m = java.util.regex.Pattern.compile("^SP[.\\-](\\d+)$").matcher(norm);
            if (m.matches()) {
                used.add(Integer.parseInt(m.group(1)));
            }
        }
        return used;
    }

    public Integer findUnitKerjaIdByName(String nama) {
        if (nama == null || nama.isBlank()) {
            return null;
        }
        List<Integer> ids = jdbcTemplate.query("""
                SELECT id FROM sireva.unit_kerja
                WHERE lower(trim(nama)) = lower(trim(?))
                LIMIT 1
                """, (rs, rowNum) -> rs.getInt("id"), nama);
        return ids.isEmpty() ? null : ids.get(0);
    }

    public SasaranProgram create(Long ssId, Integer ikssId, int order, String code, String name,
            String owner, String related, Integer unitKerjaId) {
        return jdbcTemplate.query("""
                INSERT INTO sireva.sasaran_program
                    (ss_id, ikss_id, nomor_urut, kode_sp, nama_sp, pengampu, instansi_terkait, unit_kerja_id)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                RETURNING id, ss_id, nomor_urut, kode_sp, nama_sp, pengampu, instansi_terkait,
                          ikss_id, is_active, deleted_at, created_at, updated_at
                """, ROW_MAPPER, ssId, ikssId, order, code, name, owner, related, unitKerjaId).get(0);
    }

    public Optional<SasaranProgram> update(Long id, JsonNode body) {
        StringJoiner assignments = new StringJoiner(", ");
        List<Object> parameters = new ArrayList<>();
        addUpdate(body, "nama_sp", "nama_sp", assignments, parameters);
        addUpdate(body, "pengampu", "pengampu", assignments, parameters);
        addInstansiTerkaitUpdate(body, assignments, parameters);
        addUpdate(body, "is_id", "ikss_id", assignments, parameters);
        if (!body.has("is_id") && body.has("ikss_id")) {
            addUpdate(body, "ikss_id", "ikss_id", assignments, parameters);
        } else if (!body.has("is_id") && body.has("ikssId")) {
            addUpdate(body, "ikssId", "ikss_id", assignments, parameters);
        }
        addUpdate(body, "is_active", "is_active", assignments, parameters);
        assignments.add("updated_at = CURRENT_TIMESTAMP");
        parameters.add(id);
        return jdbcTemplate.query("""
                UPDATE sireva.sasaran_program SET %s WHERE id = ? AND deleted_at IS NULL
                RETURNING id, ss_id, nomor_urut, kode_sp, nama_sp, pengampu, instansi_terkait,
                          ikss_id, is_active, deleted_at, created_at, updated_at
                """.formatted(assignments), ROW_MAPPER, parameters.toArray()).stream().findFirst();
    }

    public int countActiveChildren(Long id) {
        Integer count = jdbcTemplate.queryForObject("""
                SELECT count(*) FROM sireva.sasaran_kegiatan WHERE sp_id = ? AND deleted_at IS NULL
                """, Integer.class, id);
        return count == null ? 0 : count;
    }

    public boolean softDelete(Long id, boolean deactivate) {
        String sql = deactivate
                ? "UPDATE sireva.sasaran_program SET is_active = false, deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND deleted_at IS NULL"
                : "UPDATE sireva.sasaran_program SET deleted_at = CURRENT_TIMESTAMP WHERE id = ? AND deleted_at IS NULL";
        return jdbcTemplate.update(sql, id) > 0;
    }

    private Integer nullableInt(ResultSet result, String column) throws SQLException {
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
            if (value == null || value.isNull()) {
                parameters.add(null);
            } else if ("is_active".equals(field)) {
                parameters.add(value.asBoolean());
            } else if ("is_id".equals(field) || "ikss_id".equals(field) || "ikssId".equals(field)) {
                parameters.add(value.isNull() ? null : value.asInt());
            } else {
                parameters.add(value.asText());
            }
        }
    }
}