package id.go.sireva.user;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDateTime;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

import id.go.sireva.settings.EselonPasswordSettingsService;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {
    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private EselonPasswordSettingsService eselonPasswordSettings;

    private UserService userService;

    @BeforeEach
    void setUp() {
        userService = new UserService(userRepository, passwordEncoder, eselonPasswordSettings);
        lenient().when(userRepository.isRoleAllowedForUnit(org.mockito.ArgumentMatchers.any(), anyString()))
                .thenReturn(true);
    }

    @Test
    void createHashesPasswordAndReturnsAssignedPassword() {
        SaveUserRequest request = new SaveUserRequest(null, "alice", "secret", "Alice", "Unit A", 10, 2, "admin", true);
        when(userRepository.existsByUsernameKey("alice", null)).thenReturn(false);
        when(passwordEncoder.encode("secret")).thenReturn("password-hash");
        when(userRepository.findRoleKode(2)).thenReturn(Optional.of("pimpinan"));
        when(userRepository.findUnitKerjaName(10)).thenReturn(Optional.of("Unit A"));
        when(userRepository.findUnitKerjaLevel(10)).thenReturn(Optional.of(1));
        when(userRepository.create(eq("alice"), eq("password-hash"), eq("Alice"), eq("Unit A"), eq(10), eq(2),
                eq("pimpinan"), eq(true), eq(false))).thenReturn(Optional.of(user("password-hash", false)));

        UserMutationResponse response = userService.save(request);

        assertEquals("secret", response.oneTimePassword());
        assertEquals("alice", response.user().username());
        assertEquals(false, response.user().mustChangePassword());
        verify(passwordEncoder).encode("secret");
    }

    @Test
    void editDoesNotChangePassword() {
        SaveUserRequest request = new SaveUserRequest(1L, "alice", "", "Alice Updated", "Unit A", 10, 2, "admin", true);
        when(userRepository.existsByUsernameKey("alice", 1L)).thenReturn(false);
        when(userRepository.findRoleKode(2)).thenReturn(Optional.of("pimpinan"));
        when(userRepository.findUnitKerjaName(10)).thenReturn(Optional.of("Unit A"));
        when(userRepository.update(1L, "alice", "Alice Updated", "Unit A", 10, 2, "pimpinan", true))
                .thenReturn(Optional.of(user("password-hash", false)));

        UserMutationResponse response = userService.save(request);

        assertNull(response.oneTimePassword());
        verify(passwordEncoder, never()).encode(anyString());
    }

    @Test
    void unknownRoleIdIsRejected() {
        SaveUserRequest request = new SaveUserRequest(null, "alice", "secret", "Alice", "Unit A", 10, 99, "admin", true);
        when(userRepository.findRoleKode(99)).thenReturn(Optional.empty());

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> userService.save(request));

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        verify(userRepository, never()).create(anyString(), anyString(), anyString(), anyString(), any(), any(),
                anyString(), anyBoolean(), anyBoolean());
    }

    @Test
    void blankPasswordUsesEselonDefaultForUnitLevel() {
        SaveUserRequest request = new SaveUserRequest(null, "alice", " ", "Alice", "Unit A", 10, 2, "admin", true);
        when(userRepository.existsByUsernameKey("alice", null)).thenReturn(false);
        when(eselonPasswordSettings.passwordForUnitLevel(2)).thenReturn(EselonDefaultPassword.ESELON_II);
        when(passwordEncoder.encode(EselonDefaultPassword.ESELON_II)).thenReturn("password-hash");
        when(userRepository.findRoleKode(2)).thenReturn(Optional.of("pimpinan"));
        when(userRepository.findUnitKerjaName(10)).thenReturn(Optional.of("Unit A"));
        when(userRepository.findUnitKerjaLevel(10)).thenReturn(Optional.of(2));
        when(userRepository.create(eq("alice"), eq("password-hash"), eq("Alice"), eq("Unit A"), eq(10), eq(2),
                eq("pimpinan"), eq(true), eq(false))).thenReturn(Optional.of(user("password-hash", false)));

        UserMutationResponse response = userService.save(request);

        assertEquals(EselonDefaultPassword.ESELON_II, response.oneTimePassword());
        verify(passwordEncoder).encode(EselonDefaultPassword.ESELON_II);
    }

    @Test
    void resetPasswordUsesEselonDefaultWithoutForceChange() {
        StoredUser existing = user("old-hash", false);
        when(userRepository.findById(1L)).thenReturn(Optional.of(existing));
        when(userRepository.findUnitKerjaLevel(existing.unitKerjaId())).thenReturn(Optional.of(1));
        when(eselonPasswordSettings.passwordForUnitLevel(1)).thenReturn(EselonDefaultPassword.ESELON_I);
        when(passwordEncoder.encode(EselonDefaultPassword.ESELON_I)).thenReturn("password-hash");
        when(userRepository.applyPasswordReset(eq(1L), eq("password-hash"), eq(false)))
                .thenReturn(Optional.of(user("password-hash", false)));

        UserMutationResponse response = userService.resetPassword(new ResetPasswordRequest(1L, null));

        assertEquals(EselonDefaultPassword.ESELON_I, response.oneTimePassword());
        assertEquals(false, response.user().mustChangePassword());
    }

    @Test
    void deleteReturnsDeletedUser() {
        when(userRepository.deleteById(1L)).thenReturn(Optional.of(user("password-hash", false)));

        UserResponse response = userService.delete(1L);

        assertEquals(1L, response.id());
        assertEquals("alice", response.username());
    }

    private StoredUser user(String passwordHash, boolean mustChange) {
        return new StoredUser(1L, "alice", passwordHash, null, "Alice", "Unit A", 10, 2, "admin", true, mustChange,
                LocalDateTime.of(2026, 1, 1, 0, 0));
    }
}
