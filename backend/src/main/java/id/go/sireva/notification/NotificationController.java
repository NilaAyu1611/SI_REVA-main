package id.go.sireva.notification;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import id.go.sireva.auth.AuthUserResponse;
import id.go.sireva.auth.KinerjaAuthorizationService;
import jakarta.servlet.http.HttpServletRequest;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService service;
    private final KinerjaAuthorizationService kinerjaAuth;

    public NotificationController(NotificationService service, KinerjaAuthorizationService kinerjaAuth) {
        this.service = service;
        this.kinerjaAuth = kinerjaAuth;
    }

    @GetMapping
    public NotificationListResponse list(
            HttpServletRequest request,
            @RequestParam(name = "user_id", required = false) Long userIdParam,
            @RequestParam(defaultValue = "40") int limit) {
        long userId = resolveSessionUserId(request, userIdParam);
        return service.list(userId, limit);
    }

    @PutMapping("/{id}/read")
    public ResponseEntity<Void> markRead(
            HttpServletRequest request,
            @PathVariable long id,
            @RequestParam(name = "user_id", required = false) Long userIdParam) {
        long userId = resolveSessionUserId(request, userIdParam);
        service.markRead(userId, id);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/read-all")
    public ResponseEntity<java.util.Map<String, Object>> markAllRead(
            HttpServletRequest request,
            @RequestParam(name = "user_id", required = false) Long userIdParam) {
        long userId = resolveSessionUserId(request, userIdParam);
        int n = service.markAllRead(userId);
        return ResponseEntity.ok(java.util.Map.of("updated", n));
    }

    private long resolveSessionUserId(HttpServletRequest request, Long userIdParam) {
        AuthUserResponse user = kinerjaAuth.requireUser(request);
        if (user.id() == null || user.id() <= 0) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sesi tidak valid.");
        }
        long sessionUserId = user.id();
        if (userIdParam != null && userIdParam > 0 && userIdParam != sessionUserId) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "user_id tidak sesuai sesi.");
        }
        return sessionUserId;
    }
}