package id.go.sireva.auth;

import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;

import id.go.sireva.user.StoredUser;

final class AuthAccessResolver {
    private static final Map<String, Integer> ROLE_PRECEDENCE = Map.of(
            "super_admin", 0,
            "user_admin", 1,
            "verifikator", 2,
            "pimpinan", 3,
            "unit_kerja", 4);

    private AuthAccessResolver() {
    }

    static UserRoleAssignment pickPrimaryAssignment(List<UserRoleAssignment> assignments, StoredUser user) {
        if (assignments.isEmpty()) {
            return legacyAssignment(user);
        }
        return assignments.stream()
                .min(Comparator
                        .comparingInt((UserRoleAssignment assignment) -> precedence(assignment.roleKode()))
                        .thenComparing(UserRoleAssignment::roleId)
                        .thenComparing(UserRoleAssignment::unitKerjaId))
                .orElseGet(() -> legacyAssignment(user));
    }

    private static UserRoleAssignment legacyAssignment(StoredUser user) {
        String roleKode = normalizeLegacyRoleKode(user.role(), user.roleId());
        return new UserRoleAssignment(
                user.roleId(),
                roleKode,
                user.role(),
                user.unitKerjaId(),
                user.unitKerja(),
                null,
                null);
    }

    static String normalizeLegacyRoleKode(String roleText, Integer roleId) {
        if (roleText != null && !roleText.isBlank()) {
            String normalized = roleText.trim().toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+", "_");
            return switch (normalized) {
                case "superadmin" -> "super_admin";
                case "unitkerja", "user" -> "unit_kerja";
                case "useradmin", "admin" -> "user_admin";
                case "userverifikator" -> "verifikator";
                case "kepala" -> "pimpinan";
                default -> normalized;
            };
        }
        if (roleId != null) {
            return switch (roleId) {
                case 1 -> "super_admin";
                case 2 -> "pimpinan";
                case 3 -> "unit_kerja";
                case 4 -> "user_admin";
                case 5 -> "verifikator";
                default -> "unit_kerja";
            };
        }
        return "unit_kerja";
    }

    private static int precedence(String roleKode) {
        if (roleKode == null) {
            return Integer.MAX_VALUE;
        }
        return ROLE_PRECEDENCE.getOrDefault(roleKode.toLowerCase(Locale.ROOT), 100);
    }

    static String displayRoleName(UserRoleAssignment primary) {
        return Optional.ofNullable(primary.roleName())
                .filter(name -> !name.isBlank())
                .orElse(primary.roleKode());
    }
}
