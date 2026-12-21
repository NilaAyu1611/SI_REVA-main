package id.go.sireva.laporankinerja;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import id.go.sireva.auth.AuthUserResponse;
import id.go.sireva.auth.KinerjaAuthorizationService;
import id.go.sireva.notification.NotificationRepository;
import id.go.sireva.notification.NotificationService;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class LaporanKinerjaNotificationServiceTest {

    @Mock NotificationService notificationService;
    @Mock NotificationRepository notificationRepository;
    @Mock KinerjaAuthorizationService kinerjaAuth;

    LaporanKinerjaNotificationService service;

    @BeforeEach
    void setUp() {
        service = new LaporanKinerjaNotificationService(notificationService, notificationRepository, kinerjaAuth);
    }

    @Test
    void formatTriwulanShort_fromFormLabel() {
        assertEquals("TW I", LaporanKinerjaNotificationService.formatTriwulanShort("Triwulan I"));
        assertEquals("TW II", LaporanKinerjaNotificationService.formatTriwulanShort("Triwulan II"));
    }

    @Test
    void buildBody_mentionsUnitAndYear() {
        String body = LaporanKinerjaNotificationService.buildBody("Biro A", 2026, "Triwulan I", false);
        assertTrue(body.contains("Biro A"));
        assertTrue(body.contains("TW I"));
        assertTrue(body.contains("2026"));
    }

    @Test
    void resolveReportUnitName_prefersReportThenActor() {
        AuthUserResponse actor = new AuthUserResponse(
                1L, "u", null, "Unit A", 3, 3, "Unit", "unit_kerja", false, List.of(), List.of());
        assertEquals("Biro X", LaporanKinerjaNotificationService.resolveReportUnitName(actor, "Biro X"));
        assertEquals("Unit A", LaporanKinerjaNotificationService.resolveReportUnitName(actor, null));
    }

    @Test
    void notify_skipsPimpinanActor() {
        AuthUserResponse actor = new AuthUserResponse(
                52L, "pimpinan.d1", null, "Deputi …", 64, 2, "Pimpinan", "pimpinan", false, List.of(), List.of());
        when(kinerjaAuth.shouldNotifyKelompokOnLaporanSave(actor)).thenReturn(false);

        service.notifyKelompokLeadersAfterUnitSave(actor, "Biro Perencanaan dan Keuangan", 2026, null, true);

        verify(notificationService, never()).notifyUser(anyLong(), any(), any(), any(), any());
    }

    @Test
    void notify_sendsToLeadersInKelompok() {
        AuthUserResponse actor = new AuthUserResponse(
                49L, "renaku_unit", null, "Biro Perencanaan dan Keuangan", 3, 3, "Unit Kerja", "unit_kerja", false,
                List.of(), List.of());
        when(kinerjaAuth.shouldNotifyKelompokOnLaporanSave(actor)).thenReturn(true);
        when(notificationRepository.findUnitKerjaIdByNama("Biro Perencanaan dan Keuangan")).thenReturn(3L);
        when(notificationRepository.listKelompokLeaderUsers()).thenReturn(List.of(
                new NotificationRepository.KelompokLeaderUser(51L, "pimpinan", 2L),
                new NotificationRepository.KelompokLeaderUser(56L, "pimpinan", 3L)));
        when(kinerjaAuth.kelompokScopeContainsUnit(2L, "Biro Perencanaan dan Keuangan", 3L)).thenReturn(true);
        when(kinerjaAuth.kelompokScopeContainsUnit(3L, "Biro Perencanaan dan Keuangan", 3L)).thenReturn(true);

        service.notifyKelompokLeadersAfterUnitSave(actor, "Biro Perencanaan dan Keuangan", 2026, null, true);

        verify(notificationService).notifyUser(
                eq(51L), eq("laporan_kinerja_saved"), any(), any(), eq("/pimpinan/laporan/kinerja-tahunan?tahun=2026"));
        verify(notificationService).notifyUser(
                eq(56L), eq("laporan_kinerja_saved"), any(), any(), eq("/pimpinan/laporan/kinerja-tahunan?tahun=2026"));
        verify(notificationService).notifySuperAdminLan(
                eq("laporan_kinerja_saved"),
                any(),
                any(),
                eq("/super_admin/laporan/kinerja-tahunan?tahun=2026"));
    }
}