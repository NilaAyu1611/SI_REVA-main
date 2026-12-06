package id.go.sireva.auth;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.function.Supplier;

import id.go.sireva.laporankinerjatahunan.LaporanKinerjaTahunanController;
import id.go.sireva.laporankinerjatahunan.LaporanKinerjaTahunanService;
import id.go.sireva.laporankinerjatriwulan.LaporanKinerjaTriwulanController;
import id.go.sireva.laporankinerjatriwulan.LaporanKinerjaTriwulanService;
import id.go.sireva.user.StoredUser;
import id.go.sireva.user.UserRepository;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

@ExtendWith(MockitoExtension.class)
class ReportEndpointSessionTest {
    @Mock LaporanKinerjaTriwulanService quarterly;
    @Mock LaporanKinerjaTahunanService annual;
    @Mock UserRepository users;
    @Mock PasswordEncoder passwords;
    AuthSessionService sessions;
    MockMvc mvc;

    @BeforeEach
    void setUp() {
        sessions = new AuthSessionService(users, passwords);
        mvc = MockMvcBuilders.standaloneSetup(
                new LaporanKinerjaTriwulanController(quarterly, sessions),
                new LaporanKinerjaTahunanController(annual, sessions)).build();
    }

    @Test
    void allEndpointsRejectMissingAndExpiredSessions() throws Exception {
        for (var request : requests()) {
            mvc.perform(request.get()).andExpect(status().isUnauthorized());
            mvc.perform(request.get().cookie(new Cookie("JSESSIONID", "expired-session")))
                    .andExpect(status().isUnauthorized());
        }
        verifyNoInteractions(quarterly, annual);
    }

    @Test
    void allEndpointsRejectSessionsInvalidatedByPasswordChange() throws Exception {
        when(passwords.matches("test-password", "old-hash")).thenReturn(true);
        for (var request : requests()) {
            when(users.findById(1L)).thenReturn(Optional.of(user("old-hash")), Optional.of(user("new-hash")));
            MockHttpSession session = newSession();
            mvc.perform(request.get().session(session)).andExpect(status().isUnauthorized());
            assertTrue(session.isInvalid());
        }
        verifyNoInteractions(quarterly, annual);
    }

    @Test
    void validSessionPreservesEachReportOperation() throws Exception {
        when(passwords.matches("test-password", "old-hash")).thenReturn(true);
        when(users.findById(1L)).thenReturn(Optional.of(user("old-hash")));
        MockHttpSession session = newSession();
        for (var request : requests()) {
            mvc.perform(request.get().session(session)).andExpect(status().isOk());
        }
        verify(quarterly).find(eq(1L), isNull(), isNull(), isNull());
        verify(quarterly).save(any());
        verify(quarterly).update(eq(1L), any());
        verify(quarterly).delete(1L);
        verify(quarterly).syncLevelLaporan(any());
        verify(quarterly).updateWithAudit(eq(1L), any());
        verify(quarterly).deleteWithAudit(eq(1L), any());
        verify(quarterly).getAuditTrail(1L);
        verify(quarterly).approve(1L);
        verify(annual).find(eq(1L), isNull(), isNull());
        verify(annual).save(any());
        verify(annual).delete(1L);
        verify(annual).approve(1L);
    }

    private MockHttpSession newSession() {
        MockHttpServletRequest request = new MockHttpServletRequest();
        sessions.start(request, 1L, "test-password");
        return (MockHttpSession) request.getSession(false);
    }

    private StoredUser user(String hash) {
        return new StoredUser(1L, "user", hash, null, "User", "Unit", 3, 5, "unit_kerja",
                true, false, LocalDateTime.of(2026, 1, 1, 0, 0));
    }

    private static List<Supplier<MockHttpServletRequestBuilder>> requests() {
        String quarterly = "/api/laporan-kinerja-triwulan";
        String annual = "/api/laporan-kinerja-tahunan";
        return List.of(
                () -> get(quarterly).param("id", "1"),
                () -> post(quarterly).contentType(MediaType.APPLICATION_JSON).content("{\"id\":1}"),
                () -> put(quarterly).contentType(MediaType.APPLICATION_JSON).content("{\"id\":1}"),
                () -> delete(quarterly).contentType(MediaType.APPLICATION_JSON).content("{\"id\":1}"),
                () -> post(quarterly + "/sync").contentType(MediaType.APPLICATION_JSON).content("[]"),
                () -> put(quarterly + "/1").contentType(MediaType.APPLICATION_JSON).content("{}"),
                () -> delete(quarterly + "/1").contentType(MediaType.APPLICATION_JSON).content("{}"),
                () -> get(quarterly + "/1/history"),
                () -> post(quarterly + "/1/approve"),
                () -> get(annual).param("id", "1"),
                () -> post(annual).contentType(MediaType.APPLICATION_JSON).content("{\"id\":1}"),
                () -> delete(annual).param("id", "1"),
                () -> post(annual + "/1/approve"));
    }
}
