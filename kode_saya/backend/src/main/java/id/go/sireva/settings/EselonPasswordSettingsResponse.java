package id.go.sireva.settings;

import com.fasterxml.jackson.annotation.JsonProperty;

public record EselonPasswordSettingsResponse(
        @JsonProperty("eselon_i") EselonPasswordTierResponse eselonI,
        @JsonProperty("eselon_ii") EselonPasswordTierResponse eselonIi) {
}
