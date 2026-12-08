package id.go.sireva.settings;

import com.fasterxml.jackson.annotation.JsonProperty;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UpdateEselonPasswordSettingsRequest(
        @JsonProperty("eselon_i") @NotBlank @Size(min = 4, max = 255) String eselonI,
        @JsonProperty("eselon_ii") @NotBlank @Size(min = 4, max = 255) String eselonIi) {
}
