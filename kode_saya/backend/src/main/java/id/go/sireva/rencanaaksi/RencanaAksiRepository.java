package id.go.sireva.rencanaaksi;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import id.go.sireva.common.JdbcRows;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class RencanaAksiRepository {
    static final List<String> NUMERIC_COLUMNS = List.of("target", "tw1", "tw2", "tw3", "tw4",
            "b01", "b02", "b03", "b04", "b05", "b06", "b07", "b08", "b09", "b10", "b11", "b12");
    private static final String COLUMNS = "id, indikator_id, indikator_kinerja_id, indikator_program_id, "
            + "indikator_strategis_id, unit_kerja_id, tahun, nama_rencana_aksi, " + String.join(", ", NUMERIC_COLUMNS);

    private static final String SELECT_WITH_LABELS = """
            SELECT ra.id,
                   ra.indikator_id,
                   ra.indikator_kinerja_id,
                   ra.indikator_program_id,
                   ra.indikator_strategis_id,
                   COALESCE(ra.indikator_id, sp.id, ss.id) AS sk_id,
                   ra.nama_rencana_aksi,
                   ra.target,
                   ra.tw1, ra.tw2, ra.tw3, ra.tw4,
                   ra.b01, ra.b02, ra.b03, ra.b04, ra.b05, ra.b06,
                   ra.b07, ra.b08, ra.b09, ra.b10, ra.b11, ra.b12,
                   sk.kode_sk,
                   sk.nomor_urut AS sk_nomor_urut,
                   sk.nama_sk AS sasaran_nama,
                   sk.nama_sk AS sasaran_kegiatan_text,
                   sp.id AS sasaran_program_id,
                   sp.kode_sp,
                   sp.nama_sp AS sasaran_program_nama,
                   ra.unit_kerja_id,
                   ra.tahun,
                   COALESCE(uk_ra.nama, uk.nama, sk.pengampu, uk_sp.nama, sp.pengampu) AS unit_kerja_nama,
                   COALESCE(uk_ra.nama, uk.nama, sk.pengampu, uk_sp.nama, sp.pengampu) AS unit_kerja,
                   COALESCE(
                     NULLIF(trim(both from coalesce(iku_row.kode_iku, '') || ' ' || coalesce(iku_row.nama_iku, '')), ''),
                     NULLIF(trim(both from coalesce(ip_prog.kode, '') || ' ' || coalesce(ip_prog.nama, '')), ''),
                     NULLIF(trim(both from coalesce(ip_strat.kode, '') || ' ' || coalesce(ip_strat.nama, '')), ''),
                     (
                       SELECT string_agg(
                         trim(both from coalesce(iku.kode_iku, '') || ' ' || coalesce(iku.nama_iku, '')),
                         ' · ' ORDER BY iku.nomor_urut NULLS LAST, iku.id
                       )
                       FROM sireva.indikator_kinerja iku
                       WHERE iku.sk_id = sk.id AND iku.deleted_at IS NULL
                     )
                   ) AS indikator_ringkasan,
                   COALESCE(
                     NULLIF(trim(both from coalesce(iku_row.nama_iku, '')), ''),
                     NULLIF(trim(both from coalesce(ip_prog.nama, '')), ''),
                     NULLIF(trim(both from coalesce(ip_strat.nama, '')), ''),
                     (
                       SELECT string_agg(
                         trim(both from coalesce(iku.kode_iku, '') || ' ' || coalesce(iku.nama_iku, '')),
                         ' · ' ORDER BY iku.nomor_urut NULLS LAST, iku.id
                       )
                       FROM sireva.indikator_kinerja iku
                       WHERE iku.sk_id = sk.id AND iku.deleted_at IS NULL
                     )
                   ) AS indikator_nama
            FROM sireva.rencana_aksi ra
            LEFT JOIN sireva.indikator_kinerja iku_row
                ON ra.indikator_kinerja_id = iku_row.id AND iku_row.deleted_at IS NULL
            LEFT JOIN sireva.sasaran_kegiatan sk
                ON ra.indikator_id = sk.id AND sk.deleted_at IS NULL
            LEFT JOIN sireva.indikator_program ip_prog
                ON ra.indikator_program_id = ip_prog.id
            LEFT JOIN sireva.indikator_strategis ip_strat
                ON ra.indikator_strategis_id = ip_strat.id
            LEFT JOIN sireva.sasaran_program sp
                ON sp.id = COALESCE(sk.sp_id, ip_prog.sasaran_program_id)
                AND (sp.deleted_at IS NULL)
            LEFT JOIN sireva.sasaran_strategis ss
                ON ss.id = ip_strat.sasaran_strategis_id AND ss.deleted_at IS NULL
            LEFT JOIN sireva.unit_kerja uk ON sk.unit_kerja_id = uk.id
            LEFT JOIN sireva.unit_kerja uk_sp ON sp.unit_kerja_id = uk_sp.id
            LEFT JOIN sireva.unit_kerja uk_ra ON ra.unit_kerja_id = uk_ra.id
            WHERE (sk.id IS NOT NULL OR ip_prog.id IS NOT NULL OR ip_strat.id IS NOT NULL)
            """;

    private final JdbcTemplate jdbcTemplate;

    public RencanaAksiRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public List<Map<String, Object>> findAllWithLabels() {
        return jdbcTemplate.query(SELECT_WITH_LABELS + """
                ORDER BY unit_kerja_nama NULLS LAST, sp.kode_sp NULLS LAST, sk.nomor_urut NULLS LAST, ra.id
                """, JdbcRows.CAMEL_MAP);
    }

    public List<Map<String, Object>> findWithLabels(RencanaAksiQueryFilter filter) {
        if (filter == null || filter.isEmpty()) {
            return findAllWithLabels();
        }
        StringBuilder sql = new StringBuilder(SELECT_WITH_LABELS);
        List<Object> args = new ArrayList<>();
        appendFilterClauses(sql, args, filter);
        sql.append("""
                 ORDER BY unit_kerja_nama NULLS LAST, sp.kode_sp NULLS LAST, sk.nomor_urut NULLS LAST, ra.id
                """);
        return jdbcTemplate.query(sql.toString(), JdbcRows.CAMEL_MAP, args.toArray());
    }

    private static void appendFilterClauses(StringBuilder sql, List<Object> args, RencanaAksiQueryFilter filter) {
        String level = RencanaAksiQueryFilter.normalizeLevel(filter.planningLevel());
        switch (level) {
            case "strategis" -> sql.append(" AND ra.indikator_strategis_id IS NOT NULL");
            case "program" -> sql.append(" AND ra.indikator_program_id IS NOT NULL");
            case "kegiatan" -> sql.append("""
                     AND ra.indikator_strategis_id IS NULL
                     AND ra.indikator_program_id IS NULL
                     AND (ra.indikator_kinerja_id IS NOT NULL OR ra.indikator_id IS NOT NULL)
                    """);
            default -> { /* all levels */ }
        }

        if (filter.indikatorStrategisId() != null && filter.indikatorStrategisId() > 0) {
            sql.append(" AND ra.indikator_strategis_id = ?");
            args.add(filter.indikatorStrategisId());
        }
        if (filter.indikatorProgramId() != null && filter.indikatorProgramId() > 0) {
            sql.append(" AND ra.indikator_program_id = ?");
            args.add(filter.indikatorProgramId());
        }
        if (filter.indikatorKinerjaId() != null && filter.indikatorKinerjaId() > 0) {
            sql.append(" AND ra.indikator_kinerja_id = ?");
            args.add(filter.indikatorKinerjaId());
        }
        if (filter.sasaranKegiatanId() != null && filter.sasaranKegiatanId() > 0) {
            sql.append(" AND ra.indikator_id = ?");
            args.add(filter.sasaranKegiatanId());
        }

        Long unitId = filter.unitKerjaId();
        if (unitId != null && unitId > 0) {
            sql.append(" AND ra.unit_kerja_id = ?");
            args.add(unitId);
        }
        if (filter.tahun() != null) {
            sql.append(" AND ra.tahun = ?");
            args.add(filter.tahun());
        }
    }

    public Optional<Map<String, Object>> findByIdWithLabels(long id) {
        return jdbcTemplate.query(SELECT_WITH_LABELS + " AND ra.id = ?",
                JdbcRows.CAMEL_MAP, id).stream().findFirst();
    }

    public Optional<Map<String, Object>> findById(long id) {
        return jdbcTemplate.query("SELECT " + COLUMNS + " FROM sireva.rencana_aksi WHERE id = ?",
                JdbcRows.CAMEL_MAP, id).stream().findFirst();
    }

    public Optional<Long> resolveSkIdForIndikatorKinerja(long indikatorKinerjaId) {
        return jdbcTemplate.queryForList("""
                SELECT sk_id FROM sireva.indikator_kinerja
                WHERE id = ? AND deleted_at IS NULL
                """, Long.class, indikatorKinerjaId).stream().findFirst();
    }

    public boolean indikatorProgramExists(long indikatorProgramId) {
        Integer n = jdbcTemplate.queryForObject("""
                SELECT COUNT(*) FROM sireva.indikator_program WHERE id = ?
                """, Integer.class, indikatorProgramId);
        return n != null && n > 0;
    }

    public boolean indikatorStrategisExists(long indikatorStrategisId) {
        Integer n = jdbcTemplate.queryForObject("""
                SELECT COUNT(*) FROM sireva.indikator_strategis WHERE id = ?
                """, Integer.class, indikatorStrategisId);
        return n != null && n > 0;
    }

  /** Validasi / fallback id indikator strategis (SS) — pk kadang pakai id berbeda dari master flat. */
    public Optional<Long> resolveIndikatorStrategisId(long candidate, Long sasaranStrategisId) {
        if (candidate > 0 && indikatorStrategisExists(candidate)) {
            return Optional.of(candidate);
        }
        if (sasaranStrategisId != null && sasaranStrategisId > 0 && candidate > 0) {
            return jdbcTemplate.queryForList("""
                    SELECT id FROM sireva.indikator_strategis
                    WHERE sasaran_strategis_id = ? AND id = ?
                    """, Long.class, sasaranStrategisId, candidate).stream().findFirst();
        }
        if (sasaranStrategisId != null && sasaranStrategisId > 0) {
            var list = jdbcTemplate.queryForList("""
                    SELECT id FROM sireva.indikator_strategis
                    WHERE sasaran_strategis_id = ?
                    ORDER BY id
                    """, Long.class, sasaranStrategisId);
            if (list.size() == 1) {
                return Optional.of(list.get(0));
            }
        }
        return Optional.empty();
    }

    public Optional<Map<String, Object>> insertForStrategis(long indikatorStrategisId, long unitKerjaId, int tahun, String nama,
            List<Object> numericValues) {
        List<Object> args = new ArrayList<>();
        args.add(indikatorStrategisId);
        args.add(unitKerjaId);
        args.add(tahun);
        args.add(nama);
        args.addAll(numericValues);
        String placeholders = String.join(", ", java.util.Collections.nCopies(args.size(), "?"));
        return jdbcTemplate.query("""
                INSERT INTO sireva.rencana_aksi (indikator_strategis_id, unit_kerja_id, tahun, nama_rencana_aksi, """
                + String.join(", ", NUMERIC_COLUMNS) + ") VALUES (" + placeholders + ") RETURNING " + COLUMNS,
                JdbcRows.CAMEL_MAP, args.toArray()).stream().findFirst();
    }

    public Optional<Map<String, Object>> insertForProgram(long indikatorProgramId, long unitKerjaId, int tahun, String nama,
            List<Object> numericValues) {
        List<Object> args = new ArrayList<>();
        args.add(indikatorProgramId);
        args.add(unitKerjaId);
        args.add(tahun);
        args.add(nama);
        args.addAll(numericValues);
        String placeholders = String.join(", ", java.util.Collections.nCopies(args.size(), "?"));
        return jdbcTemplate.query("""
                INSERT INTO sireva.rencana_aksi (indikator_program_id, unit_kerja_id, tahun, nama_rencana_aksi, """
                + String.join(", ", NUMERIC_COLUMNS) + ") VALUES (" + placeholders + ") RETURNING " + COLUMNS,
                JdbcRows.CAMEL_MAP, args.toArray()).stream().findFirst();
    }

    public Optional<Map<String, Object>> insert(long skId, Long indikatorKinerjaId, long unitKerjaId, int tahun, String nama,
            List<Object> numericValues) {
        List<Object> args = new ArrayList<>();
        args.add(skId);
        args.add(indikatorKinerjaId);
        args.add(unitKerjaId);
        args.add(tahun);
        args.add(nama);
        args.addAll(numericValues);
        String placeholders = String.join(", ", java.util.Collections.nCopies(args.size(), "?"));
        return jdbcTemplate.query("""
                INSERT INTO sireva.rencana_aksi (indikator_id, indikator_kinerja_id, unit_kerja_id, tahun, nama_rencana_aksi, """
                + String.join(", ", NUMERIC_COLUMNS) + ") VALUES (" + placeholders + ") RETURNING " + COLUMNS,
                JdbcRows.CAMEL_MAP, args.toArray()).stream().findFirst();
    }

    public boolean programBelongsToUnit(long indikatorId, long unitId) {
        Integer count = jdbcTemplate.queryForObject("""
                SELECT COUNT(*) FROM sireva.indikator_program ip
                JOIN sireva.sasaran_program sp ON sp.id = ip.sasaran_program_id
                WHERE ip.id = ? AND sp.unit_kerja_id = ? AND sp.deleted_at IS NULL
                """, Integer.class, indikatorId, unitId);
        return count != null && count > 0;
    }

    public boolean kegiatanBelongsToUnit(long indikatorId, long unitId) {
        Integer count = jdbcTemplate.queryForObject("""
                SELECT COUNT(*) FROM sireva.indikator_kinerja iku
                JOIN sireva.sasaran_kegiatan sk ON sk.id = iku.sk_id
                WHERE iku.id = ? AND sk.unit_kerja_id = ?
                  AND iku.deleted_at IS NULL AND sk.deleted_at IS NULL
                """, Integer.class, indikatorId, unitId);
        return count != null && count > 0;
    }

    /** Column names come from fixed constants, never from request data. */
    public Optional<Map<String, Object>> update(long id, List<String> columns, List<Object> values) {
        String assignments = String.join(", ", columns.stream().map(column -> column + " = ?").toList());
        List<Object> args = new ArrayList<>(values);
        args.add(id);
        return jdbcTemplate.query("UPDATE sireva.rencana_aksi SET " + assignments + " WHERE id = ? RETURNING "
                + COLUMNS, JdbcRows.CAMEL_MAP, args.toArray()).stream().findFirst();
    }

    public boolean deleteById(long id) {
        return jdbcTemplate.update("DELETE FROM sireva.rencana_aksi WHERE id = ?", id) > 0;
    }
}
