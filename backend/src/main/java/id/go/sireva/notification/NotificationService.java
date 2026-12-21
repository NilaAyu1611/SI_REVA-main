package id.go.sireva.notification;

import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import id.go.sireva.push.WebPushService;

@Service
public class NotificationService {

    private static final Logger LOGGER = LoggerFactory.getLogger(NotificationService.class);

    private final NotificationRepository repository;
    private final WebPushService webPush;

    public NotificationService(NotificationRepository repository, WebPushService webPush) {
        this.repository = repository;
        this.webPush = webPush;
    }

    public NotificationListResponse list(long userId, int limit) {
        if (userId <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "user_id wajib.");
        }
        long unread = repository.countUnread(userId);
        List<NotificationResponse> items = repository.listForUser(userId, limit).stream()
                .map(NotificationResponse::from)
                .toList();
        return new NotificationListResponse(unread, items);
    }

    public void markRead(long userId, long notificationId) {
        if (!repository.markRead(notificationId, userId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Notifikasi tidak ditemukan.");
        }
    }

    public int markAllRead(long userId) {
        return repository.markAllRead(userId);
    }

    public void notifyUser(long userId, String kind, String title, String body, String linkPath) {
        if (userId <= 0) return;
        try {
            repository.insert(userId, kind, title, body, linkPath);
            if (webPush != null) {
                webPush.sendToUser(userId, title, body, linkPath);
            }
        } catch (DataAccessException exception) {
            LOGGER.warn("Notifikasi tidak tersimpan untuk user {}: {}", userId, exception.getMessage());
        }
    }

    public void notifyUsersInUnit(long unitKerjaId, String kind, String title, String body, String linkPath) {
        if (unitKerjaId <= 0) return;
        for (Long uid : repository.userIdsForUnit(unitKerjaId)) {
            notifyUser(uid, kind, title, body, linkPath);
        }
    }

    public void notifyRole(String roleKode, String kind, String title, String body, String linkPath) {
        if (roleKode == null || roleKode.isBlank()) return;
        List<Long> userIds;
        try {
            userIds = repository.userIdsForRoleKode(roleKode.trim());
        } catch (DataAccessException exception) {
            LOGGER.warn("Notifikasi peran {} tidak dikirim: {}", roleKode, exception.getMessage());
            return;
        }
        for (Long uid : userIds) {
            notifyUser(uid, kind, title, body, linkPath);
        }
    }

    /** Verifikator + Super Admin (pengawasan lintas LAN). */
    public void notifyVerificationAudience(
            String kind, String title, String body, String verifikatorLinkPath) {
        notifyRole("verifikator", kind, title, body, verifikatorLinkPath);
        notifyRole("super_admin", kind, title, body, linkPathForSuperAdmin(verifikatorLinkPath));
    }

    public void notifySuperAdminLan(String kind, String title, String body, String linkPath) {
        notifyRole("super_admin", kind, title, body, linkPath);
    }

    /**
     * Ubah path verifikator/unit ke rute Super Admin yang setara (untuk deep link di lonceng).
     */
    public static String linkPathForSuperAdmin(String linkPath) {
        if (linkPath == null || linkPath.isBlank()) {
            return "/super_admin/dashboard";
        }
        String p = linkPath.trim();
        if (p.startsWith("/super_admin")) {
            return p;
        }
        if (p.startsWith("/verifikator/perencanaan/sasaran-strategis")) {
            return "/super_admin/sasaran-strategis";
        }
        if (p.startsWith("/verifikator/perencanaan/sasaran-program")) {
            return "/super_admin/sasaran-program";
        }
        if (p.startsWith("/verifikator/perencanaan/sasaran-kegiatan")) {
            return "/super_admin/sasaran-kegiatan";
        }
        if (p.startsWith("/verifikator/verifikasi-usulan/strategis")) {
            return "/super_admin/sasaran-strategis";
        }
        if (p.startsWith("/verifikator/verifikasi-usulan/program")) {
            return "/super_admin/sasaran-program";
        }
        if (p.startsWith("/verifikator/verifikasi-usulan/kegiatan")) {
            return "/super_admin/sasaran-kegiatan";
        }
        if (p.startsWith("/verifikator/pemantauan-kinerja/")) {
            return "/super_admin/pemantauan-kinerja/" + p.substring("/verifikator/pemantauan-kinerja/".length());
        }
        if (p.startsWith("/verifikator/verifikasi-usulan")) {
            return p.replace("/verifikator/", "/super_admin/");
        }
        if (p.startsWith("/verifikator/verifikasi-laporan")) {
            return p.replace("/verifikator/", "/super_admin/");
        }
        if (p.startsWith("/verifikator/")) {
            return p.replaceFirst("^/verifikator/", "/super_admin/");
        }
        return p;
    }
}