package id.go.sireva.auth;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.function.Supplier;

import id.go.sireva.settings.EselonPasswordSettingsController;
import id.go.sireva.settings.EselonPasswordSettingsResponse;
import id.go.sireva.settings.EselonPasswordSettingsService;
import id.go.sireva.settings.EselonPasswordTierResponse;
import id.go.sireva.user.StoredUser;
import id.go.sireva.user.UserController;
import id.go.sireva.user.UserMutationResponse;
import id.go.sireva.user.UserRepository;
import id.go.sireva.user.UserResponse;
import id.go.sireva.user.UserService;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

@ExtendWith(MockitoExtension.class)
class AccountEndpointSessionTest {
    private static final String REQUEST_HEADER = "X-Requested-With";
    private static final String BROWSER_REQUEST = "XMLHttpRequest";

    @Mock UserService users;
    @Mock EselonPasswordSettingsService settings;
    @Mock UserRepository userRepository;
    @Mock UserAccessRepository access;
    @Mock PasswordEncoder passwords;
    AuthSessionService sessions;
    MockMvc mvc;

    @BeforeEach
    void setUp() {
        sessions = new AuthSessionService(userRepository, passwords);
        var authorization = new AccountAuthorizationService(sessions, userRepository, access);
        mvc = MockMvcBuilders.standaloneSetup(
                new UserController(users, sessions, authorization),
                new EselonPasswordSettingsController(settings, sessions, authorization)).build();
    }

    @Test
    void allAccountEndpointsRejectRequestsWithoutSession() throws Exception {
        for (var request : allRequests()) {
            mvc.perform(request.get().header(REQUEST_HEADER, BROWSER_REQUEST))
                    .andExpect(status().isUnauthorized());
            mvc.perform(request.get().cookie(new Cookie("JSESSIONID", "expired-session"))
                            .header(REQUEST_HEADER, BROWSER_REQUEST))
                    .andExpect(status().isUnauthorized());
        }
        verifyNoInteractions(users, settings);
    }

    @Test
    void allAccountEndpointsRejectSessionsInvalidatedByPasswordChange() throws Exception {
        when(passwords.matches("test-password", "old-hash")).thenReturn(true);
        for (var request : allRequests()) {
            when(userRepository.findById(1L))
                    .thenReturn(Optional.of(storedUser("old-hash")))
                    .thenReturn(Optional.of(storedUser("new-hash")));
            MockHttpSession session = newSession();
            mvc.perform(request.get().session(session).header(REQUEST_HEADER, BROWSER_REQUEST))
                    .andExpect(status().isUnauthorized());
            org.junit.jupiter.api.Assertions.assertTrue(session.isInvalid());
        }
        verifyNoInteractions(users, settings);
    }

    @Test
    void allMutationsRequireTheBrowserHeader() throws Exception {
        when(passwords.matches("test-password", "old-hash")).thenReturn(true);
        when(userRepository.findById(1L)).thenReturn(Optional.of(storedUser("old-hash")));
        MockHttpSession session = newSession();
        for (var request : mutationRequests()) {
            mvc.perform(request.get().session(session)).andExpect(status().isForbidden());
            mvc.perform(request.get().session(session).header(REQUEST_HEADER, "invalid"))
                    .andExpect(status().isForbidden());
        }
        verifyNoInteractions(users, settings);
    }

    @Test
    void nonAdminRolesCannotAccessAccountOrPasswordSettings() throws Exception {
        when(passwords.matches("test-password", "old-hash")).thenReturn(true);
        for (String role : List.of("unit_kerja", "pimpinan", "verifikator", "super_admin")) {
            when(userRepository.findById(1L)).thenReturn(Optional.of(storedUser("old-hash", role)));
            MockHttpSession session = newSession();
            for (var request : allRequests()) {
                mvc.perform(request.get().session(session).header(REQUEST_HEADER, BROWSER_REQUEST))
                        .andExpect(status().isForbidden());
            }
        }
        verifyNoInteractions(users, settings);
    }

    @Test
    void assignedRoleOverridesLegacyAdminRole() throws Exception {
        when(passwords.matches("test-password", "old-hash")).thenReturn(true);
        when(userRepository.findById(1L)).thenReturn(Optional.of(storedUser("old-hash")));
        when(access.findRoleAssignmentsForAuthorization(1L)).thenReturn(List.of(
                new UserRoleAssignment(3, "unit_kerja", "Unit", 3, "Unit", "UNIT", 2)));
        MockHttpSession session = newSession();
        for (var request : allRequests()) {
            mvc.perform(request.get().session(session).header(REQUEST_HEADER, BROWSER_REQUEST))
                    .andExpect(status().isForbidden());
        }
        verifyNoInteractions(users, settings);
    }

    @Test
    void assignedAdminCanManageAccountsEvenWithLegacyNonAdminRole() throws Exception {
        when(passwords.matches("test-password", "old-hash")).thenReturn(true);
        when(userRepository.findById(1L)).thenReturn(Optional.of(storedUser("old-hash", "unit_kerja")));
        when(access.findRoleAssignmentsForAuthorization(1L)).thenReturn(List.of(
                new UserRoleAssignment(4, "user_admin", "User Admin", 3, "Unit", "UNIT", 2)));
        when(users.findAll()).thenReturn(List.of());
        mvc.perform(get("/api/users").session(newSession()))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", "no-store"));
        verify(users).findAll();
    }

    @Test
    void roleLookupFailureNeverFallsBackToLegacyAdmin() {
        when(passwords.matches("test-password", "old-hash")).thenReturn(true);
        when(userRepository.findById(1L)).thenReturn(Optional.of(storedUser("old-hash")));
        when(access.findRoleAssignmentsForAuthorization(1L))
                .thenThrow(new DataAccessResourceFailureException("role lookup failed"));
        MockHttpSession session = newSession();
        assertThrows(Exception.class, () -> mvc.perform(post("/api/users/reset-password")
                .contentType(MediaType.APPLICATION_JSON).content("{\"id\":1}")
                .session(session).header(REQUEST_HEADER, BROWSER_REQUEST)));
        verifyNoInteractions(users, settings);
    }

    @Test
    void validRequestsPreserveOperationsAndDisableCaching() throws Exception {
        when(passwords.matches("test-password", "old-hash")).thenReturn(true);
        when(userRepository.findById(1L)).thenReturn(Optional.of(storedUser("old-hash")));
        MockHttpSession session = newSession();
        UserResponse user = new UserResponse(1L, "user", "User", "Unit", 3, 5,
                "unit_kerja", true, false, null);
        UserMutationResponse mutation = new UserMutationResponse(user, "test-password");
        EselonPasswordTierResponse tier = new EselonPasswordTierResponse("Tier", "test-password", "Description");
        EselonPasswordSettingsResponse setting = new EselonPasswordSettingsResponse(tier, tier);
        when(users.findAll()).thenReturn(List.of(user));
        when(users.save(any())).thenReturn(mutation);
        when(users.resetPassword(any())).thenReturn(mutation);
        when(users.delete(eq(1L))).thenReturn(user);
        when(users.setActive(any())).thenReturn(user);
        when(settings.getSettings()).thenReturn(setting);
        when(settings.update(any())).thenReturn(setting);

        var requests = allRequests();
        for (int i = 0; i < requests.size(); i++) {
            var result = mvc.perform(requests.get(i).get().session(session).header(REQUEST_HEADER, BROWSER_REQUEST))
                    .andExpect(status().isOk())
                    .andExpect(header().string("Cache-Control", "no-store"));
            if (i == 0) {
                result.andExpect(jsonPath("$[0].username").value("user"));
            } else if (i >= 1 && i <= 3) {
                result.andExpect(jsonPath("$.one_time_password").value("test-password"));
            } else if (i >= 6) {
                result.andExpect(jsonPath("$.eselon_i.password").value("test-password"));
            }
        }
        verify(users).findAll();
        verify(users, times(2)).save(any());
        verify(users).resetPassword(any());
        verify(users).delete(1L);
        verify(users).setActive(any());
        verify(settings).getSettings();
        verify(settings).update(any());
    }

    private MockHttpSession newSession() {
        MockHttpServletRequest request = new MockHttpServletRequest();
        sessions.start(request, 1L, "test-password");
        return (MockHttpSession) request.getSession(false);
    }

    private StoredUser storedUser(String hash) {
        return storedUser(hash, "user_admin");
    }

    private StoredUser storedUser(String hash, String role) {
        return new StoredUser(1L, "user", hash, null, "User", "Unit", 3, 4, role,
                true, false, LocalDateTime.of(2026, 1, 1, 0, 0));
    }

    private static List<Supplier<MockHttpServletRequestBuilder>> allRequests() {
        return List.of(
                () -> get("/api/users"),
                () -> post("/api/users").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"user\",\"unit_kerja_id\":3,\"role_id\":5}"),
                () -> post("/api/users").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"id\":1,\"username\":\"user\",\"unit_kerja_id\":3,\"role_id\":5}"),
                () -> post("/api/users/reset-password").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"id\":1}"),
                () -> delete("/api/users").contentType(MediaType.APPLICATION_JSON).content("{\"id\":1}"),
                () -> patch("/api/users/status").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"id\":1,\"is_active\":false}"),
                () -> get("/api/settings/eselon-passwords"),
                () -> put("/api/settings/eselon-passwords").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"eselon_i\":\"test-one\",\"eselon_ii\":\"test-two\"}"));
    }

    private static List<Supplier<MockHttpServletRequestBuilder>> mutationRequests() {
        var requests = allRequests();
        return List.of(requests.get(1), requests.get(2), requests.get(3), requests.get(4),
                requests.get(5), requests.get(7));
    }
}
