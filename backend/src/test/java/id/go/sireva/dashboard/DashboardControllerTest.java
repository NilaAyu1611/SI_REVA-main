package id.go.sireva.dashboard;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

import id.go.sireva.auth.AuthService;
import id.go.sireva.auth.AuthSessionService;
import id.go.sireva.auth.AuthUserResponse;
import jakarta.servlet.http.HttpServletRequest;

@ExtendWith(MockitoExtension.class)
class DashboardControllerTest {
    @Mock private DashboardService service;
    @Mock private AuthService authService;
    @Mock private AuthSessionService sessions;
    @Mock private HttpServletRequest request;

    @ParameterizedTest
    @ValueSource(strings = { "verifikator", "super_admin" })
    void globalRolesDoNotInheritAssignedUnit(String role) {
        when(sessions.requireUserId(request)).thenReturn(1L);
        when(authService.profile(1L)).thenReturn(Optional.of(user(role)));

        new DashboardController(service, authService, sessions).stats(2026, null, null, request);

        verify(service).stats(2026, null, null, false);
    }

    @ParameterizedTest
    @ValueSource(strings = { "pimpinan", "user_admin" })
    void groupRolesRetainAssignedUnit(String role) {
        when(sessions.requireUserId(request)).thenReturn(1L);
        when(authService.profile(1L)).thenReturn(Optional.of(user(role)));
        if (role.equals("pimpinan")) {
            when(service.resolveUnitKerjaName(3L)).thenReturn("Unit A");
        }

        new DashboardController(service, authService, sessions).stats(2026, null, null, request);

        verify(service).stats(2026, role.equals("pimpinan") ? "Unit A" : null, 3L, role.equals("pimpinan"));
    }

    @Test
    void leaderCannotReplaceAssignedUnitWithQueryParameters() {
        when(sessions.requireUserId(request)).thenReturn(1L);
        when(authService.profile(1L)).thenReturn(Optional.of(user("pimpinan")));
        when(service.resolveUnitKerjaName(3L)).thenReturn("Unit A");

        new DashboardController(service, authService, sessions).stats(2026, "Unit B", 4L, request);

        verify(service).stats(2026, "Unit A", 3L, true);
    }

    @Test
    void leaderWithoutAssignedUnitDoesNotSeeGlobalData() {
        when(sessions.requireUserId(request)).thenReturn(1L);
        when(authService.profile(1L)).thenReturn(Optional.of(new AuthUserResponse(
                1L, "user", null, null, null, null, "pimpinan", "pimpinan", false, List.of(), List.of())));

        assertThrows(ResponseStatusException.class,
                () -> new DashboardController(service, authService, sessions).stats(2026, null, null, request));
    }

    @Test
    void dashboardEndpointsRejectMissingOrExpiredSession() {
        when(sessions.requireUserId(request))
                .thenThrow(new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        var controller = new DashboardController(service, authService, sessions);

        assertThrows(ResponseStatusException.class, () -> controller.stats(2026, null, null, request));
        assertThrows(ResponseStatusException.class, () -> controller.unitSeries("Unit A", "tahun", 2026, request));
        assertThrows(ResponseStatusException.class,
                () -> controller.unitIndicators("Unit A", "triwulan", 2026, request));
        verifyNoInteractions(service, authService);
    }

    @Test
    void dashboardStatsRejectsMissingSessionProfile() {
        when(sessions.requireUserId(request)).thenReturn(1L);
        when(authService.profile(1L)).thenReturn(Optional.empty());
        var controller = new DashboardController(service, authService, sessions);

        assertThrows(ResponseStatusException.class, () -> controller.stats(2026, null, null, request));
        verifyNoInteractions(service);
    }

    @Test
    void validSessionStillAllowsUnitDrilldown() {
        when(sessions.requireUserId(request)).thenReturn(1L);
        var controller = new DashboardController(service, authService, sessions);

        controller.unitSeries("Unit A", "tahun", 2026, request);
        controller.unitIndicators("Unit A", "triwulan", 2026, request);
        verify(service).unitCapaianSeries("Unit A", "tahun", 2026);
        verify(service).unitIndicatorDrilldown("Unit A", "triwulan", 2026);
    }

    private static AuthUserResponse user(String role) {
        return new AuthUserResponse(1L, "user", null, "Unit A", 3, null, role, role, false, List.of(), List.of());
    }
}
