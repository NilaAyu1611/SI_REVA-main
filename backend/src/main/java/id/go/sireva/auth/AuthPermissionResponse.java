package id.go.sireva.auth;

import com.fasterxml.jackson.annotation.JsonProperty;

public record AuthPermissionResponse(
        String kode,
        String modul,
        String aksi,
        @JsonProperty("data_scope") String dataScope,
        @JsonProperty("unit_level") Integer unitLevel) {

    static AuthPermissionResponse from(UserPermissionGrant grant) {
        return new AuthPermissionResponse(
                grant.kode(),
                grant.modul(),
                grant.aksi(),
                grant.dataScope(),
                grant.unitLevel());
    }
}
