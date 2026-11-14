package id.go.sireva.pemantauan;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import id.go.sireva.common.JdbcRows;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class PemantauanKegiatanRepository {
    private static final String RETURNING = "id, sasaran_id, indikator_id, realisasi, realisasi_kik, "
            + "analisa_capaian, analisa_permasalahan, created_at::text AS created_at";
    private static String targetSql(int tahun) {
        int y = RenstraYears.clamp(tahun);
        return """
                COALESCE((SELECT tik.target_nilai FROM sireva.target_indikator_kegiatan tik
                          WHERE tik.id_iku = ik.id AND tik.tahun = %d LIMIT 1), 0)::text"""
                .formatted(y);
    }
    private static final String FROM = """
            FROM sireva.laporan_sasaran_kegiatan lsk
            LEFT JOIN sireva.sasaran_kegiatan sk ON lsk.sasaran_id = sk.id
            LEFT JOIN sireva.indikator_kinerja ik ON lsk.indikator_id = ik.id
            """;

    private final JdbcTemplate jdbcTemplate;

    public PemantauanKegiatanRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public boolean indikatorMatchesSasaran(long sasaranKegiatanId, long indikatorId) {
        Integer hit = jdbcTemplate.queryForObject("""
                SELECT COUNT(*) FROM sireva.indikator_kinerja
                WHERE id = ? AND sk_id = ? AND deleted_at IS NULL
                """, Integer.class, indikatorId, sasaranKegiatanId);
        return hit != null && hit > 0;
    }

    public List<Map<String, Object>> findAll(int tahun) {
        return jdbcTemplate.query("""
                SELECT lsk.id, lsk.sasaran_id, lsk.indikator_id, sk.nama_sk AS sasaran_text, sk.kode_sk AS kode,
                       ik.nama_iku AS indikator_nama,
                       lsk.realisasi, %s AS target_value, ik.satuan,
                       COALESCE(uk.nama, sk.pengampu) AS unit_kerja_nama
                %s
                LEFT JOIN sireva.unit_kerja uk ON sk.unit_kerja_id = uk.id
                ORDER BY lsk.id""".formatted(targetSql(tahun), FROM), JdbcRows.CAMEL_MAP);
    }

    public Optional<Map<String, Object>> findById(long id, int tahun) {
        return jdbcTemplate.query("""
                SELECT lsk.id, lsk.sasaran_id, lsk.indikator_id, lsk.realisasi, lsk.realisasi_kik,
                       lsk.analisa_capaian, lsk.analisa_permasalahan, sk.nama_sk AS sasaran_text,
                       sk.kode_sk AS kode, ik.nama_iku AS indikator_nama,
                       COALESCE(uk.nama, sk.pengampu) AS unit_kerja_nama,
                       %s AS target_value, ik.satuan
                %s
                LEFT JOIN sireva.unit_kerja uk ON sk.unit_kerja_id = uk.id
                WHERE lsk.id = ?""".formatted(targetSql(tahun), FROM), JdbcRows.CAMEL_MAP, id).stream().findFirst();
    }

    public Map<String, Object> insert(long sasaranId, long indikatorId, BigDecimal realisasi,
            BigDecimal realisasiKik, String analisaCapaian, String analisaPermasalahan) {
        return jdbcTemplate.query("""
                INSERT INTO sireva.laporan_sasaran_kegiatan
                    (sasaran_id, indikator_id, realisasi, realisasi_kik, analisa_capaian, analisa_permasalahan)
                VALUES (?, ?, ?, ?, ?, ?)
                RETURNING\s""" + RETURNING, JdbcRows.CAMEL_MAP, sasaranId, indikatorId, realisasi, realisasiKik,
                analisaCapaian, analisaPermasalahan).get(0);
    }

    public Optional<Map<String, Object>> update(long id, BigDecimal realisasi, BigDecimal realisasiKik,
            String analisaCapaian, String analisaPermasalahan) {
        return jdbcTemplate.query("""
                UPDATE sireva.laporan_sasaran_kegiatan
                SET realisasi = ?, realisasi_kik = ?, analisa_capaian = ?, analisa_permasalahan = ?
                WHERE id = ?
                RETURNING\s""" + RETURNING, JdbcRows.CAMEL_MAP, realisasi, realisasiKik, analisaCapaian,
                analisaPermasalahan, id).stream().findFirst();
    }

    public void deleteById(long id) {
        jdbcTemplate.update("DELETE FROM sireva.laporan_sasaran_kegiatan WHERE id = ?", id);
    }
}
