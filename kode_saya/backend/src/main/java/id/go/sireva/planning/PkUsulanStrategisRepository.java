package id.go.sireva.planning;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import id.go.sireva.common.JdbcRows;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class PkUsulanStrategisRepository {
    private static final String SELECT_BASE = """
            SELECT u.id,
                   u.indikator_strategis_id AS indikator_strategis_id,
                   u.ss_id AS ss_id,
                   u.unit_kerja_id AS unit_kerja_id,
                   u.tahun,
                   u.baseline_nilai,
                   u.baseline_link_referensi,
                   u.target_usulan,
                   u.target_disetujui,
                   u.link_referensi,
                   u.status,
                   u.catatan_verifikator,
                   u.nama_iku_usulan AS nama_iku_usulan,
                   u.satuan_usulan AS satuan_usulan,
                   u.updated_at::text AS updated_at,
                   ip.kode AS kode_ikss,
                   COALESCE(ip.nama, u.nama_iku_usulan) AS indikator_strategis,
                   sp.kode_ss AS kode_ss,
                   sp.nama_ss AS sasaran_strategis_text,
                   uk.nama AS unit_kerja,
                   uk.kode AS unit_kerja_kode,
                   (u.indikator_strategis_id IS NULL AND u.nama_iku_usulan IS NOT NULL) AS indikator_usulan_baru
            FROM sireva.pk_usulan_indikator_strategis u
            JOIN sireva.sasaran_strategis sp ON sp.id = u.ss_id
            JOIN sireva.unit_kerja uk ON uk.id = u.unit_kerja_id
            LEFT JOIN sireva.indikator_strategis ip ON ip.id = u.indikator_strategis_id
            """;

    private final JdbcTemplate jdbcTemplate;

    public PkUsulanStrategisRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public List<Map<String, Object>> find(Integer tahun, Long unitKerjaId, String status) {
        StringBuilder sql = new StringBuilder(SELECT_BASE).append(" WHERE 1=1");
        List<Object> args = new ArrayList<>();
        if (tahun != null) {
            sql.append(" AND u.tahun = ?");
            args.add(tahun);
        }
        if (unitKerjaId != null) {
            sql.append(" AND u.unit_kerja_id = ?");
            args.add(unitKerjaId);
        }
        if (status != null && !status.isBlank()) {
            sql.append(" AND u.status = ?");
            args.add(status.trim().toLowerCase());
        }
        sql.append(" ORDER BY uk.nama, sp.kode_ss, COALESCE(ip.kode, u.nama_iku_usulan)");
        return jdbcTemplate.query(sql.toString(), JdbcRows.CAMEL_MAP, args.toArray());
    }

    public Optional<Map<String, Object>> findById(long pkUsulanId) {
        List<Map<String, Object>> rows = jdbcTemplate.query(
                SELECT_BASE + " WHERE u.id = ?",
                JdbcRows.CAMEL_MAP,
                pkUsulanId);
        return rows.isEmpty() ? Optional.empty() : Optional.of(rows.get(0));
    }

    public Optional<Map<String, Object>> findOne(long indikatorStrategisId, long unitKerjaId, int tahun) {
        List<Map<String, Object>> rows = jdbcTemplate.query(
                SELECT_BASE + " WHERE u.indikator_strategis_id = ? AND u.unit_kerja_id = ? AND u.tahun = ?",
                JdbcRows.CAMEL_MAP,
                indikatorStrategisId,
                unitKerjaId,
                tahun);
        return rows.isEmpty() ? Optional.empty() : Optional.of(rows.get(0));
    }

    public Map<String, Object> upsert(
            long indikatorStrategisId,
            long ssId,
            long unitKerjaId,
            int tahun,
            java.math.BigDecimal baselineNilai,
            java.math.BigDecimal targetUsulan,
            java.math.BigDecimal targetDisetujui,
            String baselineLinkReferensi,
            String linkReferensi,
            String status) {
        var existing = findOne(indikatorStrategisId, unitKerjaId, tahun);
        if (existing.isPresent()) {
            long id = ((Number) existing.get().get("id")).longValue();
            jdbcTemplate.update(
                    """
                            UPDATE sireva.pk_usulan_indikator_strategis
                            SET baseline_nilai = ?,
                                target_usulan = ?,
                                target_disetujui = COALESCE(?, target_disetujui),
                                baseline_link_referensi = ?,
                                link_referensi = ?,
                                status = ?,
                                updated_at = CURRENT_TIMESTAMP
                            WHERE id = ?
                            """,
                    baselineNilai,
                    targetUsulan,
                    targetDisetujui,
                    baselineLinkReferensi == null ? "" : baselineLinkReferensi,
                    linkReferensi == null ? "" : linkReferensi,
                    status,
                    id);
            return findById(id).orElseThrow();
        }
        jdbcTemplate.update(
                """
                        INSERT INTO sireva.pk_usulan_indikator_strategis
                            (indikator_strategis_id, ss_id, unit_kerja_id, tahun,
                             baseline_nilai, target_usulan, target_disetujui, baseline_link_referensi, link_referensi, status, updated_at)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
                        """,
                indikatorStrategisId,
                ssId,
                unitKerjaId,
                tahun,
                baselineNilai,
                targetUsulan,
                targetDisetujui,
                baselineLinkReferensi == null ? "" : baselineLinkReferensi,
                linkReferensi == null ? "" : linkReferensi,
                status);
        return findOne(indikatorStrategisId, unitKerjaId, tahun).orElseThrow();
    }

    public Map<String, Object> upsertPendingIndikator(
            long ssId,
            long unitKerjaId,
            int tahun,
            String namaIkuUsulan,
            String satuanUsulan,
            java.math.BigDecimal baselineNilai,
            java.math.BigDecimal targetUsulan,
            String baselineLinkReferensi,
            String linkReferensi,
            String status) {
        String nama = namaIkuUsulan == null ? "" : namaIkuUsulan.trim();
        List<Map<String, Object>> existing = jdbcTemplate.query(
                """
                        SELECT id FROM sireva.pk_usulan_indikator_strategis
                        WHERE indikator_strategis_id IS NULL
                          AND ss_id = ? AND unit_kerja_id = ? AND tahun = ?
                          AND lower(btrim(nama_iku_usulan)) = lower(btrim(?))
                        LIMIT 1
                        """,
                JdbcRows.CAMEL_MAP,
                ssId,
                unitKerjaId,
                tahun,
                nama);
        if (!existing.isEmpty()) {
            long id = ((Number) existing.get(0).get("id")).longValue();
            jdbcTemplate.update(
                    """
                            UPDATE sireva.pk_usulan_indikator_strategis
                            SET nama_iku_usulan = ?,
                                satuan_usulan = ?,
                                baseline_nilai = ?,
                                target_usulan = ?,
                                baseline_link_referensi = COALESCE(?, baseline_link_referensi),
                                link_referensi = COALESCE(?, link_referensi),
                                status = ?,
                                updated_at = CURRENT_TIMESTAMP
                            WHERE id = ?
                            """,
                    nama,
                    satuanUsulan,
                    baselineNilai,
                    targetUsulan,
                    baselineLinkReferensi == null ? "" : baselineLinkReferensi,
                    linkReferensi == null ? "" : linkReferensi,
                    status,
                    id);
            return findById(id).orElseThrow();
        }
        jdbcTemplate.update(
                """
                        INSERT INTO sireva.pk_usulan_indikator_strategis
                            (indikator_strategis_id, ss_id, unit_kerja_id, tahun,
                             nama_iku_usulan, satuan_usulan,
                             baseline_nilai, target_usulan, baseline_link_referensi, link_referensi, status, updated_at)
                        VALUES (NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
                        """,
                ssId,
                unitKerjaId,
                tahun,
                nama,
                satuanUsulan,
                baselineNilai,
                targetUsulan,
                baselineLinkReferensi == null ? "" : baselineLinkReferensi,
                linkReferensi == null ? "" : linkReferensi,
                status);
        List<Map<String, Object>> rows = jdbcTemplate.query(
                """
                        SELECT id FROM sireva.pk_usulan_indikator_strategis
                        WHERE indikator_strategis_id IS NULL
                          AND ss_id = ? AND unit_kerja_id = ? AND tahun = ?
                          AND lower(btrim(nama_iku_usulan)) = lower(btrim(?))
                        ORDER BY id DESC LIMIT 1
                        """,
                JdbcRows.CAMEL_MAP,
                ssId,
                unitKerjaId,
                tahun,
                nama);
        long newId = ((Number) rows.get(0).get("id")).longValue();
        return findById(newId).orElseThrow();
    }

    public void linkIndikatorStrategis(long pkUsulanId, long indikatorStrategisId) {
        jdbcTemplate.update(
                """
                        UPDATE sireva.pk_usulan_indikator_strategis
                        SET indikator_strategis_id = ?,
                            nama_iku_usulan = NULL,
                            satuan_usulan = NULL,
                            updated_at = CURRENT_TIMESTAMP
                        WHERE id = ?
                        """,
                indikatorStrategisId,
                pkUsulanId);
    }

    public Optional<Map<String, Object>> patchStatusByKeys(
            Long indikatorStrategisId,
            Long pkUsulanId,
            long unitKerjaId,
            int tahun,
            String status,
            java.math.BigDecimal targetDisetujui,
            String catatan) {
        String sql;
        Object[] args;
        if (pkUsulanId != null) {
            sql = """
                    UPDATE sireva.pk_usulan_indikator_strategis
                    SET status = ?,
                        target_disetujui = COALESCE(?, target_disetujui),
                        catatan_verifikator = COALESCE(?, catatan_verifikator),
                        updated_at = CURRENT_TIMESTAMP
                    WHERE id = ? AND unit_kerja_id = ? AND tahun = ?
                    RETURNING id, indikator_strategis_id, ss_id, unit_kerja_id, tahun,
                              baseline_nilai, target_usulan, target_disetujui, link_referensi, status, updated_at::text AS updated_at
                    """;
            args = new Object[] { status, targetDisetujui, catatan, pkUsulanId, unitKerjaId, tahun };
        } else {
            sql = """
                    UPDATE sireva.pk_usulan_indikator_strategis
                    SET status = ?,
                        target_disetujui = COALESCE(?, target_disetujui),
                        catatan_verifikator = COALESCE(?, catatan_verifikator),
                        updated_at = CURRENT_TIMESTAMP
                    WHERE indikator_strategis_id = ? AND unit_kerja_id = ? AND tahun = ?
                    RETURNING id, indikator_strategis_id, ss_id, unit_kerja_id, tahun,
                              baseline_nilai, target_usulan, target_disetujui, link_referensi, status, updated_at::text AS updated_at
                    """;
            args = new Object[] { status, targetDisetujui, catatan, indikatorStrategisId, unitKerjaId, tahun };
        }
        List<Map<String, Object>> rows = jdbcTemplate.query(sql, JdbcRows.CAMEL_MAP, args);
        return rows.isEmpty() ? Optional.empty() : Optional.of(rows.get(0));
    }

    public boolean indikatorBelongsToSs(long indikatorStrategisId, long ssId) {
        Integer n = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM sireva.indikator_strategis WHERE id = ? AND sasaran_strategis_id = ?",
                Integer.class,
                indikatorStrategisId,
                ssId);
        return n != null && n > 0;
    }

    public Optional<Long> resolveSsIdForIndikator(long indikatorStrategisId) {
        List<Long> ids = jdbcTemplate.query(
                "SELECT sasaran_strategis_id FROM sireva.indikator_strategis WHERE id = ?",
                (rs, rowNum) -> rs.getLong(1),
                indikatorStrategisId);
        return ids.isEmpty() ? Optional.empty() : Optional.of(ids.get(0));
    }

    public boolean deleteOne(long indikatorStrategisId, long unitKerjaId, int tahun) {
        int n = jdbcTemplate.update(
                """
                        DELETE FROM sireva.pk_usulan_indikator_strategis
                        WHERE indikator_strategis_id = ? AND unit_kerja_id = ? AND tahun = ?
                        """,
                indikatorStrategisId,
                unitKerjaId,
                tahun);
        return n > 0;
    }

    public boolean deleteById(long pkUsulanId, long unitKerjaId, int tahun) {
        int n = jdbcTemplate.update(
                """
                        DELETE FROM sireva.pk_usulan_indikator_strategis
                        WHERE id = ? AND unit_kerja_id = ? AND tahun = ?
                          AND indikator_strategis_id IS NULL
                        """,
                pkUsulanId,
                unitKerjaId,
                tahun);
        return n > 0;
    }
}