package id.go.sireva.auth;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import jakarta.servlet.FilterChain;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.web.server.ResponseStatusException;

@ExtendWith(MockitoExtension.class)
class ApiSessionAuthenticationFilterTest {
    @Mock
    private AuthSessionService sessions;
    @Mock
    private FilterChain chain;

    private ApiSessionAuthenticationFilter filter;

    @BeforeEach
    void setUp() {
        filter = new ApiSessionAuthenticationFilter(sessions);
    }

    @Test
    void nonApiPathsAreSkipped() throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/health");
        MockHttpServletResponse response = new MockHttpServletResponse();
        assertTrue(filter.shouldNotFilter(request));
    }

    @Test
    void loginIsPublic() {
        MockHttpServletRequest request = new MockHttpServletRequest("POST", "/api/auth/login");
        assertTrue(ApiSessionAuthenticationFilter.isPublicRequest(request));
    }

    @Test
    void protectedApiWithoutSessionReturns401() throws Exception {
        when(sessions.requireUserId(any()))
                .thenThrow(new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sesi berakhir."));
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/api/users");
        MockHttpServletResponse response = new MockHttpServletResponse();

        filter.doFilter(request, response, chain);

        assertEquals(401, response.getStatus());
        assertTrue(response.getContentAsString().contains("Sesi berakhir"));
        verify(chain, never()).doFilter(any(), any());
    }

    @Test
    void cascadingReadGetIsPublicWithoutSession() throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/api/pemantauan-program");
        MockHttpServletResponse response = new MockHttpServletResponse();

        assertTrue(ApiSessionAuthenticationFilter.isPublicRequest(request));

        filter.doFilter(request, response, chain);

        verify(chain).doFilter(request, response);
        verify(sessions, never()).requireUserId(any());
    }

    @Test
    void cascadingReadPostStillRequiresSession() throws Exception {
        when(sessions.requireUserId(any()))
                .thenThrow(new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sesi berakhir."));
        MockHttpServletRequest request = new MockHttpServletRequest("POST", "/api/pemantauan-program");
        MockHttpServletResponse response = new MockHttpServletResponse();

        assertFalse(ApiSessionAuthenticationFilter.isPublicRequest(request));

        filter.doFilter(request, response, chain);

        assertEquals(401, response.getStatus());
        verify(chain, never()).doFilter(any(), any());
    }

    @Test
    void publicBeritaDetailByIdWithoutSession() {
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/api/berita/42");
        assertTrue(ApiSessionAuthenticationFilter.isPublicRequest(request));
    }

    @Test
    void beritaUploadPathIsNotPublic() {
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/api/berita/gambar/upload");
        assertFalse(ApiSessionAuthenticationFilter.isPublicRequest(request));
    }

    @Test
    void protectedApiWithSessionContinuesChain() throws Exception {
        when(sessions.requireUserId(any())).thenReturn(1L);
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/api/users");
        MockHttpServletResponse response = new MockHttpServletResponse();

        filter.doFilter(request, response, chain);

        verify(chain).doFilter(request, response);
        assertEquals(200, response.getStatus());
    }
}