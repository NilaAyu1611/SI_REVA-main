package id.go.sireva.pemantauan;

import java.time.Year;

import org.springframework.stereotype.Component;

import id.go.sireva.periode.PeriodeRepository;

/** Rentang tahun Renstra — mengikuti periode aktif di database (bukan konstanta tetap). */
@Component
public class RenstraYears {
    private static final int FALLBACK_MIN = 2025;
    private static final int FALLBACK_MAX = 2029;

    private static volatile RenstraYears instance;

    private final PeriodeRepository periodeRepository;

    public RenstraYears(PeriodeRepository periodeRepository) {
        this.periodeRepository = periodeRepository;
        instance = this;
    }

    public int min() {
        return periodeRepository.findActive()
                .map(p -> p.tahunMulai() != null ? p.tahunMulai() : FALLBACK_MIN)
                .orElse(FALLBACK_MIN);
    }

    public int max() {
        return periodeRepository.findActive()
                .map(p -> p.tahunSelesai() != null ? p.tahunSelesai() : FALLBACK_MAX)
                .orElse(FALLBACK_MAX);
    }

    public int clampYear(Integer tahun) {
        int y = tahun == null ? Year.now().getValue() : tahun;
        int lo = min();
        int hi = max();
        if (y < lo) {
            return lo;
        }
        if (y > hi) {
            return hi;
        }
        return y;
    }

    /** API statis untuk repository yang memanggil clamp saat build SQL. */
    public static int clamp(Integer tahun) {
        RenstraYears scope = instance;
        if (scope != null) {
            return scope.clampYear(tahun);
        }
        return legacyClamp(tahun);
    }

    public static int getMin() {
        RenstraYears scope = instance;
        return scope != null ? scope.min() : FALLBACK_MIN;
    }

    public static int getMax() {
        RenstraYears scope = instance;
        return scope != null ? scope.max() : FALLBACK_MAX;
    }

    private static int legacyClamp(Integer tahun) {
        int y = tahun == null ? Year.now().getValue() : tahun;
        if (y < FALLBACK_MIN) {
            return FALLBACK_MIN;
        }
        if (y > FALLBACK_MAX) {
            return FALLBACK_MAX;
        }
        return y;
    }
}