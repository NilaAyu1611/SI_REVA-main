package id.go.sireva.auth;

import jakarta.validation.Valid;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthService authService;
    private final AuthSessionService sessions;
    private final LoginAttemptLimiter loginAttempts;

    public AuthController(AuthService authService, AuthSessionService sessions, LoginAttemptLimiter loginAttempts) {
        this.authService = authService;
        this.sessions = sessions;
        this.loginAttempts = loginAttempts;
    }

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(@Valid @RequestBody LoginRequest request,
            HttpServletRequest servletRequest,
            @RequestHeader(value = "X-Requested-With", required = false) String requestedWith) {
        sessions.requireBrowserRequest(requestedWith);
        loginAttempts.beforeLoginAttempt(servletRequest);
        LoginResponse response = authService.login(request);
        if (response.success()) {
            loginAttempts.onLoginSuccess(servletRequest);
            sessions.start(servletRequest, response.user().id(), request.password());
        } else {
            loginAttempts.onLoginFailure(servletRequest);
        }
        return ResponseEntity.ok(response);
    }

    @GetMapping("/me")
    public ResponseEntity<ProfileResponse> me(HttpServletRequest request) {
        long userId = sessions.requireUserId(request);
        return authService.profile(userId)
                .map(ProfileResponse::found)
                .map(ResponseEntity::ok)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sesi berakhir."));
    }

    @PutMapping("/change-password")
    public ResponseEntity<java.util.Map<String, Object>> changePassword(
            @Valid @RequestBody ChangePasswordRequest request, HttpServletRequest servletRequest,
            @RequestHeader(value = "X-Requested-With", required = false) String requestedWith) {
        sessions.requireBrowserRequest(requestedWith);
        long userId = sessions.requireUserId(servletRequest);
        if (userId != request.userId()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Pengguna tidak sesuai dengan sesi.");
        }
        authService.changePassword(request);
        sessions.start(servletRequest, userId, request.newPassword().trim());
        return ResponseEntity.ok(java.util.Map.of(
                "success", true,
                "message", "Password berhasil diubah."));
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(HttpServletRequest request,
            @RequestHeader(value = "X-Requested-With", required = false) String requestedWith) {
        sessions.requireBrowserRequest(requestedWith);
        HttpSession session = request.getSession(false);
        if (session != null) session.invalidate();
        return ResponseEntity.noContent().build();
    }
}