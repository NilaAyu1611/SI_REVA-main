package id.go.sireva.dokumen;

public record DokumenRequest(
        String judul,
        String kategori,
        String nomor,
        String tanggalTerbit,
        String deskripsi,
        String linkUrl) {}
