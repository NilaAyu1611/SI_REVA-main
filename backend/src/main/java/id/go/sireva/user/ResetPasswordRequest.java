package id.go.sireva.user;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ResetPasswordRequest(
        @NotNull Long id,
        /** Kosong → password standar eselon unit user. */
        @Size(max = 255) String password) {
}
