package id.go.sireva.user;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.NotNull;

public record PatchUserStatusRequest(
        @NotNull Long id,
        @NotNull @JsonProperty("is_active") Boolean active) {
}
