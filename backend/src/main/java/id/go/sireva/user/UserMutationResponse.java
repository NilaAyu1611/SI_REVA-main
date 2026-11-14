package id.go.sireva.user;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record UserMutationResponse(
        UserResponse user,
        @JsonProperty("one_time_password") String oneTimePassword) {
}
