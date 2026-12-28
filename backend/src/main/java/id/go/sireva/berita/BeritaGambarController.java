package id.go.sireva.berita;

import java.util.Map;

import id.go.sireva.auth.AuthSessionService;
import id.go.sireva.auth.AuthUserResponse;
import id.go.sireva.auth.KinerjaAuthorizationService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.core.io.FileSystemResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/berita/gambar")
public class BeritaGambarController {
    private final BeritaGambarService gambarService;
    private final KinerjaAuthorizationService kinerjaAuth;
    private final AuthSessionService sessions;

    public BeritaGambarController(BeritaGambarService gambarService, KinerjaAuthorizationService kinerjaAuth,
            AuthSessionService sessions) {
        this.gambarService = gambarService;
        this.kinerjaAuth = kinerjaAuth;
        this.sessions = sessions;
    }

    @PostMapping("/upload")
    public Map<String, String> upload(@RequestParam("file") MultipartFile file, HttpServletRequest request,
            @RequestHeader(value = "X-Requested-With", required = false) String requestedWith) {
        requireSuperAdmin(request, requestedWith);
        return gambarService.save(file);
    }

    /** Cover berita — dibaca halaman publik tanpa login. */
    @GetMapping("/files/{storedName}")
    public ResponseEntity<FileSystemResource> serve(@PathVariable String storedName) {
        BeritaGambarService.StoredFile stored = gambarService.open(storedName);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_TYPE, stored.mediaType().toString())
                .header(HttpHeaders.CACHE_CONTROL, "public, max-age=86400")
                .body(new FileSystemResource(stored.path()));
    }

    private AuthUserResponse requireSuperAdmin(HttpServletRequest request, String requestedWith) {
        AuthUserResponse user = kinerjaAuth.requireUser(request);
        kinerjaAuth.requireSuperAdmin(user);
        sessions.requireBrowserRequest(requestedWith);
        return user;
    }
}