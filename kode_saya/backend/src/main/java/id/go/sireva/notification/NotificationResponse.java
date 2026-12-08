package id.go.sireva.notification;

import java.time.Instant;

public record NotificationResponse(
        long id,
        String kind,
        String title,
        String body,
        String linkPath,
        boolean unread,
        Instant createdAt) {

    static NotificationResponse from(NotificationRecord r) {
        return new NotificationResponse(
                r.id(),
                r.kind(),
                r.title(),
                r.body(),
                r.linkPath(),
                r.readAt() == null,
                r.createdAt());
    }
}