package id.go.sireva.planning;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import id.go.sireva.common.JdbcRows;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class RaPaketUsulanRepository {
    private static final String SELECT_BASE = """
            SELECT u.id,
                   u.planning_level,
                   u.indikator_strategis_id,
                   u.indikator_program_id,
                   u.indikator_kinerja_id,
                   COALESCE(u.indikator_strategis_id, u.indikator_program_id, u.indikator_kinerja_id)
                       AS anchor_indikator_id,
                   u.ss_id,
                   u.sp_id,
                   u.sk_id,
                   u.unit_kerja_id,
                   u.tahun,
                   u.aktivitas_count,
                   u.status,
                   u.catatan_verifikator,
                   u.updated_at::text AS updated_at,
                   uk.nama AS unit_kerja,
                   uk.kode AS unit_kerja_kode,
                   COALESCE(iss.kode, ip.kode, iku.kode_iku) AS indikator_kode,
                   COALESCE(iss.nama, ip.nama, iku.nama_iku) AS indikator_nama
            FROM sireva.ra_paket_usulan u
            JOIN sireva.unit_kerja uk ON uk.id = u.unit_kerja_id
            LEFT JOIN sireva.indikator_strategis iss ON iss.id = u.indikator_strategis_id
            LEFT JOIN sireva.indikator_program ip ON ip.id = u.indikator_program_id
            LEFT JOIN sireva.indikator_kinerja iku
                ON iku.id = u.indikator_kinerja_id AND iku.deleted_at IS NULL
            """;

    private final JdbcTemplate jdbcTemplate;

    public RaPaketUsulanRepository(JdbcTemplate jdbcTemplate) {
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
        sql.append(" ORDER BY uk.nama, u.planning_level, COALESCE(iss.kode, ip.kode, iku.kode_iku), u.id");
        return jdbcTemplate.query(sql.toString(), JdbcRows.CAMEL_MAP, args.toArray());
    }

    public Optional<Map<String, Object>> findStrategis(long indikatorStrategisId, long unitKerjaId, int tahun) {
        return queryOne("strategis", indikatorStrategisId, 0, 0, unitKerjaId, tahun);
    }

    public Optional<Map<String, Object>> findProgram(long indikatorProgramId, long unitKerjaId, int tahun) {
        return queryOne("program", 0, indikatorProgramId, 0, unitKerjaId, tahun);
    }

    public Optional<Map<String, Object>> findKegiatan(long indikatorKinerjaId, long unitKerjaId, int tahun) {
        return queryOne("kegiatan", 0, 0, indikatorKinerjaId, unitKerjaId, tahun);
    }

    private Optional<Map<String, Object>> queryOne(
            String level,
            long indikatorStrategisId,
            long indikatorProgramId,
            long indikatorKinerjaId,
            long unitKerjaId,
            int tahun) {
        String sql = SELECT_BASE + " WHERE u.planning_level = ? AND u.unit_kerja_id = ? AND u.tahun = ?";
        List<Object> args = new ArrayList<>();
        args.add(level);
        args.add(unitKerjaId);
        args.add(tahun);
        if ("strategis".equals(level)) {
            sql += " AND u.indikator_strategis_id = ?";
            args.add(indikatorStrategisId);
        } else if ("program".equals(level)) {
            sql += " AND u.indikator_program_id = ?";
            args.add(indikatorProgramId);
        } else {
            sql += " AND u.indikator_kinerja_id = ?";
            args.add(indikatorKinerjaId);
        }
        List<Map<String, Object>> rows = jdbcTemplate.query(sql, JdbcRows.CAMEL_MAP, args.toArray());
        return rows.isEmpty() ? Optional.empty() : Optional.of(rows.get(0));
    }

    public Map<String, Object> upsert(
            String planningLevel,
            Long indikatorStrategisId,
            Long indikatorProgramId,
            Long indikatorKinerjaId,
            Long ssId,
            Long spId,
            Long skId,
            long unitKerjaId,
            int tahun,
            int aktivitasCount,
            String status) {
        Optional<Map<String, Object>> existing = switch (planningLevel) {
            case "strategis" -> findStrategis(indikatorStrategisId, unitKerjaId, tahun);
            case "program" -> findProgram(indikatorProgramId, unitKerjaId, tahun);
            default -> findKegiatan(indikatorKinerjaId, unitKerjaId, tahun);
        };
        if (existing.isPresent()) {
            long id = ((Number) existing.get().get("id")).longValue();
            jdbcTemplate.update(
                    """
                            UPDATE sireva.ra_paket_usulan
                            SET aktivitas_count = ?,
                                status = ?,
                                ss_id = COALESCE(?, ss_id),
                                sp_id = COALESCE(?, sp_id),
                                sk_id = COALESCE(?, sk_id),
                                updated_at = CURRENT_TIMESTAMP
                            WHERE id = ?
                            """,
                    aktivitasCount,
                    status,
                    ssId,
                    spId,
                    skId,
                    id);
            return switch (planningLevel) {
                case "strategis" -> findStrategis(indikatorStrategisId, unitKerjaId, tahun).orElseThrow();
                case "program" -> findProgram(indikatorProgramId, unitKerjaId, tahun).orElseThrow();
                default -> findKegiatan(indikatorKinerjaId, unitKerjaId, tahun).orElseThrow();
            };
        }
        jdbcTemplate.update(
                """
                        INSERT INTO sireva.ra_paket_usulan (
                            planning_level,
                            indikator_strategis_id,
                            indikator_program_id,
                            indikator_kinerja_id,
                            ss_id,
                            sp_id,
                            sk_id,
                            unit_kerja_id,
                            tahun,
                            aktivitas_count,
                            status
                        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                planningLevel,
                indikatorStrategisId,
                indikatorProgramId,
                indikatorKinerjaId,
                ssId,
                spId,
                skId,
                unitKerjaId,
                tahun,
                aktivitasCount,
                status);
        return switch (planningLevel) {
            case "strategis" -> findStrategis(indikatorStrategisId, unitKerjaId, tahun).orElseThrow();
            case "program" -> findProgram(indikatorProgramId, unitKerjaId, tahun).orElseThrow();
            default -> findKegiatan(indikatorKinerjaId, unitKerjaId, tahun).orElseThrow();
        };
    }

    public Optional<Map<String, Object>> patchStatus(
            long id,
            String status,
            String catatanVerifikator) {
        jdbcTemplate.update(
                """
                        UPDATE sireva.ra_paket_usulan
                        SET status = ?,
                            catatan_verifikator = ?,
                            updated_at = CURRENT_TIMESTAMP
                        WHERE id = ?
                        """,
                status,
                catatanVerifikator,
                id);
        return jdbcTemplate.query(
                        SELECT_BASE + " WHERE u.id = ?",
                        JdbcRows.CAMEL_MAP,
                        id)
                .stream()
                .findFirst();
    }

    public int countAktivitasStrategis(long indikatorStrategisId, long unitKerjaId, int tahun) {
        Integer n = jdbcTemplate.queryForObject(
                """
                        SELECT COUNT(*)::int FROM sireva.rencana_aksi
                        WHERE indikator_strategis_id = ? AND unit_kerja_id = ? AND tahun = ?
                        """,
                Integer.class,
                indikatorStrategisId, unitKerjaId, tahun);
        return n != null ? n : 0;
    }

    public void lockScope(String level, long indicatorId, long unitKerjaId, int tahun) {
        String key = "rencana-aksi:" + level + ":" + indicatorId + ":" + unitKerjaId + ":" + tahun;
        jdbcTemplate.queryForList("SELECT pg_advisory_xact_lock(hashtextextended(?, 0))", key);
    }

    public int countAktivitasProgram(long indikatorProgramId, long unitKerjaId, int tahun) {
        Integer n = jdbcTemplate.queryForObject(
                """
                        SELECT COUNT(*)::int FROM sireva.rencana_aksi
                        WHERE indikator_program_id = ? AND unit_kerja_id = ? AND tahun = ?
                        """,
                Integer.class,
                indikatorProgramId, unitKerjaId, tahun);
        return n != null ? n : 0;
    }

    public int countAktivitasKegiatan(long indikatorKinerjaId, long unitKerjaId, int tahun) {
        Integer n = jdbcTemplate.queryForObject(
                """
                        SELECT COUNT(*)::int FROM sireva.rencana_aksi
                        WHERE indikator_kinerja_id = ? AND unit_kerja_id = ? AND tahun = ?
                        """,
                Integer.class,
                indikatorKinerjaId, unitKerjaId, tahun);
        return n != null ? n : 0;
    }

    public void reconcilePaketAfterAktivitasChange(Map<String, Object> deletedRow) {
        if (deletedRow == null || deletedRow.isEmpty()) {
            return;
        }
        Long iss = positiveLong(deletedRow.get("indikatorStrategisId"));
        Long ip = positiveLong(deletedRow.get("indikatorProgramId"));
        Long iku = positiveLong(deletedRow.get("indikatorKinerjaId"));
        Long unit = positiveLong(deletedRow.get("unitKerjaId"));
        Long tahun = positiveLong(deletedRow.get("tahun"));
        if (unit == null || tahun == null) return;
        if (iss != null) syncPaketStrategis(iss, unit, tahun.intValue());
        else if (ip != null) syncPaketProgram(ip, unit, tahun.intValue());
        else if (iku != null) syncPaketKegiatan(iku, unit, tahun.intValue());
    }

    private static Long positiveLong(Object v) {
        if (v == null) {
            return null;
        }
        long n = ((Number) v).longValue();
        return n > 0 ? n : null;
    }

    private void syncPaketStrategis(long indikatorStrategisId, long unitKerjaId, int tahun) {
        int count = countAktivitasStrategis(indikatorStrategisId, unitKerjaId, tahun);
        jdbcTemplate.update("""
                UPDATE sireva.ra_paket_usulan
                SET aktivitas_count = ?, status = 'draft', catatan_verifikator = NULL,
                    updated_at = CURRENT_TIMESTAMP
                WHERE planning_level = 'strategis' AND indikator_strategis_id = ?
                  AND unit_kerja_id = ? AND tahun = ?
                """, count, indikatorStrategisId, unitKerjaId, tahun);
    }

    private void syncPaketProgram(long indikatorProgramId, long unitId, int tahun) {
        int count = countAktivitasProgram(indikatorProgramId, unitId, tahun);
        applyPaketCountAndStatus("program", indikatorProgramId, unitId, tahun, count);
    }

    private void syncPaketKegiatan(long indikatorKinerjaId, long unitId, int tahun) {
        int count = countAktivitasKegiatan(indikatorKinerjaId, unitId, tahun);
        applyPaketCountAndStatus("kegiatan", indikatorKinerjaId, unitId, tahun, count);
    }

    private void applyPaketCountAndStatus(
            String planningLevel,
            long anchorId,
            long unitId,
            int tahun,
            int count) {
        String where = switch (planningLevel) {
            case "program" -> "planning_level = 'program' AND indikator_program_id = ?";
            default -> "planning_level = 'kegiatan' AND indikator_kinerja_id = ?";
        };
        jdbcTemplate.update(
                """
                        UPDATE sireva.ra_paket_usulan
                        SET aktivitas_count = ?,
                            status = CASE
                                WHEN ? = 0 THEN 'draft'
                                WHEN status IN ('approved', 'proposed', 'rejected') THEN 'draft'
                                ELSE status
                            END,
                            catatan_verifikator = CASE
                                WHEN ? = 0 THEN NULL
                                WHEN status IN ('approved', 'proposed', 'rejected') THEN NULL
                                ELSE catatan_verifikator
                            END,
                            updated_at = CURRENT_TIMESTAMP
                        WHERE """
                        + where + " AND unit_kerja_id = ? AND tahun = ?",
                count,
                count,
                count,
                anchorId, unitId, tahun);
    }

    public boolean pkStrategisApproved(long indikatorStrategisId, long unitKerjaId, int tahun) {
        Integer n = jdbcTemplate.queryForObject(
                """
                        SELECT COUNT(*)::int FROM sireva.pk_usulan_indikator_strategis
                        WHERE indikator_strategis_id = ?
                          AND unit_kerja_id = ?
                          AND tahun = ?
                          AND status = 'approved'
                        """,
                Integer.class,
                indikatorStrategisId,
                unitKerjaId,
                tahun);
        return n != null && n > 0;
    }

    public boolean pkProgramApproved(long indikatorProgramId, long unitKerjaId, int tahun) {
        Integer n = jdbcTemplate.queryForObject(
                """
                        SELECT COUNT(*)::int FROM sireva.pk_usulan_indikator_program
                        WHERE indikator_program_id = ?
                          AND unit_kerja_id = ?
                          AND tahun = ?
                          AND status = 'approved'
                        """,
                Integer.class,
                indikatorProgramId,
                unitKerjaId,
                tahun);
        return n != null && n > 0;
    }

    public Optional<Long> resolveUnitKerjaIdForAnchor(
            String planningLevel,
            long indikatorId,
            int tahun) {
        String sql = switch (planningLevel) {
            case "strategis" -> """
                    SELECT unit_kerja_id FROM sireva.ra_paket_usulan
                    WHERE planning_level = 'strategis' AND indikator_strategis_id = ? AND tahun = ?
                    ORDER BY updated_at DESC LIMIT 1
                    """;
            case "program" -> """
                    SELECT unit_kerja_id FROM sireva.ra_paket_usulan
                    WHERE planning_level = 'program' AND indikator_program_id = ? AND tahun = ?
                    ORDER BY updated_at DESC LIMIT 1
                    """;
            default -> """
                    SELECT unit_kerja_id FROM sireva.ra_paket_usulan
                    WHERE planning_level = 'kegiatan' AND indikator_kinerja_id = ? AND tahun = ?
                    ORDER BY updated_at DESC LIMIT 1
                    """;
        };
        List<Long> ids = jdbcTemplate.queryForList(sql, Long.class, indikatorId, tahun);
        return ids.isEmpty() ? Optional.empty() : Optional.of(ids.get(0));
    }

    public boolean pkKegiatanApproved(long indikatorKinerjaId, long unitKerjaId, int tahun) {
        Integer n = jdbcTemplate.queryForObject(
                """
                        SELECT COUNT(*)::int FROM sireva.pk_usulan_indikator_kegiatan
                        WHERE indikator_kinerja_id = ?
                          AND unit_kerja_id = ?
                          AND tahun = ?
                          AND status = 'approved'
                        """,
                Integer.class,
                indikatorKinerjaId,
                unitKerjaId,
                tahun);
        return n != null && n > 0;
    }
}