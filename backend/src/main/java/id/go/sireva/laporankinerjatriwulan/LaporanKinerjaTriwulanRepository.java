package id.go.sireva.laporankinerjatriwulan;

import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import id.go.sireva.laporankinerja.LaporanKinerjaSavedAtSql;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

@Repository
public class LaporanKinerjaTriwulanRepository {
    private static final String COLUMNS = "id, tahun, triwulan, unit_kerja, ringkasan_eksekutif, kata_pengantar, "
            + "rencana_tindak_lanjut, informasi_tambahan, lampiran_url, status, snapshot_capaian::text AS snapshot_capaian, created_at";
    private static final RowMapper<LaporanKinerjaTriwulan> ROW_MAPPER = (result, rowNumber) -> {
        Timestamp createdAt = result.getTimestamp("created_at");
        return new LaporanKinerjaTriwulan(result.getLong("id"), result.getInt("tahun"),
                result.getString("triwulan"), result.getString("unit_kerja"),
                result.getString("ringkasan_eksekutif"), result.getString("kata_pengantar"),
                result.getString("rencana_tindak_lanjut"), result.getString("informasi_tambahan"),
                result.getString("lampiran_url"), result.getString("status"),
                result.getString("snapshot_capaian"),
                createdAt == null ? null : createdAt.toLocalDateTime());
    };

    private final JdbcTemplate jdbcTemplate;

    public LaporanKinerjaTriwulanRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public List<LaporanKinerjaTriwulan> findById(Long id) {
        return jdbcTemplate.query("SELECT " + COLUMNS + " FROM sireva.laporan_kinerja_triwulan WHERE id = ?",
                ROW_MAPPER, id);
    }

    public List<Map<String, Object>> findSummaryMaps(Integer year, String quarter, String unit) {
        StringBuilder query = new StringBuilder("""
                SELECT id, tahun, triwulan, unit_kerja, status, %s
                FROM sireva.laporan_kinerja_triwulan WHERE 1 = 1"""
                .formatted(LaporanKinerjaSavedAtSql.SAVED_AT_SELECT));
        List<Object> parameters = new ArrayList<>();
        if (year != null) {
            query.append(" AND tahun = ?");
            parameters.add(year);
        }
        if (quarter != null) {
            query.append(" AND triwulan = ?");
            parameters.add(quarter);
        }
        if (unit != null) {
            query.append(" AND unit_kerja = ?");
            parameters.add(unit);
        }
        query.append(" ORDER BY tahun DESC, triwulan, unit_kerja");
        return jdbcTemplate.query(query.toString(), (result, rowNumber) -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", result.getLong("id"));
            m.put("tahun", result.getInt("tahun"));
            m.put("triwulan", result.getString("triwulan"));
            m.put("unitKerja", result.getString("unit_kerja"));
            m.put("status", result.getString("status"));
            LaporanKinerjaSavedAtSql.putSavedAtOnMap(m, result);
            return m;
        }, parameters.toArray());
    }

    public List<LaporanKinerjaTriwulan> findSummaries(Integer year, String quarter, String unit) {
        StringBuilder query = new StringBuilder("""
                SELECT id, tahun, triwulan, unit_kerja, status,
                       COALESCE(updated_at, created_at) AS saved_at
                FROM sireva.laporan_kinerja_triwulan WHERE 1 = 1""");
        List<Object> parameters = new ArrayList<>();
        if (year != null) {
            query.append(" AND tahun = ?");
            parameters.add(year);
        }
        if (quarter != null) {
            query.append(" AND triwulan = ?");
            parameters.add(quarter);
        }
        if (unit != null) {
            query.append(" AND unit_kerja = ?");
            parameters.add(unit);
        }
        query.append(" ORDER BY tahun DESC, triwulan, unit_kerja");
        return jdbcTemplate.query(query.toString(), (result, rowNumber) -> {
            LocalDateTime savedAt = readSavedAtColumn(result, "saved_at");
            return new LaporanKinerjaTriwulan(result.getLong("id"), result.getInt("tahun"),
                    result.getString("triwulan"), result.getString("unit_kerja"), null, null, null, null, null,
                    result.getString("status"), null,
                    savedAt);
        }, parameters.toArray());
    }

    public List<LaporanKinerjaTriwulan> findUnique(Integer year, String quarter, String unit) {
        return jdbcTemplate.query("""
                SELECT %s FROM sireva.laporan_kinerja_triwulan
                WHERE tahun = ? AND triwulan = ? AND unit_kerja = ?
                LIMIT 1
                """.formatted(COLUMNS), ROW_MAPPER, year, quarter, unit);
    }

    public List<LaporanKinerjaTriwulan> create(LaporanKinerjaTriwulan report) {
        return jdbcTemplate.query("""
                INSERT INTO sireva.laporan_kinerja_triwulan
                    (tahun, triwulan, unit_kerja, ringkasan_eksekutif, kata_pengantar,
                     rencana_tindak_lanjut, informasi_tambahan, lampiran_url, status, snapshot_capaian,
                     updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?::jsonb, CURRENT_TIMESTAMP)
                RETURNING %s
                """.formatted(COLUMNS), ROW_MAPPER, report.tahun(), report.triwulan(), report.unitKerja(),
                report.ringkasanEksekutif(), report.kataPengantar(), report.rencanaTindakLanjut(),
                report.informasiTambahan(), report.lampiranUrl(), report.status(),
                blankJson(report.snapshotCapaian()));
    }

    public List<LaporanKinerjaTriwulan> update(Long id, LaporanKinerjaTriwulan report) {
        return jdbcTemplate.query("""
                UPDATE sireva.laporan_kinerja_triwulan
                SET ringkasan_eksekutif = ?, kata_pengantar = ?, rencana_tindak_lanjut = ?,
                    informasi_tambahan = ?, lampiran_url = ?, status = ?,
                    snapshot_capaian = COALESCE(?::jsonb, snapshot_capaian),
                    updated_at = CURRENT_TIMESTAMP
                WHERE id = ?
                RETURNING %s
                """.formatted(COLUMNS), ROW_MAPPER, report.ringkasanEksekutif(), report.kataPengantar(),
                report.rencanaTindakLanjut(), report.informasiTambahan(), report.lampiranUrl(), report.status(),
                blankJson(report.snapshotCapaian()), id);
    }

    public int delete(Long id) {
        return jdbcTemplate.update("DELETE FROM sireva.laporan_kinerja_triwulan WHERE id = ?", id);
    }

    /** Perbarui waktu tampilan daftar ketika isi capaian disinkronkan tanpa menyimpan ulang header dokumen. */
    public int touchUpdatedAt(int tahun, String unitKerja, String triwulanToken) {
        if (unitKerja == null || unitKerja.isBlank() || triwulanToken == null || triwulanToken.isBlank()) {
            return 0;
        }
        String tw = triwulanToken.trim();
        String formLabel = tw.matches("^[IVX]+$") ? "Triwulan " + tw : tw;
        return jdbcTemplate.update("""
                UPDATE sireva.laporan_kinerja_triwulan
                SET updated_at = CURRENT_TIMESTAMP
                WHERE tahun = ? AND unit_kerja = ? AND (triwulan = ? OR triwulan = ?)
                """, tahun, unitKerja.trim(), tw, formLabel);
    }

    private static LocalDateTime readSavedAtColumn(java.sql.ResultSet result, String column)
            throws java.sql.SQLException {
        Object raw = result.getObject(column);
        if (raw == null) {
            return null;
        }
        if (raw instanceof OffsetDateTime odt) {
            return odt.toLocalDateTime();
        }
        if (raw instanceof LocalDateTime ldt) {
            return ldt;
        }
        if (raw instanceof Timestamp ts) {
            return ts.toLocalDateTime();
        }
        return null;
    }

    private static String blankJson(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        return raw.trim();
    }
}