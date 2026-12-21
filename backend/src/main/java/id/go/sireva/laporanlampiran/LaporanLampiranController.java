package id.go.sireva.laporanlampiran;

import java.nio.file.Files;
import java.util.Map;

import id.go.sireva.auth.KinerjaAuthorizationService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.core.io.FileSystemResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/laporan-lampiran")
public class LaporanLampiranController {
    private final LaporanLampiranService service;
    private final KinerjaAuthorizationService kinerjaAuth;

    public LaporanLampiranController(LaporanLampiranService service, KinerjaAuthorizationService kinerjaAuth) {
        this.service = service;
        this.kinerjaAuth = kinerjaAuth;
    }

    @PostMapping("/upload")
    public Map<String, String> upload(@RequestParam("file") MultipartFile file, HttpServletRequest request) {
        kinerjaAuth.requireUser(request);
        return service.save(file);
    }

    @GetMapping("/files/{storedName}")
    public ResponseEntity<FileSystemResource> download(@PathVariable String storedName, HttpServletRequest request)
            throws Exception {
        kinerjaAuth.requireUser(request);
        LaporanLampiranService.StoredFile stored = service.open(storedName);
        FileSystemResource body = new FileSystemResource(stored.path());
        String downloadName = storedName;
        try {
            String probe = Files.probeContentType(stored.path());
            if (probe == null) {
                probe = stored.mediaType().toString();
            }
        } catch (Exception ignored) {
            /* keep */
        }
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_TYPE, stored.mediaType().toString())
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + downloadName + "\"")
                .body(body);
    }
}