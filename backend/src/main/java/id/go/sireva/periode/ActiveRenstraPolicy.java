package id.go.sireva.periode;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

/** Menulis PK / laporan / pemantauan hanya pada periode Renstra yang ditandai aktif di server. */
@Service
public class ActiveRenstraPolicy {
    private final PeriodeRepository periodeRepository;

    public ActiveRenstraPolicy(PeriodeRepository periodeRepository) {
        this.periodeRepository = periodeRepository;
    }

    public Periode requireActivePeriode() {
        return periodeRepository.findActive().orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT,
                "Belum ada periode Renstra aktif — atur di menu Kelola periode."));
    }

    public void assertYearWritable(int tahun) {
        Periode active = requireActivePeriode();
        int min = active.tahunMulai() != null ? active.tahunMulai() : tahun;
        int max = active.tahunSelesai() != null ? active.tahunSelesai() : tahun;
        if (tahun < min || tahun > max) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Perubahan data hanya diizinkan pada periode Renstra aktif ("
                            + min + "–" + max + "). Tahun " + tahun + " berada di luar periode operasional.");
        }
    }

    public void assertPeriodeWritable(long periodeId) {
        long activeId = requireActivePeriode().id();
        if (periodeId != activeId) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Perubahan data hanya diizinkan pada periode Renstra aktif.");
        }
    }
}