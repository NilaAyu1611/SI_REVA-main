package id.go.sireva.dokumen;

import java.net.URI;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.Locale;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class DokumenService {
    private final DokumenRepository repository;
    private final DokumenKategoriService kategoriService;

    public DokumenService(DokumenRepository repository, DokumenKategoriService kategoriService) {
        this.repository = repository;
        this.kategoriService = kategoriService;
    }

    public List<Dokumen> findAll() {
        return repository.findAll();
    }

    public Dokumen create(DokumenRequest request, Long actorId) {
        DokumenRequest clean = normalize(request);
        return repository.insert(clean, parseTanggal(clean.tanggalTerbit()), actorId);
    }

    public Dokumen update(long id, DokumenRequest request) {
        DokumenRequest clean = normalize(request);
        return repository.update(id, clean, parseTanggal(clean.tanggalTerbit()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Dokumen tidak ditemukan."));
    }

    public Dokumen delete(long id) {
        return repository.delete(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Dokumen tidak ditemukan."));
    }

    private DokumenRequest normalize(DokumenRequest r) {
        if (r == null) {
            throw bad("Data dokumen wajib diisi.");
        }
        String judul = trimToNull(r.judul());
        if (judul == null) {
            throw bad("Judul dokumen wajib diisi.");
        }
        if (judul.length() > 255) {
            throw bad("Judul maksimal 255 karakter.");
        }
        String kategori = trimToNull(r.kategori());
        if (kategori == null) {
            throw bad("Kategori wajib dipilih.");
        }
        kategoriService.requireActiveKategoriNama(kategori);
        String nomor = trimToNull(r.nomor());
        if (nomor != null && nomor.length() > 120) {
            throw bad("Nomor dokumen maksimal 120 karakter.");
        }
        return new DokumenRequest(judul, kategori, nomor, trimToNull(r.tanggalTerbit()),
                trimToNull(r.deskripsi()), validateLink(r.linkUrl()));
    }

    /** Hanya http/https supaya link tidak bisa berisi javascript: atau skema berbahaya lain. */
    static String validateLink(String raw) {
        String link = trimToNull(raw);
        if (link == null) {
            throw bad("Link dokumen wajib diisi.");
        }
        if (link.length() > 2048) {
            throw bad("Link dokumen terlalu panjang (maksimal 2048 karakter).");
        }
        try {
            URI uri = new URI(link);
            String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase(Locale.ROOT);
            if ((!scheme.equals("http") && !scheme.equals("https")) || uri.getHost() == null) {
                throw bad("Link harus diawali http:// atau https:// dan berisi alamat yang valid.");
            }
        } catch (java.net.URISyntaxException ex) {
            throw bad("Format link tidak valid.");
        }
        return link;
    }

    private static LocalDate parseTanggal(String value) {
        if (value == null) {
            return null;
        }
        try {
            return LocalDate.parse(value);
        } catch (DateTimeParseException ex) {
            throw bad("Format tanggal terbit tidak valid (gunakan yyyy-MM-dd).");
        }
    }

    private static String trimToNull(String s) {
        if (s == null) {
            return null;
        }
        String t = s.trim();
        return t.isEmpty() ? null : t;
    }

    private static ResponseStatusException bad(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
