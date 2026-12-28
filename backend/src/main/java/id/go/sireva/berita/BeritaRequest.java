package id.go.sireva.berita;

public record BeritaRequest(
        String judul,
        String ringkasan,
        String isi,
        String gambarUrl,
        String tag,
        String tanggalTerbit,
        String waktuTerbit,
        String linkEksternal) {}
