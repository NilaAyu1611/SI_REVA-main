package id.go.sireva.dokumen;

import java.util.List;

import id.go.sireva.auth.AuthSessionService;
import id.go.sireva.auth.AuthUserResponse;
import id.go.sireva.auth.KinerjaAuthorizationService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * GET publik (halaman Dokumen sebelum login). POST/PUT/DELETE hanya Super Admin.
 */
@RestController
@RequestMapping("/api/dokumen")
public class DokumenController {
    private final DokumenService service;
    private final KinerjaAuthorizationService kinerjaAuth;
    private final AuthSessionService sessions;

    public DokumenController(DokumenService service, KinerjaAuthorizationService kinerjaAuth,
            AuthSessionService sessions) {
        this.service = service;
        this.kinerjaAuth = kinerjaAuth;
        this.sessions = sessions;
    }

    @GetMapping
    public List<Dokumen> list() {
        return service.findAll();
    }

    @PostMapping
    public ResponseEntity<Dokumen> create(@RequestBody DokumenRequest body, HttpServletRequest request,
            @RequestHeader(value = "X-Requested-With", required = false) String requestedWith) {
        AuthUserResponse user = requireSuperAdmin(request, requestedWith);
        return ResponseEntity.ok(service.create(body, sessions.requireUserId(request)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Dokumen> update(@PathVariable long id, @RequestBody DokumenRequest body,
            HttpServletRequest request,
            @RequestHeader(value = "X-Requested-With", required = false) String requestedWith) {
        requireSuperAdmin(request, requestedWith);
        return ResponseEntity.ok(service.update(id, body));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Dokumen> delete(@PathVariable long id, HttpServletRequest request,
            @RequestHeader(value = "X-Requested-With", required = false) String requestedWith) {
        requireSuperAdmin(request, requestedWith);
        return ResponseEntity.ok(service.delete(id));
    }

    private AuthUserResponse requireSuperAdmin(HttpServletRequest request, String requestedWith) {
        AuthUserResponse user = kinerjaAuth.requireUser(request);
        kinerjaAuth.requireSuperAdmin(user);
        sessions.requireBrowserRequest(requestedWith);
        return user;
    }
}
