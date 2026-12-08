package id.go.sireva.dashboard;

import java.math.BigDecimal;
import java.math.RoundingMode;

public final class CapaianPct {
    private CapaianPct() {
    }

    public static double pctAgainstTarget(double target, double realisasi) {
        if (target <= 0) {
            return 0;
        }
        if (realisasi <= 0) {
            return 0;
        }
        double raw = realisasi / target * 100;
        return BigDecimal.valueOf(raw).setScale(1, RoundingMode.HALF_UP).doubleValue();
    }

    public static boolean isTercapai(double capaianPct) {
        return capaianPct >= 100;
    }

    public static String formatPctLabel(double capaianPct) {
        if (!Double.isFinite(capaianPct) || capaianPct <= 0) {
            return "0%";
        }
        return String.format(java.util.Locale.ROOT, "%.1f%%", capaianPct);
    }
}