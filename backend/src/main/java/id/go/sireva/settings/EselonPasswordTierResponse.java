package id.go.sireva.settings;

import com.fasterxml.jackson.annotation.JsonProperty;

public record EselonPasswordTierResponse(
        String label,
        String password,
        String description) {
}
