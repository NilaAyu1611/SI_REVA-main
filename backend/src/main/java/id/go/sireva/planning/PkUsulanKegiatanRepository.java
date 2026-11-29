package id.go.sireva.planning;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import id.go.sireva.common.JdbcRows;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class PkUsulanKegiatanRepository {
    private static final String SELECT_BASE = """
            SELECT u.id,
                   u.indikator_kinerja_id AS indikator_kinerja_id,
                   u.sk_id AS sk_id,
                   u.unit_kerja_id AS unit_kerja_id,
                   u.tahun,
                   u.baseline_nilai,
                   u.baseline_tahun,
                   u.baseline_sumber,
                   u.baseline_referensi_url,
                   u.baseline_diisi_oleh,
                   u.baseline_diisi_pada::text AS baseline_diisi_pada,
                   u.baseline_link_referensi,
                   u.target_usulan,
                   u.target_disetujui,
                   u.link_referensi,
                   u.status,
                   u.catatan_verifikator,
                   u.nama_iku_usulan AS nama_iku_usulan,
                   u.satuan_usulan AS satuan_usulan,
                   u.updated_at::text AS updated_at,
                   ik.kode_iku AS kode_iku,
                   COALESCE(ik.nama_iku, u.nama_iku_usulan) AS indikator_kinerja,
                   sk.kode_sk AS kode_sk,
                   sk.nama_sk AS sasaran_kegiatan_text,
                   uk.nama AS unit_kerja,
                   uk.kode AS unit_kerja_kode,
                   (u.indikator_kinerja_id IS NULL AND u.nama_iku_usulan IS NOT NULL) AS indikator_usulan_baru
            FROM sireva.pk_usulan_indikator_kegiatan u
            JOIN sireva.sasaran_kegiatan sk ON sk.id = u.sk_id
            JOIN sireva.unit_kerja uk ON uk.id = u.unit_kerja_id
            LEFT JOIN sireva.indikator_kinerja ik ON ik.id = u.indikator_kinerja_id
            """;

    private final JdbcTemplate jdbcTemplate;

    public PkUsulanKegiatanRepository(JdbcTemplate jdbcTemplate) {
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
        sql.append(" ORDER BY uk.nama, sk.kode_sk, COALESCE(ik.kode_iku, u.nama_iku_usulan)");
        return jdbcTemplate.query(sql.toString(), JdbcRows.CAMEL_MAP, args.toArray());
    }

    public Optional<Map<String, Object>> findById(long pkUsulanId) {
        List<Map<String, Object>> rows = jdbcTemplate.query(
                SELECT_BASE + " WHERE u.id = ?",
                JdbcRows.CAMEL_MAP,
                pkUsulanId);
        return rows.isEmpty() ? Optional.empty() : Optional.of(rows.get(0));
    }

    public Optional<Map<String, Object>> findOne(long indikatorKinerjaId, long unitKerjaId, int tahun) {
        List<Map<String, Object>> rows = jdbcTemplate.query(
                SELECT_BASE
                        + " WHERE u.indikator_kinerja_id = ? AND u.unit_kerja_id = ? AND u.tahun = ?",
                JdbcRows.CAMEL_MAP,
                indikatorKinerjaId,
                unitKerjaId,
                tahun);
        return rows.isEmpty() ? Optional.empty() : Optional.of(rows.get(0));
    }

    public Map<String, Object> upsert(
            long indikatorKinerjaId,
            long skId,
            long unitKerjaId,
            int tahun,
            PlanningBaselineMeta baseline,
            java.math.BigDecimal targetUsulan,
            java.math.BigDecimal targetDisetujui,
            String linkReferensi,
            String status) {
        var existing = findOne(indikatorKinerjaId, unitKerjaId, tahun);
        if (existing.isPresent()) {
            long id = ((Number) existing.get().get("id")).longValue();
            jdbcTemplate.update(
                    """
                            UPDATE sireva.pk_usulan_indikator_kegiatan
                            SET baseline_nilai = ?,
                                baseline_tahun = ?,
                                baseline_sumber = ?,
                                baseline_referensi_url = ?,
                                baseline_diisi_oleh = ?,
                                baseline_diisi_pada = CASE WHEN ?::bigint IS NOT NULL THEN NOW() ELSE baseline_diisi_pada END,
                                target_usulan = ?,
                                target_disetujui = COALESCE(?, target_disetujui),
                                baseline_link_referensi = ?,
                                link_referensi = ?,
                                status = ?,
                                updated_at = CURRENT_TIMESTAMP
                            WHERE id = ?
                            """,
                    baseline.nilai(),
                    baseline.tahun(),
                    baseline.sumber(),
                    baseline.referensiUrl(),
                    baseline.diisiOleh(),
                    baseline.diisiOleh(),
                    targetUsulan,
                    targetDisetujui,
                    baseline.legacyLinkReferensi(),
                    linkReferensi == null ? "" : linkReferensi,
                    status,
                    id);
            return findById(id).orElseThrow();
        }
        jdbcTemplate.update(
                """
                        INSERT INTO sireva.pk_usulan_indikator_kegiatan
                            (indikator_kinerja_id, sk_id, unit_kerja_id, tahun,
                             baseline_nilai, baseline_tahun, baseline_sumber, baseline_referensi_url,
                             baseline_diisi_oleh, baseline_diisi_pada,
                             target_usulan, target_disetujui, baseline_link_referensi, link_referensi, status, updated_at)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, CASE WHEN ?::bigint IS NOT NULL THEN NOW() ELSE NULL END,
                                ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
                        """,
                indikatorKinerjaId,
                skId,
                unitKerjaId,
                tahun,
                baseline.nilai(),
                baseline.tahun(),
                baseline.sumber(),
                baseline.referensiUrl(),
                baseline.diisiOleh(),
                baseline.diisiOleh(),
                targetUsulan,
                targetDisetujui,
                baseline.legacyLinkReferensi(),
                linkReferensi == null ? "" : linkReferensi,
                status);
        return findOne(indikatorKinerjaId, unitKerjaId, tahun).orElseThrow();
    }

    public Map<String, Object> upsertPendingIndikator(
            long skId,
            long unitKerjaId,
            int tahun,
            String namaIkuUsulan,
            String satuanUsulan,
            PlanningBaselineMeta baseline,
            java.math.BigDecimal targetUsulan,
            String linkReferensi,
            String status) {
        String nama = namaIkuUsulan == null ? "" : namaIkuUsulan.trim();
        List<Map<String, Object>> existing = jdbcTemplate.query(
                """
                        SELECT id FROM sireva.pk_usulan_indikator_kegiatan
                        WHERE indikator_kinerja_id IS NULL
                          AND sk_id = ? AND unit_kerja_id = ? AND tahun = ?
                          AND lower(btrim(nama_iku_usulan)) = lower(btrim(?))
                        LIMIT 1
                        """,
                JdbcRows.CAMEL_MAP,
                skId,
                unitKerjaId,
                tahun,
                nama);
        if (!existing.isEmpty()) {
            long id = ((Number) existing.get(0).get("id")).longValue();
            jdbcTemplate.update(
                    """
                            UPDATE sireva.pk_usulan_indikator_kegiatan
                            SET nama_iku_usulan = ?,
                                satuan_usulan = ?,
                                baseline_nilai = ?,
                                baseline_tahun = ?,
                                baseline_sumber = ?,
                                baseline_referensi_url = ?,
                                baseline_diisi_oleh = ?,
                                baseline_diisi_pada = CASE WHEN ?::bigint IS NOT NULL THEN NOW() ELSE baseline_diisi_pada END,
                                target_usulan = ?,
                                baseline_link_referensi = ?,
                                link_referensi = COALESCE(?, link_referensi),
                                status = ?,
                                updated_at = CURRENT_TIMESTAMP
                            WHERE id = ?
                            """,
                    nama,
                    satuanUsulan,
                    baseline.nilai(),
                    baseline.tahun(),
                    baseline.sumber(),
                    baseline.referensiUrl(),
                    baseline.diisiOleh(),
                    baseline.diisiOleh(),
                    targetUsulan,
                    baseline.legacyLinkReferensi(),
                    linkReferensi == null ? "" : linkReferensi,
                    status,
                    id);
            return findById(id).orElseThrow();
        }
        jdbcTemplate.update(
                """
                        INSERT INTO sireva.pk_usulan_indikator_kegiatan
                            (indikator_kinerja_id, sk_id, unit_kerja_id, tahun,
                             nama_iku_usulan, satuan_usulan,
                             baseline_nilai, baseline_tahun, baseline_sumber, baseline_referensi_url,
                             baseline_diisi_oleh, baseline_diisi_pada,
                             target_usulan, baseline_link_referensi, link_referensi, status, updated_at)
                        VALUES (NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
                                CASE WHEN ?::bigint IS NOT NULL THEN NOW() ELSE NULL END,
                                ?, ?, ?, ?, CURRENT_TIMESTAMP)
                        """,
                skId,
                unitKerjaId,
                tahun,
                nama,
                satuanUsulan,
                baseline.nilai(),
                baseline.tahun(),
                baseline.sumber(),
                baseline.referensiUrl(),
                baseline.diisiOleh(),
                baseline.diisiOleh(),
                targetUsulan,
                baseline.legacyLinkReferensi(),
                linkReferensi == null ? "" : linkReferensi,
                status);
        List<Map<String, Object>> rows = jdbcTemplate.query(
                """
                        SELECT id FROM sireva.pk_usulan_indikator_kegiatan
                        WHERE indikator_kinerja_id IS NULL
                          AND sk_id = ? AND unit_kerja_id = ? AND tahun = ?
                          AND lower(btrim(nama_iku_usulan)) = lower(btrim(?))
                        ORDER BY id DESC LIMIT 1
                        """,
                JdbcRows.CAMEL_MAP,
                skId,
                unitKerjaId,
                tahun,
                nama);
        long newId = ((Number) rows.get(0).get("id")).longValue();
        return findById(newId).orElseThrow();
    }

    /**
     * Lepas tautan master usulan yang terlanjur dibuat sebelum verifikator setuju,
     * agar baris PK kembali menjadi usulan pending (nama + satuan di kolom usulan).
     */
    public void revertLinkedUsulanToPending(long pkUsulanId, String namaIkuUsulan, String satuanUsulan) {
        jdbcTemplate.update(
                """
                        UPDATE sireva.pk_usulan_indikator_kegiatan
                        SET indikator_kinerja_id = NULL,
                            nama_iku_usulan = COALESCE(NULLIF(btrim(?), ''), nama_iku_usulan),
                            satuan_usulan = COALESCE(NULLIF(btrim(?), ''), satuan_usulan),
                            updated_at = CURRENT_TIMESTAMP
                        WHERE id = ?
                        """,
                namaIkuUsulan == null ? "" : namaIkuUsulan,
                satuanUsulan == null ? "" : satuanUsulan,
                pkUsulanId);
    }

    public void linkIndikatorKinerja(long pkUsulanId, long indikatorKinerjaId) {
        jdbcTemplate.update(
                """
                        UPDATE sireva.pk_usulan_indikator_kegiatan
                        SET indikator_kinerja_id = ?,
                            nama_iku_usulan = NULL,
                            satuan_usulan = NULL,
                            updated_at = CURRENT_TIMESTAMP
                        WHERE id = ?
                        """,
                indikatorKinerjaId,
                pkUsulanId);
    }

    public Optional<Map<String, Object>> patchStatusByKeys(
            Long indikatorKinerjaId,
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
                    UPDATE sireva.pk_usulan_indikator_kegiatan
                    SET status = ?,
                        target_disetujui = COALESCE(?, target_disetujui),
                        catatan_verifikator = COALESCE(?, catatan_verifikator),
                        updated_at = CURRENT_TIMESTAMP
                    WHERE id = ? AND unit_kerja_id = ? AND tahun = ?
                    RETURNING id, indikator_kinerja_id, sk_id, unit_kerja_id, tahun,
                              baseline_nilai, target_usulan, target_disetujui, link_referensi, status, updated_at::text AS updated_at
                    """;
            args = new Object[] { status, targetDisetujui, catatan, pkUsulanId, unitKerjaId, tahun };
        } else {
            sql = """
                    UPDATE sireva.pk_usulan_indikator_kegiatan
                    SET status = ?,
                        target_disetujui = COALESCE(?, target_disetujui),
                        catatan_verifikator = COALESCE(?, catatan_verifikator),
                        updated_at = CURRENT_TIMESTAMP
                    WHERE indikator_kinerja_id = ? AND unit_kerja_id = ? AND tahun = ?
                    RETURNING id, indikator_kinerja_id, sk_id, unit_kerja_id, tahun,
                              baseline_nilai, target_usulan, target_disetujui, link_referensi, status, updated_at::text AS updated_at
                    """;
            args = new Object[] { status, targetDisetujui, catatan, indikatorKinerjaId, unitKerjaId, tahun };
        }
        List<Map<String, Object>> rows = jdbcTemplate.query(sql, JdbcRows.CAMEL_MAP, args);
        return rows.isEmpty() ? Optional.empty() : Optional.of(rows.get(0));
    }

    public boolean indikatorBelongsToSk(long indikatorKinerjaId, long skId) {
        Integer n = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM sireva.indikator_kinerja WHERE id = ? AND sk_id = ?",
                Integer.class,
                indikatorKinerjaId,
                skId);
        return n != null && n > 0;
    }

    public Optional<Long> resolveSkIdForIndikator(long indikatorKinerjaId) {
        List<Long> ids = jdbcTemplate.query(
                "SELECT sk_id FROM sireva.indikator_kinerja WHERE id = ?",
                (rs, rowNum) -> rs.getLong(1),
                indikatorKinerjaId);
        return ids.isEmpty() ? Optional.empty() : Optional.of(ids.get(0));
    }

    public boolean deleteOne(long indikatorKinerjaId, long unitKerjaId, int tahun) {
        int n = jdbcTemplate.update(
                """
                        DELETE FROM sireva.pk_usulan_indikator_kegiatan
                        WHERE indikator_kinerja_id = ? AND unit_kerja_id = ? AND tahun = ?
                        """,
                indikatorKinerjaId,
                unitKerjaId,
                tahun);
        return n > 0;
    }

    public boolean deleteById(long pkUsulanId, long unitKerjaId, int tahun) {
        int n = jdbcTemplate.update(
                """
                        DELETE FROM sireva.pk_usulan_indikator_kegiatan
                        WHERE id = ? AND unit_kerja_id = ? AND tahun = ?
                        """,
                pkUsulanId,
                unitKerjaId,
                tahun);
        return n > 0;
    }
}
