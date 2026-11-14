package id.go.sireva.pemantauan;

import java.time.Year;

/** Tahun Renstra 2025–2029 — dipakai pemantauan & target master. */
public final class RenstraYears {
    public static final int MIN = 2025;
    public static final int MAX = 2029;

    private RenstraYears() {
    }

    public static int clamp(Integer tahun) {
        int y = tahun == null ? Year.now().getValue() : tahun;
        if (y < MIN) {
            return MIN;
        }
        if (y > MAX) {
            return MAX;
        }
        return y;
    }
}
