package id.go.sireva.planning;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import id.go.sireva.common.JdbcRows;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class PlanningBaselineRepository {
    private final JdbcTemplate jdbcTemplate;

    public PlanningBaselineRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    private static String listSelect() {
        return """
                SELECT b.id, b.tahun_perencanaan, b.level, b.indikator_id, b.unit_kerja_id, b.nilai,
                       b.sumber, b.catatan, b.diinput_oleh, b.created_at::text AS created_at,
                       b.updated_at::text AS updated_at,
                       uk.nama AS unit_kerja_nama,
                       CASE b.level
                           WHEN 'strategis' THEN iss.nama_indikator
                           WHEN 'program' THEN ip.nama
                           WHEN 'kegiatan' THEN ik.nama_iku
                           ELSE ''
                       END AS indikator_nama
                FROM sireva.planning_baseline_override b
                JOIN sireva.unit_kerja uk ON uk.id = b.unit_kerja_id
                LEFT JOIN sireva.indikator_sasaran_strategis iss
                    ON b.level = 'strategis' AND iss.id = b.indikator_id
                LEFT JOIN sireva.indikator_program ip
                    ON b.level = 'program' AND ip.id = b.indikator_id
                LEFT JOIN sireva.indikator_kinerja ik
                    ON b.level = 'kegiatan' AND ik.id = b.indikator_id AND ik.deleted_at IS NULL
                """;
    }

    public List<Map<String, Object>> list(Integer tahunPerencanaan, String level, Long unitKerjaId) {
        StringBuilder sql = new StringBuilder(listSelect()).append(" WHERE 1=1");
        var args = new java.util.ArrayList<Object>();
        if (tahunPerencanaan != null) {
            sql.append(" AND b.tahun_perencanaan = ?");
            args.add(tahunPerencanaan);
        }
        if (level != null && !level.isBlank()) {
            sql.append(" AND b.level = ?");
            args.add(level.trim().toLowerCase());
        }
        if (unitKerjaId != null) {
            sql.append(" AND b.unit_kerja_id = ?");
            args.add(unitKerjaId);
        }
        sql.append(" ORDER BY b.tahun_perencanaan DESC, uk.nama, b.indikator_id");
        return jdbcTemplate.query(sql.toString(), JdbcRows.CAMEL_MAP, args.toArray());
    }

    public Optional<Map<String, Object>> findOverride(
            int tahunPerencanaan, String level, long indikatorId, long unitKerjaId) {
        var rows = jdbcTemplate.query(
                listSelect() + """
                        WHERE b.tahun_perencanaan = ? AND b.level = ? AND b.indikator_id = ? AND b.unit_kerja_id = ?
                        """,
                JdbcRows.CAMEL_MAP,
                tahunPerencanaan,
                level,
                indikatorId,
                unitKerjaId);
        return rows.stream().findFirst();
    }

    public Map<String, Object> upsert(
            int tahunPerencanaan,
            String level,
            long indikatorId,
            long unitKerjaId,
            BigDecimal nilai,
            String catatan,
            Long actorUserId) {
        var existing = findOverride(tahunPerencanaan, level, indikatorId, unitKerjaId);
        if (existing.isPresent()) {
            jdbcTemplate.update(
                    """
                            UPDATE sireva.planning_baseline_override
                            SET nilai = ?, catatan = ?, diinput_oleh = ?, updated_at = CURRENT_TIMESTAMP
                            WHERE tahun_perencanaan = ? AND level = ? AND indikator_id = ? AND unit_kerja_id = ?
                            """,
                    nilai,
                    catatan,
                    actorUserId,
                    tahunPerencanaan,
                    level,
                    indikatorId,
                    unitKerjaId);
            return findOverride(tahunPerencanaan, level, indikatorId, unitKerjaId).orElseThrow();
        }
        jdbcTemplate.update(
                """
                        INSERT INTO sireva.planning_baseline_override
                            (tahun_perencanaan, level, indikator_id, unit_kerja_id, nilai, sumber, catatan, diinput_oleh)
                        VALUES (?, ?, ?, ?, ?, 'manual_injection', ?, ?)
                        """,
                tahunPerencanaan,
                level,
                indikatorId,
                unitKerjaId,
                nilai,
                catatan,
                actorUserId);
        return findOverride(tahunPerencanaan, level, indikatorId, unitKerjaId).orElseThrow();
    }

    public void delete(int tahunPerencanaan, String level, long indikatorId, long unitKerjaId) {
        jdbcTemplate.update(
                """
                        DELETE FROM sireva.planning_baseline_override
                        WHERE tahun_perencanaan = ? AND level = ? AND indikator_id = ? AND unit_kerja_id = ?
                        """,
                tahunPerencanaan,
                level,
                indikatorId,
                unitKerjaId);
    }

    public void appendHistory(
            Long overrideId,
            int tahunPerencanaan,
            String level,
            long indikatorId,
            long unitKerjaId,
            String eventType,
            BigDecimal nilaiLama,
            BigDecimal nilaiBaru,
            String catatan,
            Long actorUserId) {
        jdbcTemplate.update(
                """
                        INSERT INTO sireva.planning_baseline_riwayat
                            (override_id, tahun_perencanaan, level, indikator_id, unit_kerja_id,
                             event_type, nilai_lama, nilai_baru, catatan, actor_user_id)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                overrideId,
                tahunPerencanaan,
                level,
                indikatorId,
                unitKerjaId,
                eventType,
                nilaiLama,
                nilaiBaru,
                catatan,
                actorUserId);
    }

    public List<Map<String, Object>> listHistory(int tahunPerencanaan, String level, Long unitKerjaId) {
        StringBuilder sql = new StringBuilder("""
                SELECT id, override_id, tahun_perencanaan, level, indikator_id, unit_kerja_id,
                       event_type, nilai_lama, nilai_baru, catatan, actor_user_id, created_at::text AS created_at
                FROM sireva.planning_baseline_riwayat WHERE tahun_perencanaan = ?
                """);
        var args = new java.util.ArrayList<Object>();
        args.add(tahunPerencanaan);
        if (level != null && !level.isBlank()) {
            sql.append(" AND level = ?");
            args.add(level.trim().toLowerCase());
        }
        if (unitKerjaId != null) {
            sql.append(" AND unit_kerja_id = ?");
            args.add(unitKerjaId);
        }
        sql.append(" ORDER BY created_at DESC, id DESC");
        return jdbcTemplate.query(sql.toString(), JdbcRows.CAMEL_MAP, args.toArray());
    }

    public boolean isLocked(int tahunPerencanaan, String level) {
        var rows = jdbcTemplate.query(
                """
                        SELECT COALESCE(locked, false) AS locked FROM sireva.planning_baseline_lock
                        WHERE tahun_perencanaan = ? AND level = ?
                        """,
                (rs, rowNum) -> rs.getBoolean("locked"),
                tahunPerencanaan,
                level);
        if (rows.isEmpty()) {
            return false;
        }
        return Boolean.TRUE.equals(rows.get(0));
    }

    public Map<String, Object> getLock(int tahunPerencanaan, String level) {
        var rows = jdbcTemplate.query(
                """
                        SELECT tahun_perencanaan, level, locked, locked_at::text AS locked_at,
                               locked_by, updated_at::text AS updated_at
                        FROM sireva.planning_baseline_lock
                        WHERE tahun_perencanaan = ? AND level = ?
                        """,
                JdbcRows.CAMEL_MAP,
                tahunPerencanaan,
                level);
        if (rows.isEmpty()) {
            return Map.of(
                    "tahunPerencanaan",
                    tahunPerencanaan,
                    "level",
                    level,
                    "locked",
                    false);
        }
        return rows.get(0);
    }

    public void setLock(int tahunPerencanaan, String level, boolean locked, Long actorUserId) {
        jdbcTemplate.update(
                """
                        INSERT INTO sireva.planning_baseline_lock
                            (tahun_perencanaan, level, locked, locked_at, locked_by, updated_at)
                        VALUES (?, ?, ?, CASE WHEN ? THEN CURRENT_TIMESTAMP ELSE NULL END, ?, CURRENT_TIMESTAMP)
                        ON CONFLICT (tahun_perencanaan, level) DO UPDATE SET
                            locked = EXCLUDED.locked,
                            locked_at = CASE WHEN EXCLUDED.locked THEN CURRENT_TIMESTAMP ELSE NULL END,
                            locked_by = CASE WHEN EXCLUDED.locked THEN EXCLUDED.locked_by ELSE NULL END,
                            updated_at = CURRENT_TIMESTAMP
                        """,
                tahunPerencanaan,
                level,
                locked,
                locked,
                actorUserId);
    }

    public Optional<BigDecimal> capaianPemantauan(String level, int tahunAcuan, long indikatorId, long unitKerjaId) {
        String sql = switch (level) {
            case "strategis" -> """
                    SELECT lss.capaian
                    FROM sireva.laporan_sasaran_strategis lss
                    JOIN sireva.sasaran_strategis ss ON ss.id = lss.sasaran_id AND ss.deleted_at IS NULL
                    WHERE lss.indikator_id = ? AND ss.unit_kerja_id = ?
                    ORDER BY lss.id DESC LIMIT 1
                    """;
            case "program" -> """
                    SELECT COALESCE(lsp.realisasi, lsp.realisasi_kik)
                    FROM sireva.laporan_sasaran_program lsp
                    JOIN sireva.sasaran_program sp ON sp.id = lsp.sasaran_id AND sp.deleted_at IS NULL
                    WHERE lsp.indikator_id = ? AND sp.unit_kerja_id = ?
                    ORDER BY lsp.id DESC LIMIT 1
                    """;
            case "kegiatan" -> """
                    SELECT COALESCE(lsk.realisasi, lsk.realisasi_kik)
                    FROM sireva.laporan_sasaran_kegiatan lsk
                    JOIN sireva.sasaran_kegiatan sk ON sk.id = lsk.sasaran_id AND sk.deleted_at IS NULL
                    WHERE lsk.indikator_id = ? AND sk.unit_kerja_id = ?
                    ORDER BY lsk.id DESC LIMIT 1
                    """;
            default -> null;
        };
        if (sql == null) {
            return Optional.empty();
        }
        List<BigDecimal> vals = jdbcTemplate.query(sql, (rs, rowNum) -> rs.getBigDecimal(1), indikatorId, unitKerjaId);
        if (vals.isEmpty() || vals.get(0) == null) {
            return Optional.empty();
        }
        return Optional.of(vals.get(0));
    }
}