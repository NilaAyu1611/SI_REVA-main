package id.go.sireva.auth;

public record ProfileResponse(boolean success, AuthUserResponse user, String message) {
    public static ProfileResponse found(AuthUserResponse user) {
        return new ProfileResponse(true, user, "OK");
    }

    public static ProfileResponse notFound() {
        return new ProfileResponse(false, null, "Pengguna tidak ditemukan");
    }
}
