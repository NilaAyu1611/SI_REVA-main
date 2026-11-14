package id.go.sireva.auth;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ChangePasswordRequest(
        @NotNull @JsonProperty("user_id") Long userId,
        @NotBlank @JsonProperty("current_password") String currentPassword,
        @NotBlank @Size(min = 4, max = 255) @JsonProperty("new_password") String newPassword) {
}
