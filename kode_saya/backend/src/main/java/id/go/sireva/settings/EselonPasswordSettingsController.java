package id.go.sireva.settings;

import id.go.sireva.auth.AccountAuthorizationService;
import id.go.sireva.auth.AuthSessionService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/settings/eselon-passwords")
public class EselonPasswordSettingsController {
    private final EselonPasswordSettingsService service;
    private final AuthSessionService sessions;
    private final AccountAuthorizationService authorization;

    public EselonPasswordSettingsController(EselonPasswordSettingsService service, AuthSessionService sessions,
            AccountAuthorizationService authorization) {
        this.service = service;
        this.sessions = sessions;
        this.authorization = authorization;
    }

    @GetMapping
    public ResponseEntity<EselonPasswordSettingsResponse> get(HttpServletRequest request) {
        authorization.requireUserAdmin(request);
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.getSettings());
    }

    @PutMapping
    public ResponseEntity<EselonPasswordSettingsResponse> update(
            @Valid @RequestBody UpdateEselonPasswordSettingsRequest body, HttpServletRequest request,
            @RequestHeader(value = "X-Requested-With", required = false) String requestedWith) {
        authorization.requireUserAdmin(request);
        sessions.requireBrowserRequest(requestedWith);
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.update(body));
    }
}
