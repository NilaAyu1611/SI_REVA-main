package id.go.sireva.dokumen;

public record DokumenKategori(
        long id,
        String nama,
        int urutan,
        String warna,
        boolean aktif) {
}