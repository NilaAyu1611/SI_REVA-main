package id.go.sireva.berita;

import java.net.URI;
import java.net.URISyntaxException;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.regex.Pattern;
import java.util.Arrays;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class BeritaService {
    private static final int MAX_LIST = 200;
    private static final Pattern UPLOADED_GAMBAR_URL = Pattern.compile(
            "^/api/berita/gambar/files/[a-f0-9-]+\\.(png|jpe?g|webp|gif)$");

    private final BeritaRepository repository;

    public BeritaService(BeritaRepository repository) {
        this.repository = repository;
    }

    public List<Berita> findAll(Integer limit) {
        int safe = limit == null || limit <= 0 ? 0 : Math.min(limit, MAX_LIST);
        return repository.findAll(safe);
    }

    public Berita findById(long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Berita tidak ditemukan."));
    }

    public Berita create(BeritaRequest request, Long actorId) {
        BeritaRequest clean = normalize(request);
        return repository.insert(clean, parseTanggal(clean.tanggalTerbit()), parseWaktu(clean.waktuTerbit()), actorId);
    }

    public Berita update(long id, BeritaRequest request) {
        BeritaRequest clean = normalize(request);
        return repository.update(id, clean, parseTanggal(clean.tanggalTerbit()), parseWaktu(clean.waktuTerbit()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Berita tidak ditemukan."));
    }

    public Berita delete(long id) {
        return repository.delete(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Berita tidak ditemukan."));
    }

    private BeritaRequest normalize(BeritaRequest r) {
        if (r == null) {
            throw bad("Data berita wajib diisi.");
        }
        String judul = trimToNull(r.judul());
        if (judul == null) {
            throw bad("Judul berita wajib diisi.");
        }
        if (judul.length() > 255) {
            throw bad("Judul maksimal 255 karakter.");
        }
        String ringkasan = trimToNull(r.ringkasan());
        if (ringkasan == null) {
            throw bad("Ringkasan wajib diisi.");
        }
        if (ringkasan.length() > 500) {
            throw bad("Ringkasan maksimal 500 karakter.");
        }
        String isi = trimToNull(r.isi());
        if (isi == null) {
            throw bad("Isi berita wajib diisi.");
        }
        return new BeritaRequest(
                judul,
                ringkasan,
                isi,
                validateOptionalGambarUrl(r.gambarUrl()),
                normalizeTag(r.tag()),
                trimToNull(r.tanggalTerbit()),
                trimToNull(r.waktuTerbit()),
                validateOptionalLink(r.linkEksternal(), "Link berita eksternal"));
    }

    /** Tag dipisah koma; dirapikan, tanpa duplikat, total maksimal 255 karakter. */
    static String normalizeTag(String raw) {
        String t = trimToNull(raw);
        if (t == null) {
            return null;
        }
        Set<String> unique = new LinkedHashSet<>();
        Arrays.stream(t.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .forEach(unique::add);
        if (unique.isEmpty()) {
            return null;
        }
        String joined = unique.stream().collect(Collectors.joining(", "));
        if (joined.length() > 255) {
            throw bad("Tag terlalu panjang (maksimal 255 karakter).");
        }
        return joined;
    }

    /** Cover: unggah internal (/api/berita/gambar/...) atau link http/https eksternal. */
    static String validateOptionalGambarUrl(String raw) {
        String link = trimToNull(raw);
        if (link == null) {
            return null;
        }
        if (link.length() > 2048) {
            throw bad("Link gambar terlalu panjang (maksimal 2048 karakter).");
        }
        if (UPLOADED_GAMBAR_URL.matcher(link).matches()) {
            return link;
        }
        return validateOptionalLink(link, "Link gambar");
    }

    /** Opsional; jika diisi hanya http/https (mencegah javascript: dan skema lain). */
    static String validateOptionalLink(String raw, String label) {
        String link = trimToNull(raw);
        if (link == null) {
            return null;
        }
        if (link.length() > 2048) {
            throw bad(label + " terlalu panjang (maksimal 2048 karakter).");
        }
        try {
            URI uri = new URI(link);
            String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase(Locale.ROOT);
            if ((!scheme.equals("http") && !scheme.equals("https")) || uri.getHost() == null) {
                throw bad(label + " harus diawali http:// atau https:// dan berisi alamat yang valid.");
            }
        } catch (URISyntaxException ex) {
            throw bad("Format " + label.toLowerCase(Locale.ROOT) + " tidak valid.");
        }
        return link;
    }

    private static LocalDate parseTanggal(String value) {
        if (value == null) {
            return LocalDate.now();
        }
        try {
            return LocalDate.parse(value);
        } catch (DateTimeParseException ex) {
            throw bad("Format tanggal tayang tidak valid (gunakan yyyy-MM-dd).");
        }
    }

    /** Jam tayang (WIB); kosong = jam saat simpan. */
    private static LocalTime parseWaktu(String value) {
        if (value == null) {
            return LocalTime.now();
        }
        String t = value.trim();
        if (t.isEmpty()) {
            return LocalTime.now();
        }
        try {
            if (t.length() <= 5) {
                return LocalTime.parse(t, DateTimeFormatter.ofPattern("H:mm"));
            }
            return LocalTime.parse(t);
        } catch (DateTimeParseException ex) {
            throw bad("Format jam tayang tidak valid (gunakan HH:mm).");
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
