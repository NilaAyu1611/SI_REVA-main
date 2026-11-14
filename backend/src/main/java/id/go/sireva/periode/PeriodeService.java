package id.go.sireva.periode;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class PeriodeService {
    private final PeriodeRepository repository;

    public PeriodeService(PeriodeRepository repository) {
        this.repository = repository;
    }

    public List<Periode> find(Long id) {
        return id == null ? repository.findAll() : repository.findById(id);
    }

    public List<Periode> save(PeriodeRequest request) {
        validatePeriodeSpan(request);
        if (Boolean.TRUE.equals(request.isActive())) {
            repository.clearActiveFlag();
        }
        var saved = request.id() == null ? repository.create(request) : repository.update(request);
        return saved.map(List::of).orElseGet(List::of);
    }

    private static void validatePeriodeSpan(PeriodeRequest request) {
        if (request.tahunMulai() == null || request.tahunSelesai() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "tahun_mulai dan tahun_selesai wajib diisi.");
        }
        int span = request.tahunSelesai() - request.tahunMulai();
        if (span != 4) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Satu periode Renstra harus tepat 5 tahun (mis. 2025–2029).");
        }
    }

    public List<Periode> delete(Long id) {
        if (id == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "ID is required");
        }
        return repository.deleteById(id);
    }
}