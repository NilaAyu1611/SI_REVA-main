package id.go.sireva.auth;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;

import id.go.sireva.user.StoredUser;
import id.go.sireva.user.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {
    @Mock
    private UserRepository userRepository;

    @Mock
    private UserAccessRepository userAccessRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    private AuthService authService;

    @BeforeEach
    void setUp() {
        authService = new AuthService(userRepository, userAccessRepository, passwordEncoder);
    }

    @Test
    void loginReturnsUserWithoutPasswordHashWhenCredentialsMatch() {
        when(userRepository.findAllByUsernameKey("alice")).thenReturn(java.util.List.of(user()));
        when(passwordEncoder.matches("secret", "password-hash")).thenReturn(true);
        when(userAccessRepository.findRoleAssignmentsByUserId(1L)).thenReturn(List.of());
        when(userAccessRepository.findPermissionsByUserId(1L)).thenReturn(List.of());

        LoginResponse response = authService.login(new LoginRequest("alice", "secret"));

        assertTrue(response.success());
        assertEquals("alice", response.user().username());
        assertEquals("Alice", response.user().alias());
        assertEquals("user_admin", response.user().roleKode());
        assertFalse(Arrays.stream(response.user().getClass().getRecordComponents())
                .anyMatch(component -> {
                    String name = component.getName().toLowerCase();
                    return name.contains("password") && !name.equals("mustchangepassword");
                }));
        verify(passwordEncoder).matches("secret", "password-hash");
    }

    @Test
    void loginPrefersUserRolesOverLegacyFields() {
        when(userRepository.findAllByUsernameKey("alice")).thenReturn(java.util.List.of(user()));
        when(passwordEncoder.matches("secret", "password-hash")).thenReturn(true);
        when(userAccessRepository.findRoleAssignmentsByUserId(1L)).thenReturn(List.of(
                new UserRoleAssignment(5, "verifikator", "Verifikator", 10, "Biro Perencanaan dan Keuangan",
                        "BIRO_RENKEU", 2)));
        when(userAccessRepository.findPermissionsByUserId(1L)).thenReturn(List.of(
                new UserPermissionGrant("dashboard.view", "dashboard", "VIEW_ONLY", "ALL_UNITS", null)));

        LoginResponse response = authService.login(new LoginRequest("alice", "secret"));

        assertTrue(response.success());
        assertEquals("verifikator", response.user().roleKode());
        assertEquals(5, response.user().roleId());
        assertEquals(10, response.user().unitKerjaId());
        assertEquals("Biro Perencanaan dan Keuangan", response.user().unitKerja());
        assertEquals(1, response.user().roles().size());
        assertEquals(1, response.user().permissions().size());
    }

    @Test
    void loginFailsWhenPasswordDoesNotMatch() {
        when(userRepository.findAllByUsernameKey("alice")).thenReturn(java.util.List.of(user()));
        when(passwordEncoder.matches("wrong", "password-hash")).thenReturn(false);

        LoginResponse response = authService.login(new LoginRequest("alice", "wrong"));

        assertFalse(response.success());
        assertNull(response.user());
    }

    @Test
    void loginFailsWhenUserDoesNotExist() {
        when(userRepository.findAllByUsernameKey("missing")).thenReturn(List.of());

        LoginResponse response = authService.login(new LoginRequest("missing", "secret"));

        assertFalse(response.success());
        verify(passwordEncoder, never()).matches("secret", "password-hash");
    }

    @Test
    void bcryptLoginAndSelfPasswordChangeRemainSupported() {
        var bcrypt = new BCryptPasswordEncoder();
        String oldHash = bcrypt.encode("old-test-password");
        StoredUser existing = new StoredUser(1L, "alice", oldHash, null, "Alice", "Unit A", 10, 4,
                "user_admin", true, false, LocalDateTime.of(2026, 1, 1, 0, 0));
        when(userRepository.findAllByUsernameKey("alice")).thenReturn(List.of(existing));
        when(userRepository.findById(1L)).thenReturn(Optional.of(existing));
        when(userRepository.updatePasswordAfterUserChange(eq(1L), anyString())).thenReturn(true);
        var service = new AuthService(userRepository, userAccessRepository, bcrypt);

        assertTrue(service.login(new LoginRequest("alice", "old-test-password")).success());
        service.changePassword(new ChangePasswordRequest(1L, "old-test-password", "new-test-password"));
        var hash = org.mockito.ArgumentCaptor.forClass(String.class);
        verify(userRepository).updatePasswordAfterUserChange(eq(1L), hash.capture());
        assertTrue(bcrypt.matches("new-test-password", hash.getValue()));
        assertFalse(bcrypt.matches("old-test-password", hash.getValue()));
    }

    private StoredUser user() {
        return new StoredUser(1L, "alice", "password-hash", null, "Alice", "Unit A", null, 2, "admin", true, false,
                LocalDateTime.of(2026, 1, 1, 0, 0));
    }
}
