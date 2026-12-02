package id.go.sireva.planning;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import id.go.sireva.common.JdbcRows;
import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import id.go.sireva.dashboard.DashboardUnitScope;

@Repository
public class IkuPelaksanaanTahunanRepository {
    private static final String SELECT_BASE = """
            SELECT p.id,
                   p.tahun,
                   p.level,
                   p.indikator_id,
                   p.unit_kerja_id,
                   p.pelaksanaan,
                   p.catatan,
                   p.updated_at::text AS updated_at,
                   uk.nama AS unit_kerja,
                   uk.kode AS unit_kerja_kode,
                   CASE p.level
                     WHEN 'strategis' THEN COALESCE(iss.kode, iss.nama, 'SS')
                     WHEN 'program' THEN COALESCE(ip.kode, ip.nama, 'SP')
                     ELSE COALESCE(ik.kode_iku, ik.nama_iku, 'SK')
                   END AS indikator_label
            FROM sireva.iku_pelaksanaan_tahunan p
            JOIN sireva.unit_kerja uk ON uk.id = p.unit_kerja_id
            LEFT JOIN sireva.indikator_strategis iss ON p.level = 'strategis' AND iss.id = p.indikator_id
            LEFT JOIN sireva.indikator_program ip ON p.level = 'program' AND ip.id = p.indikator_id
            LEFT JOIN sireva.indikator_kinerja ik
                ON p.level = 'kegiatan' AND ik.id = p.indikator_id AND ik.deleted_at IS NULL
            """;

    private final JdbcTemplate jdbcTemplate;

    public IkuPelaksanaanTahunanRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public boolean tableExists() {
        try {
            Integer n = jdbcTemplate.queryForObject("""
                    SELECT COUNT(*) FROM information_schema.tables
                    WHERE table_schema = 'sireva' AND table_name = 'iku_pelaksanaan_tahunan'
                    """, Integer.class);
            return n != null && n > 0;
        } catch (DataAccessException exception) {
            return false;
        }
    }

    public List<Map<String, Object>> list(Integer tahun, String level, Long unitKerjaId, String pelaksanaan) {
        if (!tableExists()) {
            return List.of();
        }
        StringBuilder sql = new StringBuilder(SELECT_BASE).append(" WHERE 1=1");
        List<Object> args = new ArrayList<>();
        if (tahun != null) {
            sql.append(" AND p.tahun = ?");
            args.add(tahun);
        }
        if (level != null && !level.isBlank()) {
            sql.append(" AND p.level = ?");
            args.add(level.trim().toLowerCase());
        }
        if (unitKerjaId != null) {
            sql.append(" AND p.unit_kerja_id = ?");
            args.add(unitKerjaId);
        }
        if (pelaksanaan != null && !pelaksanaan.isBlank()) {
            sql.append(" AND p.pelaksanaan = ?");
            args.add(pelaksanaan.trim().toLowerCase());
        }
        sql.append(" ORDER BY p.tahun DESC, p.level, uk.nama, p.indikator_id");
        return jdbcTemplate.query(sql.toString(), JdbcRows.CAMEL_MAP, args.toArray());
    }

    public Map<String, Object> upsert(
            int tahun,
            String level,
            long indikatorId,
            long unitKerjaId,
            String pelaksanaan,
            String catatan) {
        if (!tableExists()) {
            throw new IllegalStateException("Tabel iku_pelaksanaan_tahunan belum ada — jalankan migrasi database.");
        }
        String lvl = level.trim().toLowerCase();
        String status = pelaksanaan.trim().toLowerCase();
        if (!List.of("tidak_dilaksanakan", "ditunda").contains(status)) {
            throw new IllegalArgumentException("pelaksanaan harus tidak_dilaksanakan atau ditunda");
        }
        jdbcTemplate.update("""
                INSERT INTO sireva.iku_pelaksanaan_tahunan
                    (tahun, level, indikator_id, unit_kerja_id, pelaksanaan, catatan, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, now())
                ON CONFLICT (tahun, level, indikator_id, unit_kerja_id)
                DO UPDATE SET
                    pelaksanaan = EXCLUDED.pelaksanaan,
                    catatan = EXCLUDED.catatan,
                    updated_at = now()
                """, tahun, lvl, indikatorId, unitKerjaId, status, catatan);
        return findOne(tahun, lvl, indikatorId, unitKerjaId).orElseThrow();
    }

    public void delete(int tahun, String level, long indikatorId, long unitKerjaId) {
        if (!tableExists()) {
            return;
        }
        jdbcTemplate.update("""
                DELETE FROM sireva.iku_pelaksanaan_tahunan
                WHERE tahun = ? AND level = ? AND indikator_id = ? AND unit_kerja_id = ?
                """, tahun, level.trim().toLowerCase(), indikatorId, unitKerjaId);
    }

    public Optional<Map<String, Object>> findOne(int tahun, String level, long indikatorId, long unitKerjaId) {
        if (!tableExists()) {
            return Optional.empty();
        }
        List<Map<String, Object>> rows = jdbcTemplate.query(
                SELECT_BASE + """
                 WHERE p.tahun = ? AND p.level = ? AND p.indikator_id = ? AND p.unit_kerja_id = ?
                """,
                JdbcRows.CAMEL_MAP,
                tahun, level, indikatorId, unitKerjaId);
        return rows.isEmpty() ? Optional.empty() : Optional.of(rows.get(0));
    }

    public long countDistinctTidakDilaksanakanStrategis(int tahun, String unitFilter) {
        return countDistinctTidakDilaksanakanStrategis(tahun, toScope(unitFilter));
    }

    public long countDistinctTidakDilaksanakanStrategis(int tahun, DashboardUnitScope scope) {
        return countPelaksanaan("strategis", tahun, "tidak_dilaksanakan", scope, false);
    }

    public long countDistinctTidakDilaksanakanProgramEselon1(int tahun, String unitFilter) {
        return countDistinctTidakDilaksanakanProgramEselon1(tahun, toScope(unitFilter));
    }

    public long countDistinctTidakDilaksanakanProgramEselon1(int tahun, DashboardUnitScope scope) {
        return countPelaksanaan("program", tahun, "tidak_dilaksanakan", scope, true);
    }

    public long countDistinctTidakDilaksanakanKegiatanEselon2(int tahun, String unitFilter) {
        return countDistinctTidakDilaksanakanKegiatanEselon2(tahun, toScope(unitFilter));
    }

    public long countDistinctTidakDilaksanakanKegiatanEselon2(int tahun, DashboardUnitScope scope) {
        return countPelaksanaan("kegiatan", tahun, "tidak_dilaksanakan", scope, true);
    }

    public long countDistinctDitundaTotal(int tahun, String unitFilter) {
        return countDistinctDitundaTotal(tahun, toScope(unitFilter));
    }

    public long countDistinctDitundaTotal(int tahun, DashboardUnitScope scope) {
        if (!tableExists()) {
            return 0;
        }
        long ss = countPelaksanaan("strategis", tahun, "ditunda", scope, false);
        long sp = countPelaksanaan("program", tahun, "ditunda", scope, true);
        long sk = countPelaksanaan("kegiatan", tahun, "ditunda", scope, true);
        return ss + sp + sk;
    }

    private static DashboardUnitScope toScope(String unitFilter) {
        if (unitFilter == null || unitFilter.isBlank()) {
            return DashboardUnitScope.all();
        }
        return DashboardUnitScope.single(unitFilter.trim());
    }

    private long countPelaksanaan(
            String level,
            int tahun,
            String pelaksanaan,
            DashboardUnitScope scope,
            boolean eselonScoped) {
        if (!tableExists()) {
            return 0;
        }
        StringBuilder sql = new StringBuilder("""
                SELECT COUNT(DISTINCT p.indikator_id)
                FROM sireva.iku_pelaksanaan_tahunan p
                JOIN sireva.unit_kerja uk ON uk.id = p.unit_kerja_id
                WHERE p.tahun = ?
                  AND p.level = ?
                  AND p.pelaksanaan = ?
                """);
        List<Object> args = new ArrayList<>();
        args.add(tahun);
        args.add(level);
        args.add(pelaksanaan);
        if (eselonScoped && "program".equals(level)) {
            sql.append(" AND uk.level = 1");
        }
        if (eselonScoped && "kegiatan".equals(level)) {
            sql.append(" AND uk.level = 2");
        }
        scope.appendSqlUkFilter(sql, args);
        try {
            Long value = jdbcTemplate.queryForObject(sql.toString(), Long.class, args.toArray());
            return value == null ? 0 : value;
        } catch (DataAccessException exception) {
            return 0;
        }
    }

    private static void appendUnitKerjaFilter(StringBuilder sql, List<Object> args, String unitFilter) {
        if (unitFilter == null || unitFilter.isBlank()) {
            return;
        }
        String f = unitFilter.trim();
        sql.append("""
                 AND (
                   LOWER(TRIM(uk.nama)) = LOWER(?)
                   OR LOWER(TRIM(uk.nama)) LIKE LOWER(?)
                   OR LOWER(?) LIKE '%' || LOWER(TRIM(uk.nama)) || '%'
                 )
                """);
        args.add(f);
        args.add("%" + f + "%");
        args.add(f);
    }
}