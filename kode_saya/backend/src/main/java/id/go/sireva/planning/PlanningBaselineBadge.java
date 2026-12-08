package id.go.sireva.planning;

import java.math.BigDecimal;

/**
 * Badge tampilan baseline perencanaan. Nilai 0 adalah angka sah (bukan kosong).
 */
public enum PlanningBaselineBadge {
    belum_diisi,
    terisi_berdokumen,
    terisi_tanpa_dokumen;

    public static PlanningBaselineBadge from(BigDecimal nilai, String referensiUrl) {
        if (nilai == null) {
            return belum_diisi;
        }
        String url = referensiUrl == null ? "" : referensiUrl.trim();
        if (url.isEmpty()) {
            return terisi_tanpa_dokumen;
        }
        boolean https = url.regionMatches(true, 0, "https://", 0, 8);
        return https ? terisi_berdokumen : terisi_tanpa_dokumen;
    }
}