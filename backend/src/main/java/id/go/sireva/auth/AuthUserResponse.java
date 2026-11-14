package id.go.sireva.auth;

import java.util.List;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;

@JsonInclude(JsonInclude.Include.NON_EMPTY)
public record AuthUserResponse(
        Long id,
        String username,
        String alias,
        @JsonProperty("unit_kerja") String unitKerja,
        @JsonProperty("unit_kerja_id") Integer unitKerjaId,
        @JsonProperty("role_id") Integer roleId,
        String role,
        @JsonProperty("role_kode") String roleKode,
        @JsonProperty("must_change_password") boolean mustChangePassword,
        List<AuthRoleAssignmentResponse> roles,
        List<AuthPermissionResponse> permissions) {
}
