package id.go.sireva.dokumen;

import java.sql.Date;
import java.util.List;
import java.util.Optional;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

@Repository
public class DokumenRepository {
    private static final String COLUMNS =
            "id, judul, kategori, nomor, tanggal_terbit, tahun::text AS tahun, deskripsi, link_url, updated_at";
    private static final RowMapper<Dokumen> ROW_MAPPER = (rs, i) -> {
        Date tanggal = rs.getDate("tanggal_terbit");
        return new Dokumen(
                rs.getLong("id"),
                rs.getString("judul"),
                rs.getString("kategori"),
                rs.getString("nomor"),
                tanggal == null ? null : tanggal.toLocalDate().toString(),
                rs.getString("tahun"),
                rs.getString("deskripsi"),
                rs.getString("link_url"),
                String.valueOf(rs.getTimestamp("updated_at").toInstant()));
    };

    private final JdbcTemplate jdbc;

    public DokumenRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<Dokumen> findAll() {
        return jdbc.query("""
                SELECT %s
                FROM sireva.dokumen
                ORDER BY
                  COALESCE(
                    tanggal_terbit,
                    CASE WHEN tahun IS NOT NULL THEN make_date(tahun::integer, 12, 31) END
                  ) DESC NULLS LAST,
                  id DESC
                """.formatted(COLUMNS), ROW_MAPPER);
    }

    public Optional<Dokumen> findById(long id) {
        return jdbc.query("SELECT " + COLUMNS + " FROM sireva.dokumen WHERE id = ?", ROW_MAPPER, id)
                .stream().findFirst();
    }

    public Dokumen insert(DokumenRequest r, java.time.LocalDate tanggal, Long actorId) {
        return jdbc.queryForObject("""
                INSERT INTO sireva.dokumen (judul, kategori, nomor, tanggal_terbit, deskripsi, link_url, created_by)
                VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING %s
                """.formatted(COLUMNS), ROW_MAPPER,
                r.judul(), r.kategori(), r.nomor(), tanggal == null ? null : Date.valueOf(tanggal),
                r.deskripsi(), r.linkUrl(), actorId);
    }

    public Optional<Dokumen> update(long id, DokumenRequest r, java.time.LocalDate tanggal) {
        return jdbc.query("""
                UPDATE sireva.dokumen
                SET judul = ?, kategori = ?, nomor = ?, tanggal_terbit = ?, deskripsi = ?, link_url = ?,
                    updated_at = NOW()
                WHERE id = ? RETURNING %s
                """.formatted(COLUMNS), ROW_MAPPER,
                r.judul(), r.kategori(), r.nomor(), tanggal == null ? null : Date.valueOf(tanggal),
                r.deskripsi(), r.linkUrl(), id).stream().findFirst();
    }

    public Optional<Dokumen> delete(long id) {
        return jdbc.query("DELETE FROM sireva.dokumen WHERE id = ? RETURNING " + COLUMNS, ROW_MAPPER, id)
                .stream().findFirst();
    }
}
