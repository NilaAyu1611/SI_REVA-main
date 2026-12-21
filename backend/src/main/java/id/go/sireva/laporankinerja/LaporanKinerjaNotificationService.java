package id.go.sireva.laporankinerja;

import id.go.sireva.auth.AuthUserResponse;
import id.go.sireva.auth.KinerjaAuthorizationService;
import id.go.sireva.notification.NotificationRepository;
import id.go.sireva.notification.NotificationService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/**
 * Memberitahu pimpinan / user admin dalam kelompok yang sama ketika unit menyimpan laporan kinerja.
 */
@Service
public class LaporanKinerjaNotificationService {

    private static final Logger LOGGER = LoggerFactory.getLogger(LaporanKinerjaNotificationService.class);

    private final NotificationService notificationService;
    private final NotificationRepository notificationRepository;
    private final KinerjaAuthorizationService kinerjaAuth;

    public LaporanKinerjaNotificationService(
            NotificationService notificationService,
            NotificationRepository notificationRepository,
            KinerjaAuthorizationService kinerjaAuth) {
        this.notificationService = notificationService;
        this.notificationRepository = notificationRepository;
        this.kinerjaAuth = kinerjaAuth;
    }

    public void notifyKelompokLeadersAfterUnitSave(
            AuthUserResponse actor,
            String unitKerja,
            int tahun,
            String triwulanFormLabel,
            boolean tahunan) {
        if (actor == null) {
            return;
        }
        String unit = resolveReportUnitName(actor, unitKerja);
        if (unit == null || unit.isBlank() || tahun <= 0) {
            return;
        }
        if (!kinerjaAuth.shouldNotifyKelompokOnLaporanSave(actor)) {
            LOGGER.debug(
                    "Notifikasi laporan dilewati: penyimpan bukan operator unit (userId={}, role={})",
                    actor.id(),
                    kinerjaAuth.roleKode(actor));
            return;
        }
        Long reportUnitId = notificationRepository.findUnitKerjaIdByNama(unit);
        String title = tahunan
                ? "Laporan kinerja tahunan disimpan"
                : "Laporan kinerja triwulan disimpan";
        String body = buildBody(unit, tahun, triwulanFormLabel, tahunan);
        int sent = 0;
        for (NotificationRepository.KelompokLeaderUser leader : notificationRepository.listKelompokLeaderUsers()) {
            if (!kinerjaAuth.kelompokScopeContainsUnit(leader.assignedUnitKerjaId(), unit, reportUnitId)) {
                continue;
            }
            String link = listLinkForRole(leader.roleKode(), tahunan, tahun);
            notificationService.notifyUser(leader.userId(), "laporan_kinerja_saved", title, body, link);
            sent++;
        }
        if (sent == 0) {
            LOGGER.info(
                    "Tidak ada pimpinan/user admin dalam kelompok untuk laporan unit '{}' tahun {}",
                    unit,
                    tahun);
        } else {
            LOGGER.info("Notifikasi laporan kinerja terkirim ke {} penerima (unit '{}', tahun {})", sent, unit, tahun);
        }
        String saLink =
                (tahunan ? "/super_admin/laporan/kinerja-tahunan" : "/super_admin/laporan/kinerja-triwulan")
                        + "?tahun="
                        + tahun;
        notificationService.notifySuperAdminLan("laporan_kinerja_saved", title, body, saLink);
    }

    static String resolveReportUnitName(AuthUserResponse actor, String unitKerjaFromReport) {
        if (unitKerjaFromReport != null && !unitKerjaFromReport.isBlank()) {
            return unitKerjaFromReport.trim();
        }
        if (actor != null && actor.unitKerja() != null && !actor.unitKerja().isBlank()) {
            return actor.unitKerja().trim();
        }
        return null;
    }

    static String buildBody(String unitKerja, int tahun, String triwulanFormLabel, boolean tahunan) {
        if (tahunan) {
            return unitKerja + " telah menyimpan laporan kinerja tahunan untuk tahun " + tahun + ".";
        }
        String tw = formatTriwulanShort(triwulanFormLabel);
        return unitKerja + " telah menyimpan laporan kinerja " + tw + " tahun " + tahun + ".";
    }

    static String formatTriwulanShort(String triwulanFormLabel) {
        if (triwulanFormLabel == null || triwulanFormLabel.isBlank()) {
            return "triwulan";
        }
        String t = triwulanFormLabel.trim();
        if (t.regionMatches(true, 0, "Triwulan ", 0, "Triwulan ".length())) {
            return "TW " + t.substring("Triwulan ".length()).trim();
        }
        if (t.length() <= 4 && t.matches("[IVX]+")) {
            return "TW " + t;
        }
        return t;
    }

    static String listLinkForRole(String roleKode, boolean tahunan, int tahun) {
        String slug = switch (roleKode == null ? "" : roleKode.trim().toLowerCase()) {
            case "user_admin" -> "user_admin";
            case "pimpinan" -> "pimpinan";
            default -> "pimpinan";
        };
        String path = tahunan ? "/laporan/kinerja-tahunan" : "/laporan/kinerja-triwulan";
        return "/" + slug + path + "?tahun=" + tahun;
    }
}