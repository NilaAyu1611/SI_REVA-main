package id.go.sireva.common;

import java.util.LinkedHashMap;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.server.ResponseStatusException;


@RestControllerAdvice
public class ApiExceptionHandler {
    private static final Logger LOGGER = LoggerFactory.getLogger(ApiExceptionHandler.class);

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, Object>> handleStatus(ResponseStatusException exception) {
        return body(HttpStatus.valueOf(exception.getStatusCode().value()), exception.getReason());
    }

    @ExceptionHandler(DataAccessException.class)
    public ResponseEntity<Map<String, Object>> handleDataAccess(DataAccessException exception) {
        LOGGER.error("Database access failed", exception);
        String detail = fullMessageChain(exception).toLowerCase();
        if (detail.contains("notifications") && detail.contains("does not exist")) {
            return body(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Tabel notifikasi belum ada. Jalankan npm run db:apply-notifications lalu restart backend.");
        }
        if (detail.contains("pemantauan_tw_kalender") && detail.contains("does not exist")) {
            return body(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Tabel kalender triwulan belum ada. Jalankan npm run db:apply-pemantauan-tw-kalender lalu restart backend.");
        }
        if (detail.contains("baseline_link_referensi") && detail.contains("does not exist")) {
            return body(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Kolom link baseline PK belum ada. Jalankan npm run db:apply-pk-baseline-link lalu restart backend.");
        }
        if (detail.contains("multiple assignments to same column")) {
            return body(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Gagal memperbarui instansi terkait (konflik field API). Restart backend setelah "
                            + "npm run backend:build — jika masih gagal, laporkan ke admin.");
        }
        if (detail.contains("instansi_terkait")
                && (detail.contains("indikator_strategis") || detail.contains("indikator_program"))
                && detail.contains("does not exist")) {
            return body(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Kolom instansi terkait pada indikator belum ada. Jalankan "
                            + "node database/apply-indikator-instansi-terkait.mjs lalu npm run backend:build && npm run backend.");
        }
        if (detail.contains("max clients reached") || detail.contains("emaxconnsession")) {
            return body(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Koneksi database Supabase penuh (batas pooler session). Tutup koneksi lain, pastikan hanya satu backend "
                            + "(npm run backend:stop lalu npm run backend), atau gunakan DATABASE_URL port 6543 (transaction pooler).");
        }
        return body(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "Database tidak siap. Pastikan PostgreSQL jalan, jalankan npm run db:migrate, "
                        + "npm run db:apply-notifications, npm run db:apply-pk-baseline-link, npm run db:seed-dev, lalu restart backend.");
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Map<String, Object>> handleIntegrity(DataIntegrityViolationException exception) {
        String detail = fullMessageChain(exception);
        LOGGER.warn("Data integrity violation: {}", detail);
        return body(HttpStatus.CONFLICT, humanizeIntegrityMessage(detail));
    }

    private static String fullMessageChain(Throwable exception) {
        StringBuilder chain = new StringBuilder();
        for (Throwable current = exception; current != null; current = current.getCause()) {
            if (current.getMessage() != null && !current.getMessage().isBlank()) {
                if (chain.length() > 0) {
                    chain.append(' ');
                }
                chain.append(current.getMessage());
            }
        }
        return chain.toString();
    }

    private static String humanizeIntegrityMessage(String detail) {
        if (detail == null || detail.isBlank()) {
            return "Data tidak valid atau masih digunakan oleh data lain.";
        }
        String lower = detail.toLowerCase();
        if (lower.contains("sasaran_strategis_tahun_nomor_urut")) {
            return "Nomor urut internal sasaran bentrok (biasanya data uji lama). "
                    + "Coba simpan lagi — sistem akan memilih slot kosong; "
                    + "jika masih gagal, minta admin bersihkan baris SS soft-delete di database.";
        }
        if (lower.contains("sasaran_strategis_tahun_kode_ss")
                || (lower.contains("kode_ss") && lower.contains("already exists"))) {
            return "Kode SS.03 (atau kode yang sama) masih ada di database, termasuk data yang pernah dihapus (soft-delete). "
                    + "Hapus permanen sasaran uji di menu master, atau gunakan menu Edit pada kode tersebut.";
        }
        if (lower.contains("indikator_id") && lower.contains("target")) {
            return "Target indikator bentrok. Muat ulang halaman lalu simpan lagi.";
        }
        if (lower.contains("foreign key") || lower.contains("violates foreign key")) {
            return "Data masih terhubung ke record lain. Hapus atau pindahkan data turunan terlebih dahulu.";
        }
        if (lower.contains("indikator_kinerja_sk_id_kode_iku")
                || lower.contains("indikator_kinerja_sk_id_nomor_urut")) {
            return "Indikator kegiatan (SK.xx.xx) bentrok dengan data lama. Muat ulang halaman; "
                    + "jika percobaan simpan sebelumnya gagal, hapus baris indikator kosong dari daftar master lalu coba lagi.";
        }
        if (lower.contains("sasaran_program_ss_id_kode_sp")
                || lower.contains("sasaran_program_ss_id_nomor_urut")) {
            return "Sasaran program bentrok dengan data lama (termasuk yang pernah dihapus). "
                    + "Muat ulang halaman lalu simpan lagi; sistem akan memilih nomor SP berikutnya.";
        }
        if (lower.contains("periode_pkey")) {
            return "Penomoran periode di database tidak sinkron (biasanya setelah data diimpor manual). "
                    + "Restart backend setelah npm run db:migrate, lalu tambah periode lagi.";
        }
        if (lower.contains("periode") && lower.contains("tahun_mulai")) {
            return "Periode dengan tahun mulai yang sama sudah ada. Ubah rentang atau gunakan menu Edit.";
        }
        if (lower.contains("unique") || lower.contains("duplicate key")) {
            if (lower.contains("periode_tahun_mulai")
                    || (lower.contains("periode") && lower.contains("tahun_mulai") && !lower.contains("periode_pkey"))) {
                return "Periode dengan tahun mulai yang sama sudah ada. Ubah rentang atau gunakan menu Edit.";
            }
            if (lower.contains("periode") || lower.contains("tahun_selesai")) {
                return "Periode Renstra ini sudah terdaftar atau rentang tahun bentrok. "
                        + "Periksa daftar periode; periode lama tidak perlu dihapus.";
            }
            return "Data duplikat: kode atau kombinasi field sudah ada. Periksa kode SS/IKSS atau gunakan Edit.";
        }
        return "Data tidak valid atau masih digunakan oleh data lain.";
    }

    private ResponseEntity<Map<String, Object>> body(HttpStatus status, String message) {
        String text = message == null ? status.getReasonPhrase() : message;
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("statusCode", status.value());
        body.put("statusMessage", text);
        body.put("message", text);
        return ResponseEntity.status(status).body(body);
    }
}
