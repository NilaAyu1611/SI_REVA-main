package id.go.sireva.notification;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService service;

    public NotificationController(NotificationService service) {
        this.service = service;
    }

    @GetMapping
    public NotificationListResponse list(
            @RequestParam(name = "user_id") long userId,
            @RequestParam(defaultValue = "30") int limit) {
        return service.list(userId, limit);
    }

    @PutMapping("/{id}/read")
    public ResponseEntity<Void> markRead(
            @PathVariable long id,
            @RequestParam(name = "user_id") long userId) {
        service.markRead(userId, id);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/read-all")
    public ResponseEntity<java.util.Map<String, Object>> markAllRead(
            @RequestParam(name = "user_id") long userId) {
        int n = service.markAllRead(userId);
        return ResponseEntity.ok(java.util.Map.of("updated", n));
    }
}