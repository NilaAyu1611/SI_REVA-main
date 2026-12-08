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
        validateNoOverlap(request);
        if (Boolean.TRUE.equals(request.isActive())) {
            repository.clearActiveFlag();
        }
        boolean isCreate = request.id() == null;
        var saved = isCreate ? repository.create(request) : repository.update(request);
        saved.ifPresent(p -> {
            if (isCreate && p.id() != null && p.tahunMulai() != null && p.tahunSelesai() != null) {
                repository.seedTahunRowsForPeriode(p.id(), p.tahunMulai(), p.tahunSelesai());
            }
        });
        return saved.map(List::of).orElseGet(List::of);
    }

    private void validateNoOverlap(PeriodeRequest request) {
        int start = request.tahunMulai();
        int end = request.tahunSelesai();
        if (repository.hasOverlappingSpan(start, end, request.id())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Rentang tahun bentrok dengan periode Renstra yang sudah ada. "
                            + "Periode baru harus 5 tahun berturut-tanpa tumpang tindih "
                            + "(mis. setelah 2025–2029 gunakan 2030–2034).");
        }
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

    public List<Periode> setDefaultTahunFilter(DefaultTahunFilterRequest request) {
        if (request.tahun() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "tahun wajib diisi.");
        }
        var target = request.periodeId() != null
                ? repository.findById(request.periodeId()).stream().findFirst()
                : repository.findActive();
        var periode = target.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                "Periode tidak ditemukan."));
        int tahun = request.tahun();
        Integer mulai = periode.tahunMulai();
        Integer selesai = periode.tahunSelesai();
        if (mulai == null || selesai == null || tahun < mulai || tahun > selesai) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Tahun harus dalam rentang periode (" + mulai + "–" + selesai + ").");
        }
        long id = periode.id() != null ? periode.id() : 0L;
        return repository.updateDefaultTahunFilter(id, tahun).map(List::of).orElseGet(List::of);
    }
}