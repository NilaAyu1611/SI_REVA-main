package id.go.sireva.auth;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Locale;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.server.ResponseStatusException;

/**
 * Lapisan minimum: seluruh /api/** wajib sesi valid, kecuali login/logout dan preflight CORS.
 * Otorisasi peran/unit tetap di controller/service (tidak menggantikan F1–F7).
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 20)
public class ApiSessionAuthenticationFilter extends OncePerRequestFilter {
    /**
     * GET read-only untuk halaman Cascading Kinerja publik (tanpa login).
     * Mutasi (POST/PUT/DELETE) pada path ini tetap memerlukan sesi.
     */
    static final List<String> PUBLIC_CASCADING_GET_PREFIXES = List.of(
            "/api/sasaran-strategis",
            "/api/sasaran-program",
            "/api/sasaran-kegiatan",
            "/api/indikator-strategis",
            "/api/indikator-program",
            "/api/rencana-aksi",
            "/api/pemantauan-sasaran-strategis",
            "/api/pemantauan-program",
            "/api/pemantauan-kegiatan",
            "/api/pemantauan-rencana-aksi",
            "/api/kinerja-level-laporan",
            "/api/unit-kerja");

    private final AuthSessionService sessions;

    public ApiSessionAuthenticationFilter(AuthSessionService sessions) {
        this.sessions = sessions;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = normalizePath(request);
        return path == null || !path.startsWith("/api/");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        if (isPublicRequest(request)) {
            filterChain.doFilter(request, response);
            return;
        }
        try {
            sessions.requireUserId(request);
        } catch (ResponseStatusException ex) {
            writeUnauthorized(response, ex);
            return;
        }
        filterChain.doFilter(request, response);
    }

    static boolean isPublicRequest(HttpServletRequest request) {
        String method = request.getMethod() == null ? "" : request.getMethod().trim().toUpperCase(Locale.ROOT);
        if ("OPTIONS".equals(method)) {
            return true;
        }
        String path = normalizePath(request);
        if (path == null) {
            return false;
        }
        if ("POST".equals(method) && "/api/auth/login".equals(path)) {
            return true;
        }
        if ("POST".equals(method) && "/api/auth/logout".equals(path)) {
            return true;
        }
        if ("GET".equals(method) && matchesPublicCascadingGetPrefix(path)) {
            return true;
        }
        // Daftar Dokumen tampil di halaman publik (sebelum login); hanya baca.
        if ("GET".equals(method) && "/api/dokumen".equals(path)) {
            return true;
        }
        if ("GET".equals(method) && "/api/dokumen/kategori".equals(path)) {
            return true;
        }
        // Berita (beranda + halaman daftar/detail) tampil publik; hanya path baca yang eksplisit.
        if ("GET".equals(method) && isPublicBeritaReadPath(path)) {
            return true;
        }
        // Visi/misi/tujuan halaman publik — periode Renstra aktif, hanya baca.
        if ("GET".equals(method) && "/api/visi-misi-tujuan/public".equals(path)) {
            return true;
        }
        return false;
    }

    /** Hanya daftar berita, detail by id numerik, atau file gambar yang sudah disimpan. */
    static boolean isPublicBeritaReadPath(String path) {
        if (path == null || path.isBlank()) {
            return false;
        }
        if ("/api/berita".equals(path)) {
            return true;
        }
        if (path.matches("/api/berita/\\d+")) {
            return true;
        }
        return path.startsWith("/api/berita/gambar/files/")
                && !path.substring("/api/berita/gambar/files/".length()).isBlank();
    }

    static boolean matchesPublicCascadingGetPrefix(String path) {
        if (path == null || path.isBlank()) {
            return false;
        }
        for (String prefix : PUBLIC_CASCADING_GET_PREFIXES) {
            if (path.equals(prefix) || path.startsWith(prefix + "/")) {
                return true;
            }
        }
        return false;
    }

    static String normalizePath(HttpServletRequest request) {
        if (request == null) {
            return null;
        }
        String uri = request.getRequestURI();
        if (uri == null || uri.isBlank()) {
            return null;
        }
        String context = request.getContextPath();
        if (context != null && !context.isBlank() && uri.startsWith(context)) {
            uri = uri.substring(context.length());
        }
        if (!uri.startsWith("/")) {
            uri = "/" + uri;
        }
        int query = uri.indexOf('?');
        if (query >= 0) {
            uri = uri.substring(0, query);
        }
        return uri;
    }

    private static void writeUnauthorized(HttpServletResponse response, ResponseStatusException ex)
            throws IOException {
        HttpStatus status = HttpStatus.resolve(ex.getStatusCode().value());
        if (status == null) {
            status = HttpStatus.UNAUTHORIZED;
        }
        response.setStatus(status.value());
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        String message = ex.getReason() == null ? "Sesi berakhir. Silakan masuk kembali." : ex.getReason();
        String escaped = message.replace("\\", "\\\\").replace("\"", "\\\"");
        response.getWriter().write("{\"message\":\"" + escaped + "\"}");
    }
}