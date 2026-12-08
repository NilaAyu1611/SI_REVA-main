package id.go.sireva.periode;

import java.util.List;
import java.util.Optional;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

@Repository
public class PeriodeRepository {
    private static final String COLUMNS = "id, nama, tahun_mulai, tahun_selesai, is_active, default_tahun_filter";
    private static final RowMapper<Periode> ROW_MAPPER = (result, rowNumber) -> {
        int start = result.getInt("tahun_mulai");
        Integer tahunMulai = result.wasNull() ? null : start;
        int end = result.getInt("tahun_selesai");
        Integer tahunSelesai = result.wasNull() ? null : end;
        boolean active = result.getBoolean("is_active");
        Boolean isActive = result.wasNull() ? null : active;
        int defaultFilter = result.getInt("default_tahun_filter");
        Integer defaultTahunFilter = result.wasNull() ? null : defaultFilter;
        return new Periode(result.getLong("id"), result.getString("nama"), tahunMulai, tahunSelesai, isActive,
                defaultTahunFilter);
    };

    private final JdbcTemplate jdbcTemplate;

    public PeriodeRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public List<Periode> findAll() {
        return jdbcTemplate.query("SELECT " + COLUMNS + " FROM sireva.periode", ROW_MAPPER);
    }

    public List<Periode> findById(Long id) {
        return jdbcTemplate.query("SELECT " + COLUMNS + " FROM sireva.periode WHERE id = ?", ROW_MAPPER, id);
    }

    private void syncPeriodeIdSequence() {
        jdbcTemplate.queryForObject("""
                SELECT setval(
                    pg_get_serial_sequence('sireva.periode', 'id'),
                    COALESCE((SELECT MAX(id) FROM sireva.periode), 0) + 1,
                    false
                )
                """, Long.class);
    }

    public Optional<Periode> create(PeriodeRequest request) {
        syncPeriodeIdSequence();
        return jdbcTemplate.query("""
                INSERT INTO sireva.periode (nama, tahun_mulai, tahun_selesai, is_active)
                VALUES (?, ?, ?, ?)
                RETURNING %s
                """.formatted(COLUMNS), ROW_MAPPER,
                request.nama(), request.tahunMulai(), request.tahunSelesai(), request.isActive()).stream().findFirst();
    }

    public Optional<Periode> update(PeriodeRequest request) {
        return jdbcTemplate.query("""
                UPDATE sireva.periode
                SET nama = ?, tahun_mulai = ?, tahun_selesai = ?, is_active = ?
                WHERE id = ?
                RETURNING %s
                """.formatted(COLUMNS), ROW_MAPPER,
                request.nama(), request.tahunMulai(), request.tahunSelesai(), request.isActive(), request.id())
                .stream().findFirst();
    }

    public Optional<Periode> updateDefaultTahunFilter(long id, Integer tahun) {
        return jdbcTemplate.query("""
                UPDATE sireva.periode
                SET default_tahun_filter = ?
                WHERE id = ?
                RETURNING %s
                """.formatted(COLUMNS), ROW_MAPPER, tahun, id).stream().findFirst();
    }

    public Optional<Periode> findActive() {
        return jdbcTemplate.query(
                "SELECT " + COLUMNS + " FROM sireva.periode WHERE is_active = true ORDER BY id DESC LIMIT 1",
                ROW_MAPPER).stream().findFirst();
    }

    public List<Periode> deleteById(Long id) {
        return jdbcTemplate.query("DELETE FROM sireva.periode WHERE id = ? RETURNING " + COLUMNS,
                ROW_MAPPER, id);
    }

    public void clearActiveFlag() {
        jdbcTemplate.update("UPDATE sireva.periode SET is_active = false WHERE is_active = true");
    }

    public boolean hasOverlappingSpan(int tahunMulai, int tahunSelesai, Long excludeId) {
        String sql = """
                SELECT COUNT(*) FROM sireva.periode
                WHERE tahun_mulai <= ? AND tahun_selesai >= ?
                """ + (excludeId != null ? " AND id <> ?" : "");
        Integer count = excludeId != null
                ? jdbcTemplate.queryForObject(sql, Integer.class, tahunSelesai, tahunMulai, excludeId)
                : jdbcTemplate.queryForObject(sql, Integer.class, tahunSelesai, tahunMulai);
        return count != null && count > 0;
    }

    /** Satu baris `tahun` per tahun kalender dalam periode. */
    public void seedTahunRowsForPeriode(long periodeId, int tahunMulai, int tahunSelesai) {
        for (int y = tahunMulai; y <= tahunSelesai; y++) {
            jdbcTemplate.update("""
                    INSERT INTO sireva.tahun (tahun, periode_id)
                    SELECT ?, ?
                    WHERE NOT EXISTS (
                        SELECT 1 FROM sireva.tahun WHERE periode_id = ? AND tahun = ?
                    )
                    """, y, periodeId, periodeId, y);
        }
    }
}