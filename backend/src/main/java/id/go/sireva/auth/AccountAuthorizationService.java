package id.go.sireva.auth;

import id.go.sireva.user.StoredUser;
import id.go.sireva.user.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AccountAuthorizationService {
    private final AuthSessionService sessions;
    private final UserRepository users;
    private final UserAccessRepository access;

    public AccountAuthorizationService(AuthSessionService sessions, UserRepository users, UserAccessRepository access) {
        this.sessions = sessions;
        this.users = users;
        this.access = access;
    }

    public void requireUserAdmin(HttpServletRequest request) {
        long userId = sessions.requireUserId(request);
        StoredUser user = users.findById(userId)
                .filter(StoredUser::active)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED,
                        "Sesi berakhir. Silakan masuk kembali."));
        UserRoleAssignment primary = AuthAccessResolver.pickPrimaryAssignment(
                access.findRoleAssignmentsForAuthorization(userId), user);
        String role = AuthAccessResolver.normalizeLegacyRoleKode(primary.roleKode(), primary.roleId());
        if (!"user_admin".equals(role)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Tidak memiliki akses pengelolaan akun.");
        }
    }
}
