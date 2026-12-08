package id.go.sireva.auth;

public record UserRoleAssignment(
        Integer roleId,
        String roleKode,
        String roleName,
        Integer unitKerjaId,
        String unitKerjaNama,
        String unitKerjaKode,
        Integer unitLevel) {
}
