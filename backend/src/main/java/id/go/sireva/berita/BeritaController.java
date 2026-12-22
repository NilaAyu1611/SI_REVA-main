package id.go.sireva.berita;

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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * GET publik (beranda dan halaman berita sebelum login). POST/PUT/DELETE hanya Super Admin.
 */
@RestController
@RequestMapping("/api/berita")
public class BeritaController {
    private final BeritaService service;
    private final KinerjaAuthorizationService kinerjaAuth;
    private final AuthSessionService sessions;

    public BeritaController(BeritaService service, KinerjaAuthorizationService kinerjaAuth,
            AuthSessionService sessions) {
        this.service = service;
        this.kinerjaAuth = kinerjaAuth;
        this.sessions = sessions;
    }

    @GetMapping
    public List<Berita> list(@RequestParam(value = "limit", required = false) Integer limit) {
        return service.findAll(limit);
    }

    @GetMapping("/{id}")
    public Berita detail(@PathVariable long id) {
        return service.findById(id);
    }

    @PostMapping
    public ResponseEntity<Berita> create(@RequestBody BeritaRequest body, HttpServletRequest request,
            @RequestHeader(value = "X-Requested-With", required = false) String requestedWith) {
        requireSuperAdmin(request, requestedWith);
        return ResponseEntity.ok(service.create(body, sessions.requireUserId(request)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Berita> update(@PathVariable long id, @RequestBody BeritaRequest body,
            HttpServletRequest request,
            @RequestHeader(value = "X-Requested-With", required = false) String requestedWith) {
        requireSuperAdmin(request, requestedWith);
        return ResponseEntity.ok(service.update(id, body));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Berita> delete(@PathVariable long id, HttpServletRequest request,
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
