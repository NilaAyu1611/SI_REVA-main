package id.go.sireva.auth;

import java.util.Objects;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import id.go.sireva.user.StoredUser;
import id.go.sireva.user.UserRepository;

@Service
public class AuthSessionService {
    private static final String USER_ID = AuthSessionService.class.getName() + ".userId";
    private static final String PASSWORD_HASH = AuthSessionService.class.getName() + ".passwordHash";
    private final UserRepository users;
    private final PasswordEncoder passwords;

    public AuthSessionService(UserRepository users, PasswordEncoder passwords) {
        this.users = users;
        this.passwords = passwords;
    }

    public void start(HttpServletRequest request, long userId, String password) {
        StoredUser user = activeUser(userId);
        if (password == null || !passwords.matches(password, user.passwordHash())) throw unauthorized();
        HttpSession previous = request.getSession(false);
        if (previous != null) previous.invalidate();
        HttpSession session = request.getSession(true);
        session.setAttribute(USER_ID, user.id());
        session.setAttribute(PASSWORD_HASH, user.passwordHash());
    }

    public long requireUserId(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session == null || !(session.getAttribute(USER_ID) instanceof Long userId)
                || !(session.getAttribute(PASSWORD_HASH) instanceof String passwordHash)) {
            throw unauthorized();
        }
        StoredUser user = users.findById(userId).orElse(null);
        if (user == null || !user.active() || !Objects.equals(passwordHash, user.passwordHash())) {
            session.invalidate();
            throw unauthorized();
        }
        return userId;
    }

    public void requireBrowserRequest(String requestedWith) {
        if (!"XMLHttpRequest".equals(requestedWith)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Permintaan tidak valid.");
        }
    }

    private StoredUser activeUser(long userId) {
        return users.findById(userId)
                .filter(StoredUser::active)
                .filter(user -> user.passwordHash() != null && !user.passwordHash().isBlank())
                .orElseThrow(AuthSessionService::unauthorized);
    }

    private static ResponseStatusException unauthorized() {
        return new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sesi berakhir. Silakan masuk kembali.");
    }
}
