package id.go.sireva.settings;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record EselonPasswordTierResponse(
        String label,
        String password,
        String description,
        @JsonProperty("password_configured") Boolean passwordConfigured) {

    public EselonPasswordTierResponse(String label, String password, String description) {
        this(label, password, description, null);
    }

    public static EselonPasswordTierResponse forPublicView(String label, boolean configured, String description) {
        return new EselonPasswordTierResponse(label, null, description, configured);
    }
}
