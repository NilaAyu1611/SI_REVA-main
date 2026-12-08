package id.go.sireva.auth;

public record UserPermissionGrant(
        String kode,
        String modul,
        String aksi,
        String dataScope,
        Integer unitLevel) {
}
