package id.go.sireva.notification;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class NotificationService {

    private final NotificationRepository repository;

    public NotificationService(NotificationRepository repository) {
        this.repository = repository;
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
        repository.insert(userId, kind, title, body, linkPath);
    }

    public void notifyUsersInUnit(long unitKerjaId, String kind, String title, String body, String linkPath) {
        if (unitKerjaId <= 0) return;
        for (Long uid : repository.userIdsForUnit(unitKerjaId)) {
            notifyUser(uid, kind, title, body, linkPath);
        }
    }

    public void notifyRole(String roleKode, String kind, String title, String body, String linkPath) {
        if (roleKode == null || roleKode.isBlank()) return;
        for (Long uid : repository.userIdsForRoleKode(roleKode.trim())) {
            notifyUser(uid, kind, title, body, linkPath);
        }
    }
}