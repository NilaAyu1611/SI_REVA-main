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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/dokumen/kategori")
public class DokumenKategoriController {
    private final DokumenKategoriService service;
    private final KinerjaAuthorizationService kinerjaAuth;
    private final AuthSessionService sessions;

    public DokumenKategoriController(DokumenKategoriService service, KinerjaAuthorizationService kinerjaAuth,
            AuthSessionService sessions) {
        this.service = service;
        this.kinerjaAuth = kinerjaAuth;
        this.sessions = sessions;
    }

    /** Publik: hanya kategori aktif (filter & form dokumen). */
    @GetMapping
    public List<DokumenKategori> list(@RequestParam(defaultValue = "false") boolean all) {
        if (all) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.BAD_REQUEST, "Gunakan sesi admin untuk melihat semua kategori.");
        }
        return service.listForPublic();
    }

    /** Super Admin: semua kategori termasuk nonaktif. */
    @GetMapping("/admin")
    public List<DokumenKategori> listAdmin(HttpServletRequest request,
            @RequestHeader(value = "X-Requested-With", required = false) String requestedWith) {
        requireSuperAdmin(request, requestedWith);
        return service.listAllAdmin();
    }

    @PostMapping
    public ResponseEntity<DokumenKategori> create(@RequestBody DokumenKategoriRequest body,
            HttpServletRequest request,
            @RequestHeader(value = "X-Requested-With", required = false) String requestedWith) {
        requireSuperAdmin(request, requestedWith);
        return ResponseEntity.ok(service.create(body));
    }

    @PutMapping("/{id}")
    public ResponseEntity<DokumenKategori> update(@PathVariable long id, @RequestBody DokumenKategoriRequest body,
            HttpServletRequest request,
            @RequestHeader(value = "X-Requested-With", required = false) String requestedWith) {
        requireSuperAdmin(request, requestedWith);
        return ResponseEntity.ok(service.update(id, body));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<DokumenKategori> delete(@PathVariable long id, HttpServletRequest request,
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