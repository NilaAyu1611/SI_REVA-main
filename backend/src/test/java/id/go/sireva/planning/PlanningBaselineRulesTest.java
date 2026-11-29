package id.go.sireva.planning;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.math.BigDecimal;

import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

class PlanningBaselineRulesTest {

    @Test
    void kosongMenjadiNull() {
        var parsed = PlanningBaselineRules.parseAndValidate("", null, null, "manual_unit", false, null);
        assertNull(parsed.nilai());
        assertNull(parsed.tahun());
        assertNull(parsed.referensiUrl());
    }

    @Test
    void nilaiNolSah() {
        var parsed = PlanningBaselineRules.parseAndValidate(
                "0", 2025, "https://contoh.go.id/doc", "manual_unit", false, null);
        assertEquals(0, parsed.nilai().compareTo(BigDecimal.ZERO));
        assertEquals(PlanningBaselineBadge.terisi_berdokumen,
                PlanningBaselineBadge.from(parsed.nilai(), parsed.referensiUrl()));
    }

    @Test
    void stripDitolak() {
        assertThrows(ResponseStatusException.class, () ->
                PlanningBaselineRules.parseAndValidate("-", 2025, "https://x", "manual_unit", false, null));
    }

    @Test
    void isiTanpaLinkDitolak() {
        assertThrows(ResponseStatusException.class, () ->
                PlanningBaselineRules.parseAndValidate("10", 2025, "", "manual_unit", false, null));
    }

    @Test
    void drafBolehNilaiTanpaLink() {
        var parsed = PlanningBaselineRules.parseAndValidate(
                "10", 2025, "", "manual_unit", false, null, false);
        assertEquals(0, parsed.nilai().compareTo(BigDecimal.TEN));
        assertNull(parsed.referensiUrl());
    }

    @Test
    void adminTanpaAlasanDitolak() {
        assertThrows(ResponseStatusException.class, () ->
                PlanningBaselineRules.parseAndValidate(
                        "10", 2025, "https://x", "manual_admin", true, "pendek"));
    }

    @Test
    void badgeBelumDiisiPakaiNullBukanKosong() {
        assertEquals(PlanningBaselineBadge.belum_diisi, PlanningBaselineBadge.from(null, ""));
        assertEquals(PlanningBaselineBadge.terisi_tanpa_dokumen,
                PlanningBaselineBadge.from(BigDecimal.TEN, "http://tanpa-s"));
    }
}