package id.go.sireva.auth;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

/**
 * Pembatasan percobaan login per alamat IP (mitigasi brute force tanpa mengubah alur login).
 */
@Component
public class LoginAttemptLimiter {
    private static final int MAX_FAILURES = 12;
    private static final Duration WINDOW = Duration.ofMinutes(15);

    private final Map<String, Window> failuresByIp = new ConcurrentHashMap<>();

    public void beforeLoginAttempt(HttpServletRequest request) {
        String ip = clientIp(request);
        Window window = failuresByIp.get(ip);
        if (window != null && window.isBlocked()) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                    "Terlalu banyak percobaan masuk. Coba lagi beberapa menit kemudian.");
        }
    }

    public void onLoginFailure(HttpServletRequest request) {
        String ip = clientIp(request);
        Instant now = Instant.now();
        failuresByIp.compute(ip, (key, existing) -> {
            Window window = existing == null || existing.expired(now) ? new Window(now) : existing;
            window.failures++;
            return window;
        });
    }

    public void onLoginSuccess(HttpServletRequest request) {
        failuresByIp.remove(clientIp(request));
    }

    static String clientIp(HttpServletRequest request) {
        if (request == null) {
            return "unknown";
        }
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            int comma = forwarded.indexOf(',');
            return (comma >= 0 ? forwarded.substring(0, comma) : forwarded).trim();
        }
        String realIp = request.getHeader("X-Real-IP");
        if (realIp != null && !realIp.isBlank()) {
            return realIp.trim();
        }
        String remote = request.getRemoteAddr();
        return remote == null || remote.isBlank() ? "unknown" : remote.trim();
    }

    private final class Window {
        private final Instant startedAt;
        private int failures;

        private Window(Instant startedAt) {
            this.startedAt = startedAt;
        }

        private boolean expired(Instant now) {
            return startedAt.plus(WINDOW).isBefore(now);
        }

        private boolean isBlocked() {
            return !expired(Instant.now()) && failures >= MAX_FAILURES;
        }
    }
}