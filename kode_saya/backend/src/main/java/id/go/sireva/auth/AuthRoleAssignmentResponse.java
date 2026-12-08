package id.go.sireva.auth;

import com.fasterxml.jackson.annotation.JsonProperty;

public record AuthRoleAssignmentResponse(
        @JsonProperty("role_id") Integer roleId,
        @JsonProperty("role_kode") String roleKode,
        @JsonProperty("role_name") String roleName,
        @JsonProperty("unit_kerja_id") Integer unitKerjaId,
        @JsonProperty("unit_kerja_nama") String unitKerjaNama,
        @JsonProperty("unit_kerja_kode") String unitKerjaKode,
        @JsonProperty("unit_level") Integer unitLevel) {

    static AuthRoleAssignmentResponse from(UserRoleAssignment assignment) {
        return new AuthRoleAssignmentResponse(
                assignment.roleId(),
                assignment.roleKode(),
                assignment.roleName(),
                assignment.unitKerjaId(),
                assignment.unitKerjaNama(),
                assignment.unitKerjaKode(),
                assignment.unitLevel());
    }
}
