package id.go.sireva.kinerjalevellaporan;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.util.List;
import com.fasterxml.jackson.databind.ObjectMapper;
import id.go.sireva.laporankinerjatriwulan.LaporanKinerjaTriwulan.LevelLaporanSync;
import id.go.sireva.laporankinerjatriwulan.LaporanKinerjaTriwulan.CapaianLine;
import org.junit.jupiter.api.Test;

class KinerjaLevelLaporanPayloadMergeTest {
    @Test
    void completeResubmissionUsesRevisedValuesEvenIfPreviousPayloadWasRicher() throws Exception {
        LevelLaporanSync previous = report("rejected", "Analisis lama",
                List.of(new CapaianLine("a", "Aktivitas", "Keterangan lama")), 50);
        LevelLaporanSync revised = report("proposed", "Analisis revisi", List.of(), 80);

        LevelLaporanSync merged = KinerjaLevelLaporanPayloadMerge.merge(
                new ObjectMapper().writeValueAsString(previous), revised);

        assertEquals("proposed", merged.status());
        assertEquals("Analisis revisi", merged.analisisCapaianKinerja().get(0));
        assertEquals(List.of(), merged.capaianAksi());
        assertEquals(80, merged.targetRenstra());
    }

    @Test
    void incompleteLegacyPayloadRetainsExistingDetailedFields() throws Exception {
        LevelLaporanSync previous = report("proposed", "Analisis lengkap",
                List.of(new CapaianLine("a", "Aktivitas", "Selesai")), 50);
        LevelLaporanSync sparse = new LevelLaporanSync(
                "kegiatan", "12@3", "2026", "IV", "Unit", null, 40,
                null, null, null, null, null, List.of(), null, null, List.of(),
                "proposed", null, null, null, null, null);

        LevelLaporanSync merged = KinerjaLevelLaporanPayloadMerge.merge(
                new ObjectMapper().writeValueAsString(previous), sparse);

        assertEquals("Analisis lengkap", merged.analisisCapaianKinerja().get(0));
        assertEquals("Selesai", merged.capaianAksi().get(0).capaian());
    }

    private LevelLaporanSync report(String status, String analysis, List<CapaianLine> actions, int targetRenstra) {
        return new LevelLaporanSync(
                "kegiatan", "12@3", "2026", "IV", "Unit", 100, 40,
                "https://example.test", "Analisis", null, null, null,
                List.of(analysis, "b", "c", "d", "e", "f", "g"),
                100, "Alasan", actions, status, null, "2026-12-02T03:00:00Z",
                targetRenstra, "IK-1", "Indikator");
    }
}
