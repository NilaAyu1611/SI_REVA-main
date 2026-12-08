package id.go.sireva.user;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import id.go.sireva.settings.EselonPasswordSettingsService;

@Service
public class UserService {
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final EselonPasswordSettingsService eselonPasswordSettings;

    public UserService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            EselonPasswordSettingsService eselonPasswordSettings) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.eselonPasswordSettings = eselonPasswordSettings;
    }

    public List<UserResponse> findAll() {
        return userRepository.findAll().stream().map(UserResponse::from).toList();
    }

    public UserMutationResponse save(SaveUserRequest request) {
        boolean creating = request.id() == null;
        String username = request.username().trim();
        if (username.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Username wajib diisi.");
        }
        if (userRepository.existsByUsernameKey(username, creating ? null : request.id())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Username sudah dipakai. Pilih username lain atau hapus akun duplikat.");
        }

        if (request.roleId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Role wajib dipilih.");
        }
        if (request.unitKerjaId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unit kerja wajib dipilih dari daftar.");
        }

        String roleKode = userRepository.findRoleKode(request.roleId())
                .map(String::trim)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Role tidak valid"));
        String unitName = userRepository.findUnitKerjaName(request.unitKerjaId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unit kerja tidak valid."));
        if (!userRepository.isRoleAllowedForUnit(request.unitKerjaId(), roleKode)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Peran tidak diizinkan untuk unit kerja ini (lihat matriks User Level).");
        }

        boolean active = request.active() == null || request.active();
        String assignedPassword = null;
        StoredUser storedUser;

        if (creating) {
            Integer level = userRepository.findUnitKerjaLevel(request.unitKerjaId()).orElse(null);
            assignedPassword = resolvePassword(request.password(), level);
            String passwordHash = passwordEncoder.encode(assignedPassword);
            storedUser = userRepository
                    .create(username, passwordHash, request.alias(), unitName, request.unitKerjaId(),
                            request.roleId(), roleKode, active, false)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Gagal membuat user"));
        } else {
            storedUser = userRepository
                    .update(request.id(), username, request.alias(), unitName, request.unitKerjaId(),
                            request.roleId(), roleKode, active)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User tidak ditemukan"));
        }

        userRepository.replaceUserRoleAssignment(storedUser.id(), request.roleId(), request.unitKerjaId());
        return new UserMutationResponse(UserResponse.from(storedUser), exposeGeneratedPassword(request.password(), assignedPassword));
    }

    public UserMutationResponse resetPassword(ResetPasswordRequest request) {
        StoredUser existing = userRepository.findById(request.id())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User tidak ditemukan"));
        Integer level = userRepository.findUnitKerjaLevel(existing.unitKerjaId()).orElse(null);
        String plain = resolvePassword(request.password(), level);
        String passwordHash = passwordEncoder.encode(plain);
        StoredUser storedUser = userRepository.applyPasswordReset(request.id(), passwordHash, false)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User tidak ditemukan"));
        return new UserMutationResponse(UserResponse.from(storedUser), exposeGeneratedPassword(request.password(), plain));
    }

    public UserResponse delete(Long id) {
        return userRepository.deleteById(id).map(UserResponse::from)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User tidak ditemukan"));
    }

    public UserResponse setActive(PatchUserStatusRequest request) {
        return userRepository.updateActiveStatus(request.id(), request.active())
                .map(UserResponse::from)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User tidak ditemukan"));
    }

    private String resolvePassword(String requestedPassword, Integer unitLevel) {
        if (requestedPassword != null && !requestedPassword.isBlank()) {
            return requestedPassword.trim();
        }
        return eselonPasswordSettings.passwordForUnitLevel(unitLevel);
    }

    /**
     * Hanya kembalikan sandi sekali pakai ke klien jika server yang menghasilkan (bukan diketik admin di form).
     */
    private static String exposeGeneratedPassword(String requestedPassword, String assignedPlain) {
        if (assignedPlain == null) {
            return null;
        }
        if (requestedPassword != null && !requestedPassword.isBlank()) {
            return null;
        }
        return assignedPlain;
    }
}
