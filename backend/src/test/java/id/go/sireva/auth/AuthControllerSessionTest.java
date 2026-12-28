package id.go.sireva.auth;

import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNotSame;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDateTime;
import java.util.List;

import id.go.sireva.user.StoredUser;
import id.go.sireva.user.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

@ExtendWith(MockitoExtension.class)
class AuthControllerSessionTest {
    private static final MediaType JSON = MediaType.APPLICATION_JSON;

    @Mock AuthService auth;
    @Mock UserRepository users;
    @Mock PasswordEncoder passwords;
    MockMvc mvc;

    @BeforeEach
    void setUp() {
        mvc = MockMvcBuilders.standaloneSetup(
                        new AuthController(auth, new AuthSessionService(users, passwords), new LoginAttemptLimiter()))
                .build();
    }

    @Test
    void sessionIdentityCannotBeChangedByRequestParameterAndLogoutInvalidatesIt() throws Exception {
        AuthUserResponse user = new AuthUserResponse(1L, "user", "User", "Unit", 3, 5,
                "Unit", "unit_kerja", false, List.of(), List.of());
        when(auth.login(any())).thenReturn(LoginResponse.succeeded(user));
        when(users.findById(1L)).thenReturn(java.util.Optional.of(user("hash", true)));
        when(passwords.matches("secret", "hash")).thenReturn(true);
        when(auth.profile(1L)).thenReturn(java.util.Optional.of(user));
        MockHttpSession old = new MockHttpSession();
        MvcResult loginResult = mvc.perform(post("/api/auth/login").session(old)
                        .header("X-Requested-With", "XMLHttpRequest")
                        .contentType(JSON)
                        .content("{\"usernameOrEmail\":\"user\",\"password\":\"secret\"}"))
                .andExpect(status().isOk())
                .andReturn();
        MockHttpSession session = (MockHttpSession) loginResult.getRequest().getSession(false);
        assertNotNull(session, "login harus membuat sesi HTTP");
        assertTrue(old.isInvalid());
        assertNotSame(old, session);

        mvc.perform(get("/api/auth/me").session(session).param("user_id", "999"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.id").value(1));
        mvc.perform(post("/api/auth/logout").session(session).header("X-Requested-With", "XMLHttpRequest"))
                .andExpect(status().isNoContent());
        assertTrue(session.isInvalid());
        mvc.perform(get("/api/auth/me")).andExpect(status().isUnauthorized());
    }

    @Test
    @SuppressWarnings("unchecked")
    void changedPasswordOrDisabledAccountInvalidatesSession() {
        AuthSessionService sessions = new AuthSessionService(users, passwords);
        org.springframework.mock.web.MockHttpServletRequest request =
                new org.springframework.mock.web.MockHttpServletRequest();
        when(users.findById(1L)).thenReturn(java.util.Optional.of(user("hash", true)),
                java.util.Optional.of(user("changed", true)));
        when(passwords.matches("secret", "hash")).thenReturn(true);
        sessions.start(request, 1, "secret");
        org.junit.jupiter.api.Assertions.assertThrows(
                org.springframework.web.server.ResponseStatusException.class, () -> sessions.requireUserId(request));
        assertTrue(request.getSession(false) == null);
    }

    @Test
    void mutationRequiresBrowserHeaderAndPasswordChangeRequiresSameIdentity() throws Exception {
        mvc.perform(post("/api/auth/login").contentType(JSON)
                        .content("{\"usernameOrEmail\":\"user\",\"password\":\"secret\"}"))
                .andExpect(status().isForbidden());
        verify(auth, never()).login(any());

        when(users.findById(1L)).thenReturn(java.util.Optional.of(user("hash", true)));
        when(passwords.matches("secret", "hash")).thenReturn(true);
        org.springframework.mock.web.MockHttpServletRequest request =
                new org.springframework.mock.web.MockHttpServletRequest();
        new AuthSessionService(users, passwords).start(request, 1, "secret");
        MockHttpSession changeSession = (MockHttpSession) request.getSession(false);
        assertNotNull(changeSession, "sesi change-password");
        mvc.perform(put("/api/auth/change-password").session(changeSession)
                        .header("X-Requested-With", "XMLHttpRequest")
                        .contentType(JSON)
                        .content("{\"user_id\":2,\"current_password\":\"secret\",\"new_password\":\"newsecret\"}"))
                .andExpect(status().isForbidden());
        verify(auth, never()).changePassword(any());
    }

    private StoredUser user(String hash, boolean active) {
        return new StoredUser(1L, "user", hash, null, "User", "Unit", 3, 5, "unit_kerja",
                active, false, LocalDateTime.of(2026, 1, 1, 0, 0));
    }
}