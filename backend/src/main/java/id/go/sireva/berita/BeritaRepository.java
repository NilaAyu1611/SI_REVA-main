package id.go.sireva.berita;

import java.sql.Date;
import java.sql.Time;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

@Repository
public class BeritaRepository {
    private static final String COLUMNS_LIST =
            "id, judul, ringkasan, NULL::text AS isi, gambar_url, tag, tanggal_terbit, waktu_terbit, link_eksternal, updated_at";
    private static final String COLUMNS_FULL =
            "id, judul, ringkasan, isi, gambar_url, tag, tanggal_terbit, waktu_terbit, link_eksternal, updated_at";
    private static final RowMapper<Berita> ROW_MAPPER = (rs, i) -> {
        Date tanggal = rs.getDate("tanggal_terbit");
        Time waktu = rs.getTime("waktu_terbit");
        return new Berita(
                rs.getLong("id"),
                rs.getString("judul"),
                rs.getString("ringkasan"),
                rs.getString("isi"),
                rs.getString("gambar_url"),
                rs.getString("tag"),
                tanggal == null ? null : tanggal.toLocalDate().toString(),
                waktu == null ? null : waktu.toLocalTime().toString(),
                rs.getString("link_eksternal"),
                String.valueOf(rs.getTimestamp("updated_at").toInstant()));
    };

    private final JdbcTemplate jdbc;

    public BeritaRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** Daftar tanpa kolom isi (ringan); limit &lt;= 0 berarti semua. */
    public List<Berita> findAll(int limit) {
        String sql = "SELECT " + COLUMNS_LIST
                + " FROM sireva.berita ORDER BY tanggal_terbit DESC, waktu_terbit DESC, id DESC";
        if (limit > 0) {
            return jdbc.query(sql + " LIMIT ?", ROW_MAPPER, limit);
        }
        return jdbc.query(sql, ROW_MAPPER);
    }

    public Optional<Berita> findById(long id) {
        return jdbc.query("SELECT " + COLUMNS_FULL + " FROM sireva.berita WHERE id = ?", ROW_MAPPER, id)
                .stream().findFirst();
    }

    public Berita insert(BeritaRequest r, LocalDate tanggal, LocalTime waktu, Long actorId) {
        return jdbc.queryForObject("""
                INSERT INTO sireva.berita
                    (judul, ringkasan, isi, gambar_url, tag, tanggal_terbit, waktu_terbit, link_eksternal, created_by)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING %s
                """.formatted(COLUMNS_FULL), ROW_MAPPER,
                r.judul(), r.ringkasan(), r.isi(), r.gambarUrl(), r.tag(), Date.valueOf(tanggal),
                Time.valueOf(waktu), r.linkEksternal(), actorId);
    }

    public Optional<Berita> update(long id, BeritaRequest r, LocalDate tanggal, LocalTime waktu) {
        return jdbc.query("""
                UPDATE sireva.berita
                SET judul = ?, ringkasan = ?, isi = ?, gambar_url = ?, tag = ?, tanggal_terbit = ?,
                    waktu_terbit = ?, link_eksternal = ?, updated_at = NOW()
                WHERE id = ? RETURNING %s
                """.formatted(COLUMNS_FULL), ROW_MAPPER,
                r.judul(), r.ringkasan(), r.isi(), r.gambarUrl(), r.tag(), Date.valueOf(tanggal),
                Time.valueOf(waktu), r.linkEksternal(), id).stream().findFirst();
    }

    public Optional<Berita> delete(long id) {
        return jdbc.query("DELETE FROM sireva.berita WHERE id = ? RETURNING " + COLUMNS_FULL, ROW_MAPPER, id)
                .stream().findFirst();
    }
}