package id.go.sireva.indikatorKinerja;

import java.sql.Timestamp;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.StringJoiner;

import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import id.go.sireva.common.TargetNilaiParser;

@Repository
public class IndikatorKinerjaRepository {
    private static final String COLUMNS = "id, sk_id, nomor_urut, kode_iku, nama_iku, satuan, target, realisasi, sumber, "
            + "is_active, deleted_at, created_at, updated_at";
    private static final String RESPONSE_COLUMNS = COLUMNS
            + ", NULL::text AS target_1, NULL::text AS target_2, NULL::text AS target_3, "
            + "NULL::text AS target_4, NULL::text AS target_5";
    private static final RowMapper<IndikatorKinerja> ROW_MAPPER = (result, rowNumber) -> {
        int skId = result.getInt("sk_id");
        int nomorUrut = result.getInt("nomor_urut");
        boolean isActive = result.getBoolean("is_active");
        Boolean nullableIsActive = result.wasNull() ? null : isActive;
        Timestamp deletedAt = result.getTimestamp("deleted_at");
        Timestamp createdAt = result.getTimestamp("created_at");
        Timestamp updatedAt = result.getTimestamp("updated_at");
        String sumber = result.getString("sumber");
        if (sumber == null || sumber.isBlank()) {
            sumber = "renstra";
        }
        return new IndikatorKinerja(
                result.getLong("id"), skId, nomorUrut, result.getString("kode_iku"), result.getString("nama_iku"),
                result.getString("satuan"), result.getString("target"), result.getString("realisasi"), sumber,
                nullableIsActive,
                deletedAt == null ? null : deletedAt.toLocalDateTime(),
                createdAt == null ? null : createdAt.toLocalDateTime(),
                updatedAt == null ? null : updatedAt.toLocalDateTime(),
                result.getString("target_1"), result.getString("target_2"), result.getString("target_3"),
                result.getString("target_4"), result.getString("target_5"));
    };

    private final JdbcTemplate jdbcTemplate;

    public IndikatorKinerjaRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public List<IndikatorKinerja> findAll(Integer skId) {
        return jdbcTemplate.query("""
                SELECT iku.id, iku.sk_id, iku.nomor_urut, iku.kode_iku, iku.nama_iku, iku.satuan, iku.target,
                       iku.realisasi, COALESCE(iku.sumber, 'renstra') AS sumber,
                       iku.is_active, iku.deleted_at, iku.created_at, iku.updated_at,
                       MAX(CASE WHEN tik.tahun = 2025 THEN tik.target_nilai::text END) AS target_1,
                       MAX(CASE WHEN tik.tahun = 2026 THEN tik.target_nilai::text END) AS target_2,
                       MAX(CASE WHEN tik.tahun = 2027 THEN tik.target_nilai::text END) AS target_3,
                       MAX(CASE WHEN tik.tahun = 2028 THEN tik.target_nilai::text END) AS target_4,
                       MAX(CASE WHEN tik.tahun = 2029 THEN tik.target_nilai::text END) AS target_5
                FROM sireva.indikator_kinerja iku
                LEFT JOIN sireva.target_indikator_kegiatan tik ON tik.id_iku = iku.id
                                WHERE iku.deleted_at IS NULL
                                    AND (CAST(? AS INTEGER) IS NULL OR iku.sk_id = CAST(? AS INTEGER))
                GROUP BY iku.id, iku.sk_id, iku.nomor_urut, iku.kode_iku, iku.nama_iku, iku.satuan,
                         iku.target, iku.realisasi, iku.sumber, iku.is_active, iku.deleted_at, iku.created_at, iku.updated_at
                ORDER BY iku.nomor_urut
                """, ROW_MAPPER, skId, skId);
    }

    public Optional<IndikatorKinerja> findActiveById(Long id) {
        return jdbcTemplate.query("""
                SELECT %s FROM sireva.indikator_kinerja
                WHERE id = ? AND deleted_at IS NULL
                """.formatted(RESPONSE_COLUMNS), ROW_MAPPER, id).stream().findFirst();
    }

    public String lockParentCode(Integer skId) {
        List<String> codes = jdbcTemplate.query("""
                SELECT kode_sk FROM sireva.sasaran_kegiatan
                WHERE id = ? AND deleted_at IS NULL FOR UPDATE
                """, (result, rowNumber) -> result.getString("kode_sk"), skId);
        return codes.stream().findFirst().orElse(null);
    }

    /** Max nomor_urut termasuk baris soft-delete (unique sk_id+nomor_urut masih menghitung baris terhapus). */
    public int findMaxOrder(Integer skId) {
        Integer max = jdbcTemplate.queryForObject(
                """
                SELECT coalesce(max(nomor_urut), 0) FROM sireva.indikator_kinerja
                WHERE sk_id = ?
                """,
                Integer.class, skId);
        return max == null ? 0 : max;
    }

    /** Urut indikator tertinggi (SK.nn.mm + legacy IKSK) agar tidak bentrok unique kode_iku. */
    public int findMaxIkskSequence(Integer skId) {
        String parentCode = jdbcTemplate.queryForObject(
                "SELECT kode_sk FROM sireva.sasaran_kegiatan WHERE id = ?",
                String.class, skId);
        int skSeq = id.go.sireva.common.RenstraKodeStandar.parseSasaranSequence("SK", parentCode).orElse(1);
        List<String> codes = jdbcTemplate.query(
                """
                SELECT kode_iku FROM sireva.indikator_kinerja
                WHERE sk_id = ?
                """,
                (result, rowNumber) -> result.getString("kode_iku"), skId);
        int max = 0;
        for (String raw : codes) {
            if (raw == null || raw.isBlank()) {
                continue;
            }
            String k = raw.trim();
            var suffix = id.go.sireva.common.RenstraKodeStandar.parseIndikatorSuffix("SK", k, skSeq);
            if (suffix.isPresent()) {
                max = Math.max(max, suffix.getAsInt());
                continue;
            }
            var legacyIksk = java.util.regex.Pattern.compile("^IKSK-(\\d+)$", java.util.regex.Pattern.CASE_INSENSITIVE)
                    .matcher(k);
            if (legacyIksk.find()) {
                max = Math.max(max, Integer.parseInt(legacyIksk.group(1)));
                continue;
            }
            var legacy = java.util.regex.Pattern.compile("^IKK[-.]?(\\d+)", java.util.regex.Pattern.CASE_INSENSITIVE)
                    .matcher(k);
            if (legacy.find()) {
                max = Math.max(max, Integer.parseInt(legacy.group(1)));
            }
        }
        return max;
    }

    public IndikatorKinerja create(Integer skId, Integer nomorUrut, String kodeIku, String namaIku,
            String satuan, String target, String realisasi, String sumber) {
        String src = sumber == null || sumber.isBlank() ? "renstra" : sumber;
        return jdbcTemplate.query("""
                INSERT INTO sireva.indikator_kinerja
                    (sk_id, nomor_urut, kode_iku, nama_iku, satuan, target, realisasi, sumber)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                RETURNING %s
                """.formatted(RESPONSE_COLUMNS), ROW_MAPPER,
                skId, nomorUrut, kodeIku, namaIku, satuan, target, realisasi, src).get(0);
    }

    public Optional<IndikatorKinerja> update(Long id, JsonNode body) {
        StringJoiner assignments = new StringJoiner(", ");
        List<Object> parameters = new ArrayList<>();
        addUpdate(body, "nama_iku", "nama_iku", assignments, parameters);
        addUpdate(body, "satuan", "satuan", assignments, parameters);
        addUpdate(body, "target", "target", assignments, parameters);
        addUpdate(body, "realisasi", "realisasi", assignments, parameters);
        if (body.has("is_active")) {
            assignments.add("is_active = ?");
            parameters.add(body.get("is_active").isNull() ? null : body.get("is_active").asBoolean());
        }
        assignments.add("updated_at = CURRENT_TIMESTAMP");
        parameters.add(id);
        return jdbcTemplate.query("""
                UPDATE sireva.indikator_kinerja SET %s WHERE id = ? AND deleted_at IS NULL
                RETURNING %s
                """.formatted(assignments, RESPONSE_COLUMNS), ROW_MAPPER, parameters.toArray()).stream().findFirst();
    }

    public void upsertTarget(Long id, Integer year, String value) {
        var numeric = TargetNilaiParser.fromString(value);
        List<Long> targetIds = jdbcTemplate.query("""
                SELECT id FROM sireva.target_indikator_kegiatan WHERE id_iku = ? AND tahun = ? LIMIT 1
                """, (result, rowNumber) -> result.getLong("id"), id, year);
        if (targetIds.isEmpty()) {
            jdbcTemplate.update("""
                    INSERT INTO sireva.target_indikator_kegiatan (id_iku, tahun, target_nilai, created_at)
                    VALUES (?, ?, ?, CURRENT_TIMESTAMP)
                    """, id, year, numeric);
        } else {
            jdbcTemplate.update("UPDATE sireva.target_indikator_kegiatan SET target_nilai = ? WHERE id = ?",
                    numeric, targetIds.get(0));
        }
    }

    public boolean softDelete(Long id) {
        return jdbcTemplate.update("""
                UPDATE sireva.indikator_kinerja
                SET is_active = false, deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
                WHERE id = ? AND deleted_at IS NULL
                """, id) > 0;
    }

    /** Ada target tahunan di master Renstra → tidak boleh dihapus permanen dari unit. */
    public boolean hasKegiatanRenstraTargets(long indikatorId) {
        Integer count = jdbcTemplate.queryForObject("""
                SELECT COUNT(*)::int
                FROM sireva.target_indikator_kegiatan
                WHERE id_iku = ? AND target_nilai IS NOT NULL
                """, Integer.class, indikatorId);
        if (count != null && count > 0) {
            return true;
        }
        String legacy = jdbcTemplate.queryForObject("""
                SELECT NULLIF(TRIM(COALESCE(target, '')), '')
                FROM sireva.indikator_kinerja
                WHERE id = ?
                LIMIT 1
                """, String.class, indikatorId);
        return legacy != null && !legacy.isBlank();
    }

    /**
     * Usulan unit terakhir di urutan SK (nomor_urut = max) yang sudah dihapus — boleh dipakai ulang.
     */
    public Optional<Long> findRecyclableUsulanUnitId(int skId) {
        List<Long> ids = jdbcTemplate.queryForList("""
                SELECT iku.id
                FROM sireva.indikator_kinerja iku
                WHERE iku.sk_id = ?
                  AND iku.deleted_at IS NOT NULL
                  AND COALESCE(iku.sumber, 'renstra') = 'usulan_unit'
                  AND iku.nomor_urut = (
                    SELECT MAX(iku2.nomor_urut) FROM sireva.indikator_kinerja iku2 WHERE iku2.sk_id = ?
                  )
                ORDER BY iku.id DESC
                LIMIT 1
                """, Long.class, skId, skId);
        return ids.stream().findFirst();
    }

    public Optional<IndikatorKinerja> reactivateUsulanUnit(long id, String namaIku, String satuan) {
        return jdbcTemplate.query("""
                UPDATE sireva.indikator_kinerja
                SET deleted_at = NULL,
                    is_active = true,
                    nama_iku = ?,
                    satuan = ?,
                    updated_at = CURRENT_TIMESTAMP
                WHERE id = ?
                  AND deleted_at IS NOT NULL
                  AND COALESCE(sumber, 'renstra') = 'usulan_unit'
                RETURNING %s
                """.formatted(RESPONSE_COLUMNS), ROW_MAPPER, namaIku, satuan, id).stream().findFirst();
    }

    private void addUpdate(JsonNode body, String jsonName, String column, StringJoiner assignments,
            List<Object> parameters) {
        if (body.has(jsonName)) {
            assignments.add(column + " = ?");
            JsonNode value = body.get(jsonName);
            parameters.add(value == null || value.isNull() ? null : value.asText());
        }
    }
}