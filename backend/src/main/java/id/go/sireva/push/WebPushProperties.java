package id.go.sireva.push;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class WebPushProperties {

    @Value("${sireva.web-push.vapid-public-key:}")
    private String vapidPublicKey;

    @Value("${sireva.web-push.vapid-private-key:}")
    private String vapidPrivateKey;

    @Value("${sireva.web-push.vapid-subject:mailto:admin@sireva.local}")
    private String vapidSubject;

    @Value("${sireva.web-push.public-origin:http://127.0.0.1:3000}")
    private String publicOrigin;

    public boolean isConfigured() {
        return vapidPublicKey != null
                && !vapidPublicKey.isBlank()
                && vapidPrivateKey != null
                && !vapidPrivateKey.isBlank();
    }

    public String vapidPublicKey() {
        return vapidPublicKey == null ? "" : vapidPublicKey.trim();
    }

    public String vapidPrivateKey() {
        return vapidPrivateKey == null ? "" : vapidPrivateKey.trim();
    }

    public String vapidSubject() {
        return vapidSubject == null || vapidSubject.isBlank()
                ? "mailto:admin@sireva.local"
                : vapidSubject.trim();
    }

    public String publicOrigin() {
        String o = publicOrigin == null ? "" : publicOrigin.trim();
        if (o.isEmpty()) {
            return "http://127.0.0.1:3000";
        }
        return o.replaceAll("/+$", "");
    }
}