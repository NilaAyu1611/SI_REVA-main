package id.go.sireva.user;

import java.util.List;

import id.go.sireva.auth.AccountAuthorizationService;
import id.go.sireva.auth.AuthSessionService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/users")
public class UserController {
    private final UserService userService;
    private final AuthSessionService sessions;
    private final AccountAuthorizationService authorization;

    public UserController(UserService userService, AuthSessionService sessions, AccountAuthorizationService authorization) {
        this.userService = userService;
        this.sessions = sessions;
        this.authorization = authorization;
    }

    @GetMapping
    public ResponseEntity<List<UserResponse>> findAll(HttpServletRequest request) {
        authorization.requireUserAdmin(request);
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(userService.findAll());
    }

    @PostMapping
    public ResponseEntity<UserMutationResponse> save(@Valid @RequestBody SaveUserRequest body,
            HttpServletRequest request,
            @RequestHeader(value = "X-Requested-With", required = false) String requestedWith) {
        authorization.requireUserAdmin(request);
        sessions.requireBrowserRequest(requestedWith);
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(userService.save(body));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<UserMutationResponse> resetPassword(@Valid @RequestBody ResetPasswordRequest body,
            HttpServletRequest request,
            @RequestHeader(value = "X-Requested-With", required = false) String requestedWith) {
        authorization.requireUserAdmin(request);
        sessions.requireBrowserRequest(requestedWith);
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(userService.resetPassword(body));
    }

    @DeleteMapping
    public ResponseEntity<UserResponse> delete(@Valid @RequestBody DeleteUserRequest body,
            HttpServletRequest request,
            @RequestHeader(value = "X-Requested-With", required = false) String requestedWith) {
        authorization.requireUserAdmin(request);
        sessions.requireBrowserRequest(requestedWith);
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(userService.delete(body.id()));
    }

    @PatchMapping("/status")
    public ResponseEntity<UserResponse> patchStatus(@Valid @RequestBody PatchUserStatusRequest body,
            HttpServletRequest request,
            @RequestHeader(value = "X-Requested-With", required = false) String requestedWith) {
        authorization.requireUserAdmin(request);
        sessions.requireBrowserRequest(requestedWith);
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(userService.setActive(body));
    }
}