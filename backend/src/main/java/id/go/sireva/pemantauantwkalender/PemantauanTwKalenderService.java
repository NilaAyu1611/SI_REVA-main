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
        return repository.findByTahun(tahun).orElseGet(() -> new PemantauanTwKalenderResponse(tahun, defaultWindows()));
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

    private static Map<String, PemantauanTwKalenderRequest.TwWindowPayload> defaultWindows() {
        Map<String, PemantauanTwKalenderRequest.TwWindowPayload> m = new LinkedHashMap<>();
        m.put("I", new PemantauanTwKalenderRequest.TwWindowPayload(1, 3, 1, 1, 3, 31));
        m.put("II", new PemantauanTwKalenderRequest.TwWindowPayload(4, 6, 4, 1, 6, 30));
        m.put("III", new PemantauanTwKalenderRequest.TwWindowPayload(7, 9, 7, 1, 9, 30));
        m.put("IV", new PemantauanTwKalenderRequest.TwWindowPayload(10, 12, 10, 1, 12, 31));
        return m;
    }
}