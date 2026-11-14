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
    private static final String COLUMNS = "id, indikator_id, indikator_kinerja_id, nama_rencana_aksi, "
            + String.join(", ", NUMERIC_COLUMNS);

    /** indikator_id = FK ke sasaran_kegiatan.id (SK), bukan indikator_kinerja. */
    private static final String SELECT_WITH_LABELS = """
            SELECT ra.id,
                   ra.indikator_id,
                   ra.indikator_kinerja_id,
                   ra.indikator_id AS sk_id,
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
                   COALESCE(uk.nama, sk.pengampu) AS unit_kerja_nama,
                   COALESCE(uk.nama, sk.pengampu) AS unit_kerja,
                   COALESCE(
                     NULLIF(trim(both from coalesce(iku_row.kode_iku, '') || ' ' || coalesce(iku_row.nama_iku, '')), ''),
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
            INNER JOIN sireva.sasaran_kegiatan sk
                ON ra.indikator_id = sk.id AND sk.deleted_at IS NULL
            LEFT JOIN sireva.sasaran_program sp ON sk.sp_id = sp.id AND sp.deleted_at IS NULL
            LEFT JOIN sireva.unit_kerja uk ON sk.unit_kerja_id = uk.id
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

    public Optional<Map<String, Object>> findByIdWithLabels(long id) {
        return jdbcTemplate.query(SELECT_WITH_LABELS + " WHERE ra.id = ?",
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

    public Optional<Map<String, Object>> insert(long skId, Long indikatorKinerjaId, String nama,
            List<Object> numericValues) {
        List<Object> args = new ArrayList<>();
        args.add(skId);
        args.add(indikatorKinerjaId);
        args.add(nama);
        args.addAll(numericValues);
        String placeholders = String.join(", ", java.util.Collections.nCopies(args.size(), "?"));
        return jdbcTemplate.query("""
                INSERT INTO sireva.rencana_aksi (indikator_id, indikator_kinerja_id, nama_rencana_aksi, """
                + String.join(", ", NUMERIC_COLUMNS) + ") VALUES (" + placeholders + ") RETURNING " + COLUMNS,
                JdbcRows.CAMEL_MAP, args.toArray()).stream().findFirst();
    }

    /** Column names come from fixed constants, never from request data. */
    public Optional<Map<String, Object>> update(long id, List<String> columns, List<Object> values) {
        String assignments = String.join(", ", columns.stream().map(column -> column + " = ?").toList());
        List<Object> args = new ArrayList<>(values);
        args.add(id);
        return jdbcTemplate.query("UPDATE sireva.rencana_aksi SET " + assignments + " WHERE id = ? RETURNING "
                + COLUMNS, JdbcRows.CAMEL_MAP, args.toArray()).stream().findFirst();
    }

    public void deleteById(long id) {
        jdbcTemplate.update("DELETE FROM sireva.rencana_aksi WHERE id = ?", id);
    }
}
