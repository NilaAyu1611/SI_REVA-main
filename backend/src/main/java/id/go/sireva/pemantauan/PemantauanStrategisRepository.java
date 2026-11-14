package id.go.sireva.pemantauan;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import id.go.sireva.common.JdbcRows;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class PemantauanStrategisRepository {
    private static final String RETURNING = "id, sasaran_id, indikator_id, capaian, analisa_capaian, "
            + "analisa_permasalahan, keterangan_rencana_aksi, created_at::text AS created_at";

    private static String targetSql(int tahun) {
        int y = RenstraYears.clamp(tahun);
        return """
                COALESCE((SELECT t.target FROM sireva.target_indikator_strategis t
                          WHERE t.indikator_id = iss.id AND t.tahun = %d LIMIT 1), 0)::text"""
                .formatted(y);
    }

    private final JdbcTemplate jdbcTemplate;

    public PemantauanStrategisRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public boolean indikatorMatchesSasaran(long sasaranId, long indikatorId) {
        Integer hit = jdbcTemplate.queryForObject("""
                SELECT COUNT(*) FROM sireva.indikator_sasaran_strategis
                WHERE id = ? AND ss_id = ?
                """, Integer.class, indikatorId, sasaranId);
        return hit != null && hit > 0;
    }

    public List<Map<String, Object>> findAll(int tahun) {
        return jdbcTemplate.query("""
                SELECT lss.id, lss.sasaran_id, lss.indikator_id, lss.capaian,
                       lss.analisa_capaian, lss.analisa_permasalahan, lss.keterangan_rencana_aksi,
                       ss.kode_ss AS kode, ss.nama_ss AS sasaran_text,
                       iss.nama_indikator AS indikator_nama, iss.satuan,
                       COALESCE(uk.nama, NULLIF(TRIM(ss.pengampu), ''), 'LAN RI') AS unit_kerja_nama,
                       %s AS target_value
                FROM sireva.laporan_sasaran_strategis lss
                JOIN sireva.sasaran_strategis ss ON ss.id = lss.sasaran_id AND ss.deleted_at IS NULL
                JOIN sireva.indikator_sasaran_strategis iss ON iss.id = lss.indikator_id
                LEFT JOIN sireva.unit_kerja uk ON uk.id = ss.unit_kerja_id
                ORDER BY lss.id DESC""".formatted(targetSql(tahun)), JdbcRows.CAMEL_MAP);
    }

    public Optional<Map<String, Object>> findById(long id, int tahun) {
        return jdbcTemplate.query("""
                SELECT lss.id, lss.sasaran_id, lss.indikator_id, lss.capaian,
                       lss.analisa_capaian, lss.analisa_permasalahan, lss.keterangan_rencana_aksi,
                       ss.kode_ss AS kode, ss.nama_ss AS sasaran_text,
                       iss.nama_indikator AS indikator_nama, iss.satuan,
                       COALESCE(uk.nama, NULLIF(TRIM(ss.pengampu), ''), 'LAN RI') AS unit_kerja_nama,
                       %s AS target_value
                FROM sireva.laporan_sasaran_strategis lss
                JOIN sireva.sasaran_strategis ss ON ss.id = lss.sasaran_id
                JOIN sireva.indikator_sasaran_strategis iss ON iss.id = lss.indikator_id
                LEFT JOIN sireva.unit_kerja uk ON uk.id = ss.unit_kerja_id
                WHERE lss.id = ?""".formatted(targetSql(tahun)), JdbcRows.CAMEL_MAP, id).stream().findFirst();
    }

    public Map<String, Object> insert(long sasaranId, long indikatorId, BigDecimal capaian,
            String analisaCapaian, String analisaPermasalahan, String keterangan) {
        return jdbcTemplate.query("""
                INSERT INTO sireva.laporan_sasaran_strategis
                    (sasaran_id, indikator_id, capaian, analisa_capaian, analisa_permasalahan,
                     keterangan_rencana_aksi)
                VALUES (?, ?, ?, ?, ?, ?)
                RETURNING\s""" + RETURNING, JdbcRows.CAMEL_MAP, sasaranId, indikatorId, capaian,
                analisaCapaian, analisaPermasalahan, keterangan).get(0);
    }

    public Optional<Map<String, Object>> update(long id, BigDecimal capaian, String analisaCapaian,
            String analisaPermasalahan, String keterangan) {
        return jdbcTemplate.query("""
                UPDATE sireva.laporan_sasaran_strategis
                SET capaian = ?, analisa_capaian = ?, analisa_permasalahan = ?,
                    keterangan_rencana_aksi = ?
                WHERE id = ?
                RETURNING\s""" + RETURNING, JdbcRows.CAMEL_MAP, capaian, analisaCapaian, analisaPermasalahan,
                keterangan, id).stream().findFirst();
    }

    public void deleteById(long id) {
        jdbcTemplate.update("DELETE FROM sireva.laporan_sasaran_strategis WHERE id = ?", id);
    }
}
