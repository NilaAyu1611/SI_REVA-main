package id.go.sireva.push;

import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import id.go.sireva.auth.AuthUserResponse;
import id.go.sireva.auth.KinerjaAuthorizationService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/push")
@Validated
public class PushController {

    private final WebPushService webPush;
    private final KinerjaAuthorizationService kinerjaAuth;

    public PushController(WebPushService webPush, KinerjaAuthorizationService kinerjaAuth) {
        this.webPush = webPush;
        this.kinerjaAuth = kinerjaAuth;
    }

    @GetMapping("/config")
    public Map<String, Object> config() {
        boolean configured = webPush.configured();
        return Map.of(
                "configured", configured,
                "publicKey", configured ? webPush.publicKey() : "");
    }

    @GetMapping("/status")
    public Map<String, Object> status(HttpServletRequest request) {
        long userId = sessionUserId(request);
        return Map.of(
                "configured", webPush.configured(),
                "subscribed", webPush.userSubscribed(userId));
    }

    @PostMapping("/subscribe")
    public ResponseEntity<Void> subscribe(
            HttpServletRequest request, @Valid @RequestBody PushSubscribeRequest body) {
        long userId = sessionUserId(request);
        if (!webPush.configured()) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE, "Web Push belum dikonfigurasi di server.");
        }
        String ua = request.getHeader("User-Agent");
        webPush.saveSubscription(userId, body.endpoint().trim(), body.p256dh().trim(), body.auth().trim(), ua);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/subscribe")
    public ResponseEntity<Void> unsubscribe(
            HttpServletRequest request, @Valid @RequestBody PushSubscribeRequest body) {
        long userId = sessionUserId(request);
        webPush.removeSubscription(userId, body.endpoint().trim());
        return ResponseEntity.noContent().build();
    }

    private long sessionUserId(HttpServletRequest request) {
        AuthUserResponse user = kinerjaAuth.requireUser(request);
        if (user.id() == null || user.id() <= 0) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sesi tidak valid.");
        }
        return user.id();
    }
}