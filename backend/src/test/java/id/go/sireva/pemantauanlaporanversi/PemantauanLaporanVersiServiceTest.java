package id.go.sireva.pemantauanlaporanversi;

import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertEquals;

import java.util.List;
import java.util.Map;

import com.fasterxml.jackson.databind.ObjectMapper;
import id.go.sireva.auth.KinerjaAuthorizationService;
import id.go.sireva.kinerjalevellaporan.KinerjaLevelLaporanService;
import id.go.sireva.laporankinerjatriwulan.LaporanKinerjaTriwulan;
import id.go.sireva.notification.NotificationRepository;
import id.go.sireva.pemantauanlaporanversi.PemantauanLaporanVersiService.SyncTransition;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.ArgumentCaptor;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class PemantauanLaporanVersiServiceTest {
    @Mock
    private PemantauanLaporanVersiRepository repository;

    @Mock
    private NotificationRepository notificationRepository;

    @Mock
    private KinerjaLevelLaporanService levelLaporanService;

    @Mock
    private KinerjaAuthorizationService kinerjaAuth;

    private PemantauanLaporanVersiService service;

    @BeforeEach
    void setUp() {
        service = new PemantauanLaporanVersiService(
                repository, notificationRepository, levelLaporanService, kinerjaAuth);
    }

    @Test
    void unchangedProposedStatusDoesNotCreateAnotherVersion() {
        when(notificationRepository.findUnitKerjaIdByNama("Unit A")).thenReturn(7L);

        service.handleSyncTransitions(List.of(new SyncTransition(laporan("proposed"), "proposed", "proposed")));

        verify(repository, never()).insertVersi(
                org.mockito.ArgumentMatchers.anyInt(),
                org.mockito.ArgumentMatchers.anyLong(),
                anyString(),
                org.mockito.ArgumentMatchers.anyInt(),
                anyString());
        verify(repository, never()).insertRiwayat(
                org.mockito.ArgumentMatchers.anyInt(),
                org.mockito.ArgumentMatchers.anyLong(),
                anyString(),
                anyString(),
                anyString(),
                anyString(),
                org.mockito.ArgumentMatchers.any(),
                anyString(),
                anyString(),
                anyString(),
                org.mockito.ArgumentMatchers.any());
    }

    @Test
    void submissionCreatesOneSnapshotUsingUnitNameToLoadRows() {
        when(notificationRepository.findUnitKerjaIdByNama("Unit A")).thenReturn(7L);
        when(levelLaporanService.list(2026, null, "IV", null, null, "Unit A"))
                .thenReturn(List.of(java.util.Map.of("level", "kegiatan", "recordId", "record-1")));
        when(repository.maxVersiNo(2026, 7L, "IV")).thenReturn(0);
        when(repository.insertVersi(
                org.mockito.ArgumentMatchers.eq(2026),
                org.mockito.ArgumentMatchers.eq(7L),
                org.mockito.ArgumentMatchers.eq("IV"),
                org.mockito.ArgumentMatchers.eq(1),
                anyString())).thenReturn(42L);

        service.handleSyncTransitions(List.of(new SyncTransition(laporan("proposed"), "draft", "proposed")));

        verify(levelLaporanService).list(2026, null, "IV", null, null, "Unit A");
        verify(repository).insertVersi(
                org.mockito.ArgumentMatchers.eq(2026),
                org.mockito.ArgumentMatchers.eq(7L),
                org.mockito.ArgumentMatchers.eq("IV"),
                org.mockito.ArgumentMatchers.eq(1),
                anyString());
        verify(repository).insertRiwayat(
                2026, 7L, "IV", "kegiatan", "record-1", "submitted", 42L,
                "unit", "Pengajuan pertama", "proposed", null);
    }

    @Test
    void submissionWithoutKnownUnitDoesNotCreateAnArchive() {
        when(notificationRepository.findUnitKerjaIdByNama("Unit A")).thenReturn(null);

        assertThrows(IllegalStateException.class,
                () -> service.handleSyncTransitions(List.of(new SyncTransition(laporan("proposed"), "draft", "proposed"))));
        verify(repository, never()).insertVersi(
                org.mockito.ArgumentMatchers.anyInt(), org.mockito.ArgumentMatchers.anyLong(),
                anyString(), org.mockito.ArgumentMatchers.anyInt(), anyString());
    }

    @Test
    void firstSubmissionAndRevisionKeepSeparateCapturedContents() throws Exception {
        when(notificationRepository.findUnitKerjaIdByNama("Unit A")).thenReturn(7L);
        when(levelLaporanService.list(2026, null, "IV", null, null, "Unit A"))
                .thenReturn(
                        List.of(Map.of("level", "kegiatan", "recordId", "record-1",
                                "realisasi", 50, "usulanTargetTahunDepan", 100)),
                        List.of(Map.of("level", "kegiatan", "recordId", "record-1",
                                "realisasi", 75, "usulanTargetTahunDepan", 120)));
        when(repository.maxVersiNo(2026, 7L, "IV")).thenReturn(0, 1);
        when(repository.insertVersi(
                org.mockito.ArgumentMatchers.eq(2026), org.mockito.ArgumentMatchers.eq(7L),
                org.mockito.ArgumentMatchers.eq("IV"), org.mockito.ArgumentMatchers.anyInt(), anyString()))
                .thenReturn(42L, 43L);

        service.handleSyncTransitions(List.of(new SyncTransition(laporan("proposed"), "draft", "proposed")));
        service.handleSyncTransitions(List.of(new SyncTransition(laporan("proposed"), "rejected", "proposed")));

        ArgumentCaptor<String> snapshots = ArgumentCaptor.forClass(String.class);
        verify(repository, org.mockito.Mockito.times(2)).insertVersi(
                org.mockito.ArgumentMatchers.eq(2026), org.mockito.ArgumentMatchers.eq(7L),
                org.mockito.ArgumentMatchers.eq("IV"), org.mockito.ArgumentMatchers.anyInt(), snapshots.capture());
        var first = new ObjectMapper().readTree(snapshots.getAllValues().get(0)).path("rows").get(0);
        var revised = new ObjectMapper().readTree(snapshots.getAllValues().get(1)).path("rows").get(0);
        assertEquals(50, first.path("realisasi").asInt());
        assertEquals(100, first.path("usulanTargetTahunDepan").asInt());
        assertEquals(75, revised.path("realisasi").asInt());
        assertEquals(120, revised.path("usulanTargetTahunDepan").asInt());
        verify(repository).insertRiwayat(
                2026, 7L, "IV", "kegiatan", "record-1", "submitted", 42L,
                "unit", "Pengajuan pertama", "proposed", null);
        verify(repository).insertRiwayat(
                2026, 7L, "IV", "kegiatan", "record-1", "resubmitted", 43L,
                "unit", "Pengajuan ulang", "proposed", null);
    }

    @Test
    void submissionWithoutItsIndicatorInSnapshotDoesNotCreateAnArchive() {
        when(notificationRepository.findUnitKerjaIdByNama("Unit A")).thenReturn(7L);
        when(levelLaporanService.list(2026, null, "IV", null, null, "Unit A"))
                .thenReturn(List.of(java.util.Map.of("level", "kegiatan", "recordId", "other")));

        assertThrows(IllegalStateException.class,
                () -> service.handleSyncTransitions(List.of(new SyncTransition(laporan("proposed"), "draft", "proposed"))));
        verify(repository, never()).insertVersi(
                org.mockito.ArgumentMatchers.anyInt(), org.mockito.ArgumentMatchers.anyLong(),
                anyString(), org.mockito.ArgumentMatchers.anyInt(), anyString());
    }

    private static LaporanKinerjaTriwulan.LevelLaporanSync laporan(String status) {
        return new LaporanKinerjaTriwulan.LevelLaporanSync(
                "kegiatan", "record-1", "2026", "IV", "Unit A",
                null, null, null, null, null, null, null,
                List.of(), null, null, List.of(), status, null, null, null, null, null);
    }
}
