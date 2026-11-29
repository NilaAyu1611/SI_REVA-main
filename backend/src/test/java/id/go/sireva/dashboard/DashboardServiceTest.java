package id.go.sireva.dashboard;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Map;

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
        assertEquals(75.0, stats.get("capaian"));
        assertEquals(50.0, stats.get("capaianSp"));
        assertEquals(100.0, stats.get("capaianSk"));
        assertEquals(80.0, stats.get("capaianSs"));
        assertEquals(1, stats.get("belumTercapai"));
        List<?> units = (List<?>) stats.get("capaianUnit");
        assertEquals(Map.of("name", "Biro A", "value", 75.0), units.get(0));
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
}
