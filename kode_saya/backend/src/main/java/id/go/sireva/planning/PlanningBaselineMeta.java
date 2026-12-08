package id.go.sireva.planning;

import java.math.BigDecimal;

/** Kolom baseline pada baris usulan PK. */
public record PlanningBaselineMeta(
        BigDecimal nilai,
        Integer tahun,
        String sumber,
        String referensiUrl,
        Long diisiOleh) {

    public static PlanningBaselineMeta empty() {
        return new PlanningBaselineMeta(null, null, null, null, null);
    }

    /** Sinkronkan juga kolom legacy baseline_link_referensi. */
    public String legacyLinkReferensi() {
        if (referensiUrl == null || referensiUrl.isBlank()) {
            return "";
        }
        return referensiUrl.trim();
    }
}