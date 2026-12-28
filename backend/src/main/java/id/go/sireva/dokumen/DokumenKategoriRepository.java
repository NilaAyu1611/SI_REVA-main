package id.go.sireva.dokumen;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.Optional;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

@Repository
public class DokumenKategoriRepository {
    private static final String COLS = "id, nama, urutan, warna, aktif";

    private final JdbcTemplate jdbc;

    public DokumenKategoriRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    private static final RowMapper<DokumenKategori> ROW = (rs, rowNum) -> map(rs);

    private static DokumenKategori map(ResultSet rs) throws SQLException {
        return new DokumenKategori(
                rs.getLong("id"),
                rs.getString("nama"),
                rs.getInt("urutan"),
                rs.getString("warna"),
                rs.getBoolean("aktif"));
    }

    public List<DokumenKategori> findAllOrdered() {
        return jdbc.query(
                "SELECT " + COLS + " FROM sireva.dokumen_kategori ORDER BY urutan ASC, nama ASC",
                ROW);
    }

    public int nextUrutanSlot() {
        Integer max = jdbc.queryForObject(
                "SELECT COALESCE(MAX(urutan), 0) FROM sireva.dokumen_kategori",
                Integer.class);
        return (max == null ? 0 : max) + 10;
    }

    public List<DokumenKategori> findAllAktifOrdered() {
        return jdbc.query(
                "SELECT " + COLS
                        + " FROM sireva.dokumen_kategori WHERE aktif = TRUE ORDER BY urutan ASC, nama ASC",
                ROW);
    }

    public Optional<DokumenKategori> findByNama(String nama) {
        List<DokumenKategori> list = jdbc.query(
                "SELECT " + COLS + " FROM sireva.dokumen_kategori WHERE LOWER(TRIM(nama)) = LOWER(TRIM(?))",
                ROW,
                nama);
        return list.stream().findFirst();
    }

    public Optional<DokumenKategori> findById(long id) {
        List<DokumenKategori> list = jdbc.query(
                "SELECT " + COLS + " FROM sireva.dokumen_kategori WHERE id = ?",
                ROW,
                id);
        return list.stream().findFirst();
    }

    public boolean isNamaTakenByOther(long id, String nama) {
        List<Integer> hits = jdbc.query(
                "SELECT 1 FROM sireva.dokumen_kategori WHERE LOWER(TRIM(nama)) = LOWER(TRIM(?)) AND id <> ? LIMIT 1",
                (rs, rowNum) -> rs.getInt(1),
                nama,
                id);
        return !hits.isEmpty();
    }

    public long countDokumenByKategoriNama(String nama) {
        Long n = jdbc.queryForObject(
                "SELECT COUNT(*) FROM sireva.dokumen WHERE TRIM(kategori) = TRIM(?)",
                Long.class,
                nama);
        return n == null ? 0 : n;
    }

    public DokumenKategori insert(String nama, int urutan, String warna, boolean aktif) {
        return jdbc.queryForObject(
                """
                        INSERT INTO sireva.dokumen_kategori (nama, urutan, warna, aktif)
                        VALUES (?, ?, ?, ?)
                        RETURNING id, nama, urutan, warna, aktif
                        """,
                ROW,
                nama,
                urutan,
                warna,
                aktif);
    }

    public Optional<DokumenKategori> update(long id, String nama, int urutan, String warna, boolean aktif) {
        List<DokumenKategori> list = jdbc.query(
                """
                        UPDATE sireva.dokumen_kategori
                        SET nama = ?, urutan = ?, warna = ?, aktif = ?, updated_at = NOW()
                        WHERE id = ?
                        RETURNING id, nama, urutan, warna, aktif
                        """,
                ROW,
                nama,
                urutan,
                warna,
                aktif,
                id);
        return list.stream().findFirst();
    }

    public Optional<DokumenKategori> delete(long id) {
        List<DokumenKategori> list = jdbc.query(
                "DELETE FROM sireva.dokumen_kategori WHERE id = ? RETURNING id, nama, urutan, warna, aktif",
                ROW,
                id);
        return list.stream().findFirst();
    }

    public int renameDokumenKategori(String oldNama, String newNama) {
        return jdbc.update(
                "UPDATE sireva.dokumen SET kategori = ?, updated_at = NOW() WHERE TRIM(kategori) = TRIM(?)",
                newNama,
                oldNama);
    }
}