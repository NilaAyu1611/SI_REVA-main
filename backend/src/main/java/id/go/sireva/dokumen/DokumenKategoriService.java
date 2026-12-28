package id.go.sireva.dokumen;

import java.util.List;
import java.util.Locale;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class DokumenKategoriService {
    static final Set<String> WARNA = Set.of(
            "indigo", "emerald", "amber", "violet", "rose", "blue", "slate", "cyan", "orange");

    private final DokumenKategoriRepository repository;

    public DokumenKategoriService(DokumenKategoriRepository repository) {
        this.repository = repository;
    }

    public List<DokumenKategori> listForPublic() {
        return repository.findAllAktifOrdered();
    }

    public List<DokumenKategori> listAllAdmin() {
        return repository.findAllOrdered();
    }

    public DokumenKategori create(DokumenKategoriRequest request) {
        Normalized n = normalize(request, true);
        if (repository.findByNama(n.nama()).isPresent()) {
            throw bad("Kategori dengan nama tersebut sudah ada.");
        }
        int urutan = n.urutan() > 0 ? n.urutan() : repository.nextUrutanSlot();
        return repository.insert(n.nama(), urutan, n.warna(), n.aktif());
    }

    public DokumenKategori update(long id, DokumenKategoriRequest request) {
        DokumenKategori existing = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Kategori tidak ditemukan."));
        Normalized n = normalize(request, false);
        if (repository.isNamaTakenByOther(id, n.nama())) {
            throw bad("Kategori dengan nama tersebut sudah ada.");
        }
        String oldNama = existing.nama();
        int urutan = n.urutan() > 0 ? n.urutan() : existing.urutan();
        DokumenKategori updated = repository.update(id, n.nama(), urutan, n.warna(), n.aktif())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Kategori tidak ditemukan."));
        if (!oldNama.equals(n.nama())) {
            repository.renameDokumenKategori(oldNama, n.nama());
        }
        return updated;
    }

    public DokumenKategori delete(long id) {
        DokumenKategori existing = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Kategori tidak ditemukan."));
        long used = repository.countDokumenByKategoriNama(existing.nama());
        if (used > 0) {
            throw bad("Kategori masih dipakai " + used + " dokumen. Nonaktifkan atau ubah kategori dokumen terlebih dahulu.");
        }
        return repository.delete(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Kategori tidak ditemukan."));
    }

    public void requireActiveKategoriNama(String nama) {
        DokumenKategori k = repository.findByNama(nama)
                .orElseThrow(() -> bad("Kategori tidak terdaftar. Tambahkan lewat Kelola kategori."));
        if (!k.aktif()) {
            throw bad("Kategori tidak aktif. Pilih kategori lain atau aktifkan di Kelola kategori.");
        }
    }

    private record Normalized(String nama, int urutan, String warna, boolean aktif) {
    }

    private Normalized normalize(DokumenKategoriRequest r, boolean defaultsAktif) {
        if (r == null) {
            throw bad("Data kategori wajib diisi.");
        }
        String nama = trimToNull(r.nama());
        if (nama == null) {
            throw bad("Nama kategori wajib diisi.");
        }
        if (nama.length() > 80) {
            throw bad("Nama kategori maksimal 80 karakter.");
        }
        int urutan = r.urutan() == null ? 0 : r.urutan();
        if (urutan < 0 || urutan > 9999) {
            throw bad("Urutan tidak valid.");
        }
        String warna = trimToNull(r.warna());
        if (warna == null) {
            warna = "slate";
        }
        warna = warna.toLowerCase(Locale.ROOT);
        if (!WARNA.contains(warna)) {
            throw bad("Warna badge tidak valid.");
        }
        boolean aktif = r.aktif() == null ? defaultsAktif : r.aktif();
        return new Normalized(nama, urutan, warna, aktif);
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