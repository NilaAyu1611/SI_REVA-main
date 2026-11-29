package id.go.sireva.pemantauantwkalender;

import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class PemantauanTwKalenderService {

    private final PemantauanTwKalenderRepository repository;

    public PemantauanTwKalenderService(PemantauanTwKalenderRepository repository) {
        this.repository = repository;
    }

    public PemantauanTwKalenderResponse findByTahun(int tahun) {
        return repository.findByTahun(tahun).orElseGet(() -> new PemantauanTwKalenderResponse(tahun, defaultWindows(tahun)));
    }

    public PemantauanTwKalenderResponse save(PemantauanTwKalenderRequest request) {
        if (request.tahun() < 2000 || request.tahun() > 2100) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tahun tidak valid.");
        }
        if (request.windows() == null || request.windows().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "windows wajib diisi.");
        }
        return repository.upsert(request);
    }

    /** Pola standar: pengisian setelah kuartal; TW IV tahun laporan berikutnya; revisi via verifikator. */
    private static Map<String, PemantauanTwKalenderRequest.TwWindowPayload> defaultWindows(int y) {
        int ny = y + 1;
        int febLast = java.time.YearMonth.of(ny, 2).lengthOfMonth();
        Map<String, PemantauanTwKalenderRequest.TwWindowPayload> m = new LinkedHashMap<>();
        m.put("I", new PemantauanTwKalenderRequest.TwWindowPayload(1, 3, y + "-04-01", y + "-04-30", null));
        m.put("II", new PemantauanTwKalenderRequest.TwWindowPayload(4, 6, y + "-07-01", y + "-07-31", null));
        m.put("III", new PemantauanTwKalenderRequest.TwWindowPayload(7, 9, y + "-10-01", y + "-10-31", null));
        m.put("IV", new PemantauanTwKalenderRequest.TwWindowPayload(10, 12,
                ny + "-01-02", ny + "-02-" + String.format("%02d", febLast), null));
        return m;
    }
}