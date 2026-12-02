package id.go.sireva.dashboard;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Map;
import java.util.Set;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import id.go.sireva.planning.IkuPelaksanaanTahunanRepository;
import id.go.sireva.sasarankegiatan.SasaranKegiatanRepository;
import id.go.sireva.sasaranprogram.SasaranProgramRepository;
import id.go.sireva.sasaranstrategis.SasaranStrategisRepository;

@ExtendWith(MockitoExtension.class)
class DashboardServiceTest {
    @Mock
    private DashboardRepository repository;
    @Mock
    private IkuPelaksanaanTahunanRepository pelaksanaanRepository;
    @Mock
    private SasaranStrategisRepository sasaranStrategisRepository;
    @Mock
    private SasaranProgramRepository sasaranProgramRepository;
    @Mock
    private SasaranKegiatanRepository sasaranKegiatanRepository;

    private DashboardService service;

    @BeforeEach
    void setUp() {
        service = new DashboardService(
                repository,
                pelaksanaanRepository,
                sasaranStrategisRepository,
                sasaranProgramRepository,
                sasaranKegiatanRepository);
    }

    @Test
    void statsAveragesCapaianAndListsUnderperformingIku() {
        when(repository.countIndikatorStrategis()).thenReturn(1L);
        when(repository.countIndikatorProgramEselon1()).thenReturn(1L);
        when(repository.countIndikatorKegiatanEselon2()).thenReturn(1L);
        when(repository.programReportsForDashboard(2026)).thenReturn(List.of(new DashboardRepository.Report("Biro A", 50, 100)));
        when(repository.kegiatanReportsForDashboard(2026)).thenReturn(List.of(new DashboardRepository.Report("Biro A", 200, 100)));
        when(repository.strategisCapaianForDashboard(2026)).thenReturn(List.of(80.0));
        when(repository.unitNames()).thenReturn(List.of("Biro A", "Biro B"));
        when(repository.programIkusForDashboard(2026)).thenReturn(
                List.of(new DashboardRepository.IkuRow("IKU 1", "Biro A", 100, 50, "program")));
        when(repository.hasLevelLaporan(2026, "strategis")).thenReturn(false);
        when(repository.hasLevelLaporan(2026, "program")).thenReturn(false);
        when(repository.hasLevelLaporan(2026, "kegiatan")).thenReturn(false);
        when(repository.kegiatanIkusForDashboard(2026)).thenReturn(List.of());

        Map<String, Object> stats = service.stats(2026);

        assertEquals(3L, stats.get("totalIku"));
        assertEquals(125.0, stats.get("capaian"));
        assertEquals(50.0, stats.get("capaianSp"));
        assertEquals(200.0, stats.get("capaianSk"));
        assertEquals(80.0, stats.get("capaianSs"));
        assertEquals(1, stats.get("belumTercapai"));
        List<?> units = (List<?>) stats.get("capaianUnit");
        assertEquals(Map.of("name", "Biro A", "value", 125.0), units.get(0));
        assertEquals(Map.of("name", "Biro B", "value", 0.0), units.get(1));
        Map<?, ?> iku = (Map<?, ?>) ((List<?>) stats.get("ikuPrioritas")).get(0);
        assertEquals("50.0%", iku.get("capaian"));
        assertEquals("Belum Tercapai", iku.get("status"));
        assertEquals(1, iku.get("no"));
        assertEquals(0, stats.get("ikuStatusTercapai"));
        assertEquals(0, stats.get("ikuStatusPerluPerhatian"));
        assertEquals(1, stats.get("ikuStatusBelumTercapai"));
        assertEquals(1, stats.get("ikuStatusTotal"));
    }

    @Test
    void statsFallsBackToZerosWhenQueriesFail() {
        when(repository.countIndikatorStrategis()).thenThrow(new IllegalStateException("db down"));

        Map<String, Object> stats = service.stats(2026);

        assertEquals(0, stats.get("ss"));
        assertEquals(List.of(), stats.get("ikuPrioritas"));
    }

    @Test
    void leaderSummaryStaysInUnitWhileChartIncludesParentAndPeers() {
        when(repository.hasLevelLaporan(eq(2026), anyString()))
                .thenAnswer(invocation -> "program".equals(invocation.getArgument(1)));
        when(repository.programIkusForDashboard(2026)).thenReturn(List.of(
                new DashboardRepository.IkuRow("Induk", "Setama", 100, 80, "program"),
                new DashboardRepository.IkuRow("Renaku", "Biro Renaku", 100, 50, "program"),
                new DashboardRepository.IkuRow("Umum", "Biro Umum", 100, 90, "program"),
                new DashboardRepository.IkuRow("Luar", "Biro Lain", 100, 100, "program")));
        when(repository.kelompokUnitsForDashboard(4L)).thenReturn(new DashboardRepository.KelompokUnitsInclusive(
                3L, "Setama", List.of(3L, 4L, 5L, 6L),
                List.of("Setama", "Biro Renaku", "Biro Umum", "Biro Kosong")));

        Map<String, Object> stats = service.stats(2026, "Biro Renaku", 4L, true);

        assertEquals(50.0, stats.get("capaian"));
        assertEquals("Setama", stats.get("kelompokUnitKerjaNama"));
        List<?> units = (List<?>) stats.get("capaianUnit");
        assertEquals(4, units.size());
        assertEquals(List.of(
                Map.of("name", "Biro Umum", "value", 90.0),
                Map.of("name", "Setama", "value", 80.0),
                Map.of("name", "Biro Renaku", "value", 50.0),
                Map.of("name", "Biro Kosong", "value", 0.0)), units);
        assertEquals(1, ((List<?>) stats.get("ikuPrioritas")).size());
    }

    @Test
    void groupChartUsesLegacyReportsWhenMonitoringIsNotActive() {
        when(repository.programReportsForDashboard(2026)).thenReturn(List.of(
                new DashboardRepository.Report("Setama", 80, 100),
                new DashboardRepository.Report("Biro Renaku", 50, 100),
                new DashboardRepository.Report("Unit Lain", 100, 100)));
        when(repository.kelompokUnitsForDashboard(3L)).thenReturn(new DashboardRepository.KelompokUnitsInclusive(
                3L, "Setama", List.of(3L, 4L), List.of("Setama", "Biro Renaku")));

        Map<String, Object> stats = service.stats(2026, "Setama", 3L, true);

        assertEquals(80.0, stats.get("capaian"));
        assertEquals(List.of(
                Map.of("name", "Setama", "value", 80.0),
                Map.of("name", "Biro Renaku", "value", 50.0)), stats.get("capaianUnit"));
    }

    @Test
    void groupAndGlobalChartsAgreeForUnitNamesContainingCommas() {
        String umum = "Biro Umum, Kerja Sama, dan Hubungan Masyarakat";
        when(repository.hasLevelLaporan(eq(2026), anyString()))
                .thenAnswer(invocation -> "kegiatan".equals(invocation.getArgument(1)));
        when(repository.kegiatanIkusForDashboard(2026)).thenReturn(List.of(
                new DashboardRepository.IkuRow("Kinerja", umum, 100, 99.64, "kegiatan")));
        List<String> names = List.of("Setama", "Biro Renaku", umum);
        when(repository.unitNames()).thenReturn(names);
        DashboardRepository.KelompokUnitsInclusive group =
                new DashboardRepository.KelompokUnitsInclusive(3L, "Setama", List.of(3L, 4L, 5L), names);
        when(repository.kelompokUnitsForDashboard(3L)).thenReturn(group);
        when(repository.kelompokUnitsForDashboard(4L)).thenReturn(group);

        Map<String, Object> expected = Map.of("name", umum, "value", 99.64);
        for (Map<String, Object> stats : List.of(
                service.stats(2026),
                service.stats(2026, "Setama", 3L, true),
                service.stats(2026, "Biro Renaku", 4L, true))) {
            assertTrue(((List<?>) stats.get("capaianUnit")).contains(expected));
        }
    }

    @Test
    void monitoringAchievementAboveTargetFlowsToGlobalAndGroupCharts() {
        when(repository.hasLevelLaporan(eq(2026), anyString()))
                .thenAnswer(invocation -> "kegiatan".equals(invocation.getArgument(1)));
        when(repository.kegiatanIkusForDashboard(2026)).thenReturn(List.of(
                new DashboardRepository.IkuRow("Kinerja", "Biro Umum", 79, 80, "kegiatan"),
                new DashboardRepository.IkuRow("Tercapai", "Setama", 100, 100, "kegiatan"),
                new DashboardRepository.IkuRow("Belum", "Setama", 100, 90, "kegiatan")));
        when(repository.unitNames()).thenReturn(List.of("Setama", "Biro Umum"));
        when(repository.kelompokUnitsForDashboard(3L)).thenReturn(new DashboardRepository.KelompokUnitsInclusive(
                3L, "Setama", List.of(3L, 4L), List.of("Setama", "Biro Umum")));

        Map<String, Object> global = service.stats(2026);
        Map<String, Object> leader = service.stats(2026, "Biro Umum", 3L, true);
        assertEquals(97.09, global.get("capaian"));
        assertEquals(101.27, leader.get("capaian"));
        for (Map<String, Object> stats : List.of(global, leader)) {
            assertTrue(((List<?>) stats.get("capaianUnit"))
                    .contains(Map.of("name", "Biro Umum", "value", 101.27)));
            List<?> achieved = (List<?>) stats.get("ikuTercapai");
            assertTrue(achieved.stream().map(row -> (Map<?, ?>) row)
                    .anyMatch(row -> "101.3%".equals(row.get("capaian"))));
        }
        assertEquals(2, global.get("ikuStatusTercapai"));
        assertEquals(1, global.get("ikuStatusPerluPerhatian"));
        assertEquals(1, leader.get("ikuStatusTercapai"));
    }

    @Test
    void indicatorDrilldownUsesUncappedApprovedAchievementForPkAndRenstra() {
        when(repository.resolveUnitKerjaId("Biro Umum")).thenReturn(4L);
        when(repository.listUnitIndicators("Biro Umum", 4L, 2026)).thenReturn(List.of(
                new DashboardRepository.UnitIndicatorMeta("kegiatan", 1L, "SK.01", "Layanan", "SK", "Sasaran", 1),
                new DashboardRepository.UnitIndicatorMeta("kegiatan", 2L, "SK.02", "Lain", "SK", "Sasaran", 1),
                new DashboardRepository.UnitIndicatorMeta("kegiatan", 3L, "SK.03", "Belum", "SK", "Sasaran", 1)));
        when(repository.laporanTwApprovedForUnit(eq(2026), anyString(), eq(4L)))
                .thenAnswer(invocation -> "kegiatan".equals(invocation.getArgument(1)) ? List.of(
                        new DashboardRepository.LaporanTwPoint("kegiatan", "1", "I", 80, 79),
                        new DashboardRepository.LaporanTwPoint("kegiatan", "2", "I", 90, 100)) : List.of());
        when(repository.approvedLaporanIndikatorIds(eq(2026), anyString(), eq(4L)))
                .thenAnswer(invocation -> "kegiatan".equals(invocation.getArgument(1)) ? Set.of(1L, 2L) : Set.of());
        when(repository.renstraBatch(anyString(), eq(2026), org.mockito.ArgumentMatchers.anyList()))
                .thenAnswer(invocation -> "kegiatan".equals(invocation.getArgument(0))
                        ? Map.of(1L, 78.4, 2L, 100.0) : Map.of());

        Map<String, Object> result = service.unitIndicatorDrilldown("Biro Umum", "triwulan", 2026);
        Map<?, ?> summary = (Map<?, ?>) result.get("ringkasan");
        assertEquals(95.63, summary.get("rataCapaianPkPct"));
        assertEquals(96.02, summary.get("rataCapaianRenstraPct"));
        assertEquals(2, summary.get("laporDisetujui"));
        Map<?, ?> sasaran = (Map<?, ?>) ((List<?>) result.get("sasaran")).get(0);
        List<?> indikator = (List<?>) sasaran.get("indikator");
        Map<?, ?> first = (Map<?, ?>) indikator.get(0);
        assertEquals(80.0 / 79 * 100, (double) first.get("capaianPkPct"), 0.000001);
        assertEquals(80.0 / 78.4 * 100, (double) first.get("capaianRenstraPct"), 0.000001);
        assertEquals("diajukan", ((Map<?, ?>) indikator.get(2)).get("statusLaporan"));
    }

    @Test
    void indicatorDrilldownRetainsPrecisionBeforeDisplayRounding() {
        when(repository.resolveUnitKerjaId("Biro Umum")).thenReturn(4L);
        when(repository.listUnitIndicators("Biro Umum", 4L, 2026)).thenReturn(List.of(
                new DashboardRepository.UnitIndicatorMeta("kegiatan", 1L, "SK.01", "Layanan", "SK", "Sasaran", 1)));
        when(repository.laporanTwApprovedForUnit(eq(2026), anyString(), eq(4L)))
                .thenAnswer(invocation -> "kegiatan".equals(invocation.getArgument(1))
                        ? List.of(new DashboardRepository.LaporanTwPoint("kegiatan", "1", "I", 100.049, 100))
                        : List.of());
        when(repository.approvedLaporanIndikatorIds(eq(2026), anyString(), eq(4L)))
                .thenAnswer(invocation -> "kegiatan".equals(invocation.getArgument(1)) ? Set.of(1L) : Set.of());

        Map<String, Object> result = service.unitIndicatorDrilldown("Biro Umum", "triwulan", 2026);
        Map<?, ?> sasaran = (Map<?, ?>) ((List<?>) result.get("sasaran")).get(0);
        Map<?, ?> indikator = (Map<?, ?>) ((List<?>) sasaran.get("indikator")).get(0);
        assertEquals(100.049, (double) indikator.get("capaianPkPct"), 0.000001);
    }

    @Test
    void directorSeesTheThreeUnitsInTheirDeputyGroup() {
        String deputy = "Deputi Bidang Penjaminan Mutu Pengembangan Kapasitas dan Pembelajaran Aparatur Sipil Negara";
        String director = "Direktorat Penjaminan Mutu Pengembangan Kapasitas";
        String peer = "Direktorat Penjaminan Mutu Pembelajaran";
        when(repository.kelompokUnitsForDashboard(4L)).thenReturn(new DashboardRepository.KelompokUnitsInclusive(
                3L, deputy, List.of(3L, 4L, 5L), List.of(deputy, director, peer)));

        Map<String, Object> stats = service.stats(2026, director, 4L, true);

        assertEquals(List.of(
                Map.of("name", deputy, "value", 0.0),
                Map.of("name", director, "value", 0.0),
                Map.of("name", peer, "value", 0.0)), stats.get("capaianUnit"));
        assertEquals(deputy, stats.get("kelompokUnitKerjaNama"));
    }

    @Test
    void missingLeaderGroupIsReportedInsteadOfShowingGlobalData() {
        when(repository.kelompokUnitsForDashboard(3L)).thenReturn(new DashboardRepository.KelompokUnitsInclusive(
                3L, "", List.of(3L), List.of("")));

        assertThrows(IllegalStateException.class, () -> service.stats(2026, "Setama", 3L, true));
    }
}
