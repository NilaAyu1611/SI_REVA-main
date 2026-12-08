package id.go.sireva.notification;

import java.time.Instant;

public record NotificationRecord(
        long id,
        long userId,
        String kind,
        String title,
        String body,
        String linkPath,
        Instant readAt,
        Instant createdAt) {
}