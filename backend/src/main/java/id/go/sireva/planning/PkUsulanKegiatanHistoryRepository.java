package id.go.sireva.planning;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

import id.go.sireva.common.JdbcRows;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class PkUsulanKegiatanHistoryRepository {
    private final JdbcTemplate jdbcTemplate;

    public PkUsulanKegiatanHistoryRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public void insert(
            Long usulanId,
            long indikatorKinerjaId,
            long unitKerjaId,
            int tahun,
            String eventType,
            String actorRole,
            BigDecimal baselineNilai,
            BigDecimal targetUsulan,
            BigDecimal targetDisetujui,
            String linkReferensi,
            String baselineLinkReferensi,
            String catatan) {
        jdbcTemplate.update(
                """
                        INSERT INTO sireva.pk_usulan_kegiatan_riwayat
                            (usulan_id, indikator_kinerja_id, unit_kerja_id, tahun, event_type, actor_role,
                             baseline_nilai, target_usulan, target_disetujui, link_referensi,
                             baseline_link_referensi, catatan, created_at)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
                        """,
                usulanId,
                indikatorKinerjaId,
                unitKerjaId,
                tahun,
                eventType,
                actorRole == null ? "unit" : actorRole,
                baselineNilai,
                targetUsulan,
                targetDisetujui,
                linkReferensi == null ? "" : linkReferensi,
                baselineLinkReferensi == null ? "" : baselineLinkReferensi,
                catatan);
    }

    public List<Map<String, Object>> listByUsulanId(long usulanId) {
        return jdbcTemplate.query(
                """
                        SELECT id,
                               usulan_id AS usulan_id,
                               indikator_kinerja_id AS indikator_kinerja_id,
                               unit_kerja_id AS unit_kerja_id,
                               tahun,
                               event_type AS event_type,
                               actor_role AS actor_role,
                               baseline_nilai,
                               target_usulan,
                               target_disetujui,
                               link_referensi,
                               baseline_link_referensi,
                               catatan,
                               created_at::text AS created_at
                        FROM sireva.pk_usulan_kegiatan_riwayat
                        WHERE usulan_id = ?
                        ORDER BY created_at ASC, id ASC
                        """,
                JdbcRows.CAMEL_MAP,
                usulanId);
    }

    public List<Map<String, Object>> list(long indikatorKinerjaId, long unitKerjaId, int tahun) {
        return jdbcTemplate.query(
                """
                        SELECT id,
                               usulan_id AS usulan_id,
                               indikator_kinerja_id AS indikator_kinerja_id,
                               unit_kerja_id AS unit_kerja_id,
                               tahun,
                               event_type AS event_type,
                               actor_role AS actor_role,
                               baseline_nilai,
                               target_usulan,
                               target_disetujui,
                               link_referensi,
                               baseline_link_referensi,
                               catatan,
                               created_at::text AS created_at
                        FROM sireva.pk_usulan_kegiatan_riwayat
                        WHERE indikator_kinerja_id = ? AND unit_kerja_id = ? AND tahun = ?
                        ORDER BY created_at ASC, id ASC
                        """,
                JdbcRows.CAMEL_MAP,
                indikatorKinerjaId,
                unitKerjaId,
                tahun);
    }
}
