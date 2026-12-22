package id.go.sireva.dokumen;

public record Dokumen(
        Long id,
        String judul,
        String kategori,
        String nomor,
        String tanggalTerbit,
        String tahun,
        String deskripsi,
        String linkUrl,
        String updatedAt) {}
