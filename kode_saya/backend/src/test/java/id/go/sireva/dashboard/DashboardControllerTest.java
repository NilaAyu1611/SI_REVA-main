package id.go.sireva.dashboard;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.doNothing;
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
import id.go.sireva.auth.KinerjaAuthorizationService;
import jakarta.servlet.http.HttpServletRequest;

@ExtendWith(MockitoExtension.class)
class DashboardControllerTest {
    @Mock private DashboardService service;
    @Mock private AuthService authService;
    @Mock private AuthSessionService sessions;
    @Mock private KinerjaAuthorizationService kinerjaAuth;
    @Mock private HttpServletRequest request;

    @ParameterizedTest
    @ValueSource(strings = { "verifikator", "super_admin" })
    void globalRolesDoNotInheritAssignedUnit(String role) {
        when(sessions.requireUserId(request)).thenReturn(1L);
        AuthUserResponse profile = user(role);
        when(authService.profile(1L)).thenReturn(Optional.of(profile));
        new DashboardController(service, authService, sessions, kinerjaAuth).stats(2026, null, null, request);

        verify(service).stats(2026, null, null, false);
    }

    @ParameterizedTest
    @ValueSource(strings = { "pimpinan", "user_admin" })
    void groupRolesRetainAssignedUnit(String role) {
        when(sessions.requireUserId(request)).thenReturn(1L);
        AuthUserResponse profile = user(role);
        when(authService.profile(1L)).thenReturn(Optional.of(profile));
        if (role.equals("pimpinan")) {
            when(service.resolveUnitKerjaName(3L)).thenReturn("Unit A");
        }

        new DashboardController(service, authService, sessions, kinerjaAuth).stats(2026, null, null, request);

        verify(service).stats(2026, role.equals("pimpinan") ? "Unit A" : null, 3L, role.equals("pimpinan"));
    }

    @Test
    void leaderCannotReplaceAssignedUnitWithQueryParameters() {
        when(sessions.requireUserId(request)).thenReturn(1L);
        AuthUserResponse profile = user("pimpinan");
        when(authService.profile(1L)).thenReturn(Optional.of(profile));
        when(service.resolveUnitKerjaName(3L)).thenReturn("Unit A");

        new DashboardController(service, authService, sessions, kinerjaAuth).stats(2026, "Unit B", 4L, request);

        verify(service).stats(2026, "Unit A", 3L, true);
    }

    @Test
    void leaderWithoutAssignedUnitDoesNotSeeGlobalData() {
        when(sessions.requireUserId(request)).thenReturn(1L);
        when(authService.profile(1L)).thenReturn(Optional.of(new AuthUserResponse(
                1L, "user", null, null, null, null, "pimpinan", "pimpinan", false, List.of(), List.of())));

        assertThrows(ResponseStatusException.class,
                () -> new DashboardController(service, authService, sessions, kinerjaAuth).stats(2026, null, null, request));
    }

    @Test
    void dashboardEndpointsRejectMissingOrExpiredSession() {
        when(sessions.requireUserId(request))
                .thenThrow(new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        var controller = new DashboardController(service, authService, sessions, kinerjaAuth);

        assertThrows(ResponseStatusException.class, () -> controller.stats(2026, null, null, request));
        when(kinerjaAuth.requireUser(request))
                .thenThrow(new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        assertThrows(ResponseStatusException.class, () -> controller.unitSeries("Unit A", "tahun", 2026, request));
        assertThrows(ResponseStatusException.class,
                () -> controller.unitIndicators("Unit A", "triwulan", 2026, request));
        verifyNoInteractions(service, authService);
    }

    @Test
    void dashboardStatsRejectsMissingSessionProfile() {
        when(sessions.requireUserId(request)).thenReturn(1L);
        when(authService.profile(1L)).thenReturn(Optional.empty());
        var controller = new DashboardController(service, authService, sessions, kinerjaAuth);

        assertThrows(ResponseStatusException.class, () -> controller.stats(2026, null, null, request));
        verifyNoInteractions(service);
    }

    @Test
    void validSessionChecksUnitBeforeDrilldown() {
        AuthUserResponse profile = user("verifikator");
        when(kinerjaAuth.requireUser(request)).thenReturn(profile);
        doNothing().when(kinerjaAuth).requireUnitKerjaNameAccess(eq(profile), eq("Unit A"));
        var controller = new DashboardController(service, authService, sessions, kinerjaAuth);

        controller.unitSeries("Unit A", "tahun", 2026, request);
        controller.unitIndicators("Unit A", "triwulan", 2026, request);
        verify(service).unitCapaianSeries("Unit A", "tahun", 2026);
        verify(service).unitIndicatorDrilldown("Unit A", "triwulan", 2026);
        verify(kinerjaAuth, org.mockito.Mockito.times(2)).requireUnitKerjaNameAccess(profile, "Unit A");
    }

  @Test
  void unitKerjaRoleCannotRequestForeignUnitOnStats() {
    when(sessions.requireUserId(request)).thenReturn(1L);
    AuthUserResponse profile = user("unit_kerja");
    when(authService.profile(1L)).thenReturn(Optional.of(profile));
    when(kinerjaAuth.roleKode(profile)).thenReturn("unit_kerja");
    when(kinerjaAuth.effectiveUnitNameFilter(profile, "Unit B"))
        .thenThrow(new ResponseStatusException(HttpStatus.FORBIDDEN));

    assertThrows(ResponseStatusException.class,
        () -> new DashboardController(service, authService, sessions, kinerjaAuth).stats(2026, "Unit B", null, request));
  }

    private static AuthUserResponse user(String role) {
        return new AuthUserResponse(1L, "user", null, "Unit A", 3, null, role, role, false, List.of(), List.of());
    }
}