package id.go.sireva.auth;

import java.util.List;
import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import id.go.sireva.user.StoredUser;
import id.go.sireva.user.UserRepository;

@Service
public class AuthService {
    private final UserRepository userRepository;
    private final UserAccessRepository userAccessRepository;
    private final PasswordEncoder passwordEncoder;

    public AuthService(
            UserRepository userRepository,
            UserAccessRepository userAccessRepository,
            PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.userAccessRepository = userAccessRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public LoginResponse login(LoginRequest request) {
        String usernameKey = normalizeUsernameKey(request.usernameOrEmail());
        if (usernameKey.isEmpty()) {
            return LoginResponse.failed();
        }
        String password = request.password() == null ? "" : request.password();
        return userRepository.findAllByUsernameKey(usernameKey).stream()
                .filter(StoredUser::active)
                .filter(user -> passwordMatches(password, user.passwordHash()))
                .map(this::toResponse)
                .map(LoginResponse::succeeded)
                .findFirst()
                .orElseGet(LoginResponse::failed);
    }

    private boolean passwordMatches(String rawPassword, String passwordHash) {
        if (passwordHash == null || passwordHash.isBlank()) {
            return false;
        }
        try {
            return passwordEncoder.matches(rawPassword, passwordHash);
        } catch (IllegalArgumentException invalidHash) {
            return false;
        }
    }

    private static String normalizeUsernameKey(String raw) {
        return raw == null ? "" : raw.trim().toLowerCase();
    }

    public Optional<AuthUserResponse> profile(long userId) {
        return userRepository.findById(userId).map(this::toResponse);
    }

    public void changePassword(ChangePasswordRequest request) {
        StoredUser user = userRepository.findById(request.userId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pengguna tidak ditemukan"));
        if (!user.active()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Akun non aktif. Hubungi admin user.");
        }
        if (!passwordEncoder.matches(request.currentPassword(), user.passwordHash())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Password lama tidak sesuai.");
        }
        String newPassword = request.newPassword().trim();
        if (newPassword.length() < 8) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Password baru minimal 8 karakter.");
        }
        String hash = passwordEncoder.encode(newPassword);
        if (!userRepository.updatePasswordAfterUserChange(user.id(), hash)) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Gagal memperbarui password.");
        }
    }

    private AuthUserResponse toResponse(StoredUser user) {
        List<UserRoleAssignment> assignments = userAccessRepository.findRoleAssignmentsByUserId(user.id());
        UserRoleAssignment primary = AuthAccessResolver.pickPrimaryAssignment(assignments, user);

        String unitKerjaName = primary.unitKerjaNama() != null && !primary.unitKerjaNama().isBlank()
                ? primary.unitKerjaNama()
                : user.unitKerja();
        Integer unitKerjaId = primary.unitKerjaId() != null ? primary.unitKerjaId() : user.unitKerjaId();
        Integer roleId = primary.roleId() != null ? primary.roleId() : user.roleId();
        String roleKode = AuthAccessResolver.normalizeLegacyRoleKode(
                primary.roleKode() != null ? primary.roleKode() : user.role(),
                roleId);
        String roleLabel = AuthAccessResolver.displayRoleName(primary);

        List<AuthRoleAssignmentResponse> roleResponses = assignments.stream()
                .map(AuthRoleAssignmentResponse::from)
                .toList();
        List<UserPermissionGrant> permissionGrants = userAccessRepository.findPermissionsByUserId(user.id());
        List<AuthPermissionResponse> permissionResponses = permissionGrants.stream()
                .map(AuthPermissionResponse::from)
                .toList();

        return new AuthUserResponse(
                user.id(),
                user.username(),
                user.alias(),
                unitKerjaName,
                unitKerjaId,
                roleId,
                roleLabel,
                roleKode,
                user.mustChangePassword(),
                roleResponses,
                permissionResponses);
    }
}
