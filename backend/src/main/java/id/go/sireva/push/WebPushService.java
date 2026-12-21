package id.go.sireva.push;

import java.util.List;

import org.apache.http.HttpResponse;
import org.apache.http.HttpStatus;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import org.springframework.stereotype.Service;

import com.fasterxml.jackson.databind.ObjectMapper;

import nl.martijndwars.webpush.Notification;
import nl.martijndwars.webpush.PushService;
import nl.martijndwars.webpush.Subscription;
import nl.martijndwars.webpush.Subscription.Keys;

@Service
public class WebPushService {

    private static final Logger LOGGER = LoggerFactory.getLogger(WebPushService.class);

    private final WebPushProperties properties;
    private final PushSubscriptionRepository repository;
    private final ObjectMapper objectMapper;

    public WebPushService(
            WebPushProperties properties, PushSubscriptionRepository repository, ObjectMapper objectMapper) {
        this.properties = properties;
        this.repository = repository;
        this.objectMapper = objectMapper;
    }

    public boolean configured() {
        return properties.isConfigured();
    }

    public String publicKey() {
        return properties.vapidPublicKey();
    }

    public void saveSubscription(
            long userId, String endpoint, String p256dh, String auth, String userAgent) {
        repository.upsert(userId, endpoint, p256dh, auth, userAgent);
    }

    public void removeSubscription(long userId, String endpoint) {
        repository.delete(userId, endpoint);
    }

    public boolean userSubscribed(long userId) {
        try {
            return repository.hasAnyForUser(userId);
        } catch (DataAccessException exception) {
            LOGGER.warn("push_subscriptions belum ada atau error: {}", exception.getMessage());
            return false;
        }
    }

    public void sendToUser(long userId, String title, String body, String linkPath) {
        if (!properties.isConfigured() || userId <= 0) {
            return;
        }
        List<PushSubscriptionRepository.PushSubscriptionRow> subs;
        try {
            subs = repository.listForUser(userId);
        } catch (DataAccessException exception) {
            LOGGER.debug("Web Push dilewati (tabel/langganan): {}", exception.getMessage());
            return;
        }
        if (subs.isEmpty()) {
            return;
        }
        String payload;
        try {
            payload = objectMapper.writeValueAsString(
                    new PushPayload(title, body, absoluteUrl(linkPath)));
        } catch (Exception exception) {
            LOGGER.warn("Payload Web Push gagal dibentuk: {}", exception.getMessage());
            return;
        }
        PushService pushService;
        try {
            pushService = newPushService();
        } catch (Exception exception) {
            LOGGER.warn("Web Push tidak siap: {}", exception.getMessage());
            return;
        }
        for (PushSubscriptionRepository.PushSubscriptionRow row : subs) {
            try {
                Subscription subscription = new Subscription(
                        row.endpoint(), new Keys(row.p256dh(), row.auth()));
                Notification notification = new Notification(subscription, payload);
                HttpResponse response = pushService.send(notification);
                int code = response.getStatusLine().getStatusCode();
                if (code == HttpStatus.SC_GONE || code == HttpStatus.SC_NOT_FOUND) {
                    repository.deleteById(row.id());
                } else if (code < 200 || code >= 300) {
                    LOGGER.debug("Web Push HTTP {} untuk user {} endpoint {}", code, userId, row.endpoint());
                }
            } catch (Exception exception) {
                LOGGER.debug("Web Push gagal user {}: {}", userId, exception.getMessage());
            }
        }
    }

    private PushService newPushService() throws Exception {
        PushService pushService = new PushService();
        pushService.setPublicKey(properties.vapidPublicKey());
        pushService.setPrivateKey(properties.vapidPrivateKey());
        pushService.setSubject(properties.vapidSubject());
        return pushService;
    }

    private String absoluteUrl(String linkPath) {
        if (linkPath == null || linkPath.isBlank()) {
            return properties.publicOrigin() + "/";
        }
        String path = linkPath.trim();
        if (path.startsWith("http://") || path.startsWith("https://")) {
            return path;
        }
        if (!path.startsWith("/")) {
            path = "/" + path;
        }
        return properties.publicOrigin() + path;
    }

    private record PushPayload(String title, String body, String url) {
    }
}