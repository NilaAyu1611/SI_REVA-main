package id.go.sireva.planning;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import id.go.sireva.common.JdbcRows;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class PkUsulanProgramRepository {
    private static final String SELECT_BASE = """
            SELECT u.id,
                   u.indikator_program_id AS indikator_program_id,
                   u.sp_id AS sp_id,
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
                   ip.kode AS kode_iku,
                   COALESCE(ip.nama, u.nama_iku_usulan) AS indikator_program,
                   sp.kode_sp AS kode_sp,
                   sp.nama_sp AS sasaran_program_text,
                   uk.nama AS unit_kerja,
                   uk.kode AS unit_kerja_kode,
                   (u.indikator_program_id IS NULL AND u.nama_iku_usulan IS NOT NULL) AS indikator_usulan_baru
            FROM sireva.pk_usulan_indikator_program u
            JOIN sireva.sasaran_program sp ON sp.id = u.sp_id
            JOIN sireva.unit_kerja uk ON uk.id = u.unit_kerja_id
            LEFT JOIN sireva.indikator_program ip ON ip.id = u.indikator_program_id
            """;

    private final JdbcTemplate jdbcTemplate;

    public PkUsulanProgramRepository(JdbcTemplate jdbcTemplate) {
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
        sql.append(" ORDER BY uk.nama, sp.kode_sp, COALESCE(ip.kode, u.nama_iku_usulan)");
        return jdbcTemplate.query(sql.toString(), JdbcRows.CAMEL_MAP, args.toArray());
    }

    public Optional<Map<String, Object>> findById(long pkUsulanId) {
        List<Map<String, Object>> rows = jdbcTemplate.query(
                SELECT_BASE + " WHERE u.id = ?",
                JdbcRows.CAMEL_MAP,
                pkUsulanId);
        return rows.isEmpty() ? Optional.empty() : Optional.of(rows.get(0));
    }

    public Optional<Map<String, Object>> findOne(long indikatorProgramId, long unitKerjaId, int tahun) {
        List<Map<String, Object>> rows = jdbcTemplate.query(
                SELECT_BASE + " WHERE u.indikator_program_id = ? AND u.unit_kerja_id = ? AND u.tahun = ?",
                JdbcRows.CAMEL_MAP,
                indikatorProgramId,
                unitKerjaId,
                tahun);
        return rows.isEmpty() ? Optional.empty() : Optional.of(rows.get(0));
    }

    public Map<String, Object> upsert(
            long indikatorProgramId,
            long spId,
            long unitKerjaId,
            int tahun,
            java.math.BigDecimal baselineNilai,
            java.math.BigDecimal targetUsulan,
            java.math.BigDecimal targetDisetujui,
            String baselineLinkReferensi,
            String linkReferensi,
            String status) {
        var existing = findOne(indikatorProgramId, unitKerjaId, tahun);
        if (existing.isPresent()) {
            long id = ((Number) existing.get().get("id")).longValue();
            jdbcTemplate.update(
                    """
                            UPDATE sireva.pk_usulan_indikator_program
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
                        INSERT INTO sireva.pk_usulan_indikator_program
                            (indikator_program_id, sp_id, unit_kerja_id, tahun,
                             baseline_nilai, target_usulan, target_disetujui, baseline_link_referensi, link_referensi, status, updated_at)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
                        """,
                indikatorProgramId,
                spId,
                unitKerjaId,
                tahun,
                baselineNilai,
                targetUsulan,
                targetDisetujui,
                baselineLinkReferensi == null ? "" : baselineLinkReferensi,
                linkReferensi == null ? "" : linkReferensi,
                status);
        return findOne(indikatorProgramId, unitKerjaId, tahun).orElseThrow();
    }

    public Map<String, Object> upsertPendingIndikator(
            long spId,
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
                        SELECT id FROM sireva.pk_usulan_indikator_program
                        WHERE indikator_program_id IS NULL
                          AND sp_id = ? AND unit_kerja_id = ? AND tahun = ?
                          AND lower(btrim(nama_iku_usulan)) = lower(btrim(?))
                        LIMIT 1
                        """,
                JdbcRows.CAMEL_MAP,
                spId,
                unitKerjaId,
                tahun,
                nama);
        if (!existing.isEmpty()) {
            long id = ((Number) existing.get(0).get("id")).longValue();
            jdbcTemplate.update(
                    """
                            UPDATE sireva.pk_usulan_indikator_program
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
                        INSERT INTO sireva.pk_usulan_indikator_program
                            (indikator_program_id, sp_id, unit_kerja_id, tahun,
                             nama_iku_usulan, satuan_usulan,
                             baseline_nilai, target_usulan, baseline_link_referensi, link_referensi, status, updated_at)
                        VALUES (NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
                        """,
                spId,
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
                        SELECT id FROM sireva.pk_usulan_indikator_program
                        WHERE indikator_program_id IS NULL
                          AND sp_id = ? AND unit_kerja_id = ? AND tahun = ?
                          AND lower(btrim(nama_iku_usulan)) = lower(btrim(?))
                        ORDER BY id DESC LIMIT 1
                        """,
                JdbcRows.CAMEL_MAP,
                spId,
                unitKerjaId,
                tahun,
                nama);
        long newId = ((Number) rows.get(0).get("id")).longValue();
        return findById(newId).orElseThrow();
    }

    public void linkIndikatorProgram(long pkUsulanId, long indikatorProgramId) {
        jdbcTemplate.update(
                """
                        UPDATE sireva.pk_usulan_indikator_program
                        SET indikator_program_id = ?,
                            nama_iku_usulan = NULL,
                            satuan_usulan = NULL,
                            updated_at = CURRENT_TIMESTAMP
                        WHERE id = ?
                        """,
                indikatorProgramId,
                pkUsulanId);
    }

    public Optional<Map<String, Object>> patchStatusByKeys(
            Long indikatorProgramId,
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
                    UPDATE sireva.pk_usulan_indikator_program
                    SET status = ?,
                        target_disetujui = COALESCE(?, target_disetujui),
                        catatan_verifikator = COALESCE(?, catatan_verifikator),
                        updated_at = CURRENT_TIMESTAMP
                    WHERE id = ? AND unit_kerja_id = ? AND tahun = ?
                    RETURNING id, indikator_program_id, sp_id, unit_kerja_id, tahun,
                              baseline_nilai, target_usulan, target_disetujui, link_referensi, status, updated_at::text AS updated_at
                    """;
            args = new Object[] { status, targetDisetujui, catatan, pkUsulanId, unitKerjaId, tahun };
        } else {
            sql = """
                    UPDATE sireva.pk_usulan_indikator_program
                    SET status = ?,
                        target_disetujui = COALESCE(?, target_disetujui),
                        catatan_verifikator = COALESCE(?, catatan_verifikator),
                        updated_at = CURRENT_TIMESTAMP
                    WHERE indikator_program_id = ? AND unit_kerja_id = ? AND tahun = ?
                    RETURNING id, indikator_program_id, sp_id, unit_kerja_id, tahun,
                              baseline_nilai, target_usulan, target_disetujui, link_referensi, status, updated_at::text AS updated_at
                    """;
            args = new Object[] { status, targetDisetujui, catatan, indikatorProgramId, unitKerjaId, tahun };
        }
        List<Map<String, Object>> rows = jdbcTemplate.query(sql, JdbcRows.CAMEL_MAP, args);
        return rows.isEmpty() ? Optional.empty() : Optional.of(rows.get(0));
    }

    public boolean indikatorBelongsToSp(long indikatorProgramId, long spId) {
        Integer n = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM sireva.indikator_program WHERE id = ? AND sasaran_program_id = ?",
                Integer.class,
                indikatorProgramId,
                spId);
        return n != null && n > 0;
    }

    public Optional<Long> resolveSpIdForIndikator(long indikatorProgramId) {
        List<Long> ids = jdbcTemplate.query(
                "SELECT sasaran_program_id FROM sireva.indikator_program WHERE id = ?",
                (rs, rowNum) -> rs.getLong(1),
                indikatorProgramId);
        return ids.isEmpty() ? Optional.empty() : Optional.of(ids.get(0));
    }

    public boolean deleteOne(long indikatorProgramId, long unitKerjaId, int tahun) {
        int n = jdbcTemplate.update(
                """
                        DELETE FROM sireva.pk_usulan_indikator_program
                        WHERE indikator_program_id = ? AND unit_kerja_id = ? AND tahun = ?
                        """,
                indikatorProgramId,
                unitKerjaId,
                tahun);
        return n > 0;
    }

    public boolean deleteById(long pkUsulanId, long unitKerjaId, int tahun) {
        int n = jdbcTemplate.update(
                """
                        DELETE FROM sireva.pk_usulan_indikator_program
                        WHERE id = ? AND unit_kerja_id = ? AND tahun = ?
                        """,
                pkUsulanId,
                unitKerjaId,
                tahun);
        return n > 0;
    }
}