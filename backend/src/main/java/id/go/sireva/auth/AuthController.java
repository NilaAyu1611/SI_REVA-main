package id.go.sireva.auth;

import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }

    /**
     * Refreshes role/permission payload from the database for an already logged-in client.
     * The frontend passes {@code user_id} from the sireva_user cookie until session tokens exist.
     */
    @GetMapping("/me")
    public ResponseEntity<ProfileResponse> me(@RequestParam(name = "user_id") long userId) {
        return authService.profile(userId)
                .map(ProfileResponse::found)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.ok(ProfileResponse.notFound()));
    }

    @PutMapping("/change-password")
    public ResponseEntity<java.util.Map<String, Object>> changePassword(
            @Valid @RequestBody ChangePasswordRequest request) {
        authService.changePassword(request);
        return ResponseEntity.ok(java.util.Map.of(
                "success", true,
                "message", "Password berhasil diubah."));
    }
}