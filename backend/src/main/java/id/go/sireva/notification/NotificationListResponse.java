package id.go.sireva.notification;

import java.util.List;

public record NotificationListResponse(long unreadCount, List<NotificationResponse> items) {
}