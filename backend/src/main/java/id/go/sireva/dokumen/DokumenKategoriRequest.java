package id.go.sireva.dokumen;

public record DokumenKategoriRequest(
        String nama,
        Integer urutan,
        String warna,
        Boolean aktif) {
}