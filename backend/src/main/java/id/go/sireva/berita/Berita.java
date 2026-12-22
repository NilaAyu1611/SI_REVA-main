package id.go.sireva.berita;

public record Berita(
        Long id,
        String judul,
        String ringkasan,
        String isi,
        String gambarUrl,
        String tag,
        String tanggalTerbit,
        String linkEksternal,
        String updatedAt) {}
