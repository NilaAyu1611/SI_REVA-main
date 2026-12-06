package id.go.sireva.pemantauanlaporanversi;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import id.go.sireva.common.JdbcRows;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

@Repository
public class PemantauanLaporanVersiRepository {
    private final JdbcTemplate jdbcTemplate;

    public PemantauanLaporanVersiRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public int maxVersiNo(int tahun, long unitKerjaId, String triwulan) {
        var rows = jdbcTemplate.queryForList(
                """
                        SELECT COALESCE(MAX(versi_no), 0) AS mx
                        FROM sireva.pemantauan_laporan_versi
                        WHERE tahun = ? AND unit_kerja_id = ? AND triwulan = ?
                        """,
                tahun,
                unitKerjaId,
                normalizeTriwulan(triwulan));
        if (rows.isEmpty() || rows.get(0).get("mx") == null) {
            return 0;
        }
        return ((Number) rows.get(0).get("mx")).intValue();
    }

    public long insertVersi(int tahun, long unitKerjaId, String triwulan, int versiNo, String snapshotJson) {
        KeyHolder kh = new GeneratedKeyHolder();
        jdbcTemplate.update(con -> {
            var ps = con.prepareStatement(
                    """
                            INSERT INTO sireva.pemantauan_laporan_versi
                                (tahun, unit_kerja_id, triwulan, versi_no, snapshot)
                            VALUES (?, ?, ?, ?, ?::jsonb)
                            """,
                    new String[] { "id" });
            ps.setInt(1, tahun);
            ps.setLong(2, unitKerjaId);
            ps.setString(3, normalizeTriwulan(triwulan));
            ps.setInt(4, versiNo);
            ps.setString(5, snapshotJson);
            return ps;
        }, kh);
        Number key = kh.getKey();
        if (key == null) {
            throw new IllegalStateException("Gagal menyimpan versi laporan pemantauan");
        }
        return key.longValue();
    }

    public void setFinal(long versiId, boolean isFinal) {
        jdbcTemplate.update(
                """
                        UPDATE sireva.pemantauan_laporan_versi SET is_final = ? WHERE id = ?
                        """,
                isFinal,
                versiId);
    }

    public void clearFinalForBundle(int tahun, long unitKerjaId, String triwulan) {
        jdbcTemplate.update(
                """
                        UPDATE sireva.pemantauan_laporan_versi
                        SET is_final = false
                        WHERE tahun = ? AND unit_kerja_id = ? AND triwulan = ?
                        """,
                tahun,
                unitKerjaId,
                normalizeTriwulan(triwulan));
    }

    public void insertRiwayat(
            int tahun,
            long unitKerjaId,
            String triwulan,
            String level,
            String recordId,
            String eventType,
            Long versiId,
            String actorRole,
            String label,
            String status,
            String catatan) {
        jdbcTemplate.update(
                """
                        INSERT INTO sireva.pemantauan_laporan_riwayat
                            (tahun, unit_kerja_id, triwulan, level, record_id, event_type,
                             versi_id, actor_role, label, status, catatan)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                tahun,
                unitKerjaId,
                normalizeTriwulan(triwulan),
                level,
                recordId,
                eventType,
                versiId,
                actorRole != null ? actorRole : "unit",
                label != null ? label : "",
                status,
                catatan);
    }

    public Long findLatestProposedVersiIdForBundle(int tahun, long unitKerjaId, String triwulan) {
        // Find the latest NON-FINAL (proposed) version for this bundle
        // is_final=false means it's still in proposed state (not approved yet)
        var rows = jdbcTemplate.queryForList(
                """
                        SELECT id
                        FROM sireva.pemantauan_laporan_versi
                        WHERE tahun = ? AND unit_kerja_id = ? AND triwulan = ?
                          AND is_final = false
                        ORDER BY versi_no DESC, id DESC
                        LIMIT 1
                        """,
                tahun,
                unitKerjaId,
                normalizeTriwulan(triwulan));
        if (rows.isEmpty() || rows.get(0).get("id") == null) {
            return null;
        }
        return ((Number) rows.get(0).get("id")).longValue();
    }

    public Long findLatestVersiIdForRecord(int tahun, long unitKerjaId, String triwulan, String level, String recordId) {
        var rows = jdbcTemplate.queryForList(
                """
                        SELECT versi_id
                        FROM sireva.pemantauan_laporan_riwayat
                        WHERE tahun = ? AND unit_kerja_id = ? AND triwulan = ?
                          AND level = ? AND record_id = ?
                          AND event_type IN ('submitted', 'resubmitted')
                          AND versi_id IS NOT NULL
                        ORDER BY created_at DESC, id DESC
                        LIMIT 1
                        """,
                tahun,
                unitKerjaId,
                normalizeTriwulan(triwulan),
                level,
                recordId);
        if (rows.isEmpty() || rows.get(0).get("versi_id") == null) {
            return null;
        }
        return ((Number) rows.get(0).get("versi_id")).longValue();
    }

    public List<Map<String, Object>> listVersi(int tahun, Long unitKerjaId, String triwulan) {
        StringBuilder sql = new StringBuilder("""
                SELECT id, tahun, unit_kerja_id, triwulan, versi_no, is_final,
                       jsonb_array_length(CASE
                           WHEN jsonb_typeof(snapshot->'rows') = 'array' THEN snapshot->'rows'
                           ELSE '[]'::jsonb
                       END) AS row_count,
                       created_at::text AS created_at
                FROM sireva.pemantauan_laporan_versi
                WHERE jsonb_array_length(CASE
                          WHEN jsonb_typeof(snapshot->'rows') = 'array' THEN snapshot->'rows'
                          ELSE '[]'::jsonb
                      END) > 0
                """);
        var args = new ArrayList<Object>();
        if (tahun > 0) {
            sql.append(" AND tahun = ?");
            args.add(tahun);
        }
        if (unitKerjaId != null) {
            sql.append(" AND unit_kerja_id = ?");
            args.add(unitKerjaId);
        }
        if (triwulan != null && !triwulan.isBlank()) {
            sql.append(" AND triwulan = ?");
            args.add(normalizeTriwulan(triwulan));
        }
        sql.append(" ORDER BY tahun DESC, unit_kerja_id, triwulan, versi_no DESC");
        return jdbcTemplate.query(sql.toString(), JdbcRows.CAMEL_MAP, args.toArray());
    }

    public Map<String, Object> getVersiById(long id) {
        var rows = jdbcTemplate.queryForList(
                """
                        SELECT id, tahun, unit_kerja_id, triwulan, versi_no, is_final,
                               snapshot::text AS snapshot, lampiran::text AS lampiran,
                               created_at::text AS created_at
                        FROM sireva.pemantauan_laporan_versi
                        WHERE id = ?
                          AND jsonb_array_length(CASE
                              WHEN jsonb_typeof(snapshot->'rows') = 'array' THEN snapshot->'rows'
                              ELSE '[]'::jsonb
                          END) > 0
                        """,
                id);
        if (rows.isEmpty()) {
            return null;
        }
        return rows.get(0);
    }

    public List<Map<String, Object>> listRiwayat(int tahun, Long unitKerjaId, String triwulan) {
        StringBuilder sql = new StringBuilder("""
                SELECT r.id, r.tahun, r.unit_kerja_id, r.triwulan, r.level, r.record_id,
                       r.event_type, r.versi_id, r.actor_role, r.label, r.status,
                       r.catatan, r.created_at::text AS created_at,
                       v.versi_no
                FROM sireva.pemantauan_laporan_riwayat r
                LEFT JOIN sireva.pemantauan_laporan_versi v
                  ON v.id = r.versi_id
                 AND jsonb_array_length(CASE
                     WHEN jsonb_typeof(v.snapshot->'rows') = 'array' THEN v.snapshot->'rows'
                     ELSE '[]'::jsonb
                 END) > 0
                WHERE 1=1
                """);
        var args = new ArrayList<Object>();
        if (tahun > 0) {
            sql.append(" AND r.tahun = ?");
            args.add(tahun);
        }
        if (unitKerjaId != null) {
            sql.append(" AND r.unit_kerja_id = ?");
            args.add(unitKerjaId);
        }
        if (triwulan != null && !triwulan.isBlank()) {
            sql.append(" AND r.triwulan = ?");
            args.add(normalizeTriwulan(triwulan));
        }
        sql.append(" ORDER BY r.created_at DESC, r.id DESC");
        return jdbcTemplate.query(sql.toString(), JdbcRows.CAMEL_MAP, args.toArray());
    }

    public List<Map<String, Object>> listLevelLaporanForBundle(
            int tahun,
            long unitKerjaId,
            String unitKerjaNama,
            String triwulan) {
        String tw = normalizeTriwulan(triwulan);
        return jdbcTemplate.query(
                """
                        SELECT id, level, record_id, unit_kerja_id, unit_kerja_nama, tahun, triwulan,
                               target_pk_disetujui::text AS target_pk_disetujui, realisasi::text AS realisasi,
                               link_referensi, analisa, status, catatan_verifikator,
                               updated_at::text AS updated_at, payload::text AS payload
                        FROM sireva.kinerja_level_laporan
                        WHERE tahun = ? AND triwulan = ?
                          AND (
                            unit_kerja_id = ?
                            OR LOWER(TRIM(unit_kerja_nama)) = LOWER(TRIM(?))
                          )
                        ORDER BY level, record_id
                        """,
                JdbcRows.CAMEL_MAP,
                tahun,
                tw,
                unitKerjaId,
                unitKerjaNama != null ? unitKerjaNama : "");
    }

    private static String normalizeTriwulan(String raw) {
        if (raw == null) {
            return "I";
        }
        String s = raw.trim().toUpperCase();
        if (s.equals("1") || s.equals("I")) {
            return "I";
        }
        if (s.equals("2") || s.equals("II")) {
            return "II";
        }
        if (s.equals("3") || s.equals("III")) {
            return "III";
        }
        if (s.equals("4") || s.equals("IV")) {
            return "IV";
        }
        return s.length() <= 4 ? s : "I";
    }
}