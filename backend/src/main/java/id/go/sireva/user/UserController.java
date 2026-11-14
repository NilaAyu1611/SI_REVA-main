package id.go.sireva.user;

import java.util.List;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/users")
public class UserController {
    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping
    public List<UserResponse> findAll() {
        return userService.findAll();
    }

    @PostMapping
    public UserMutationResponse save(@Valid @RequestBody SaveUserRequest request) {
        return userService.save(request);
    }

    @PostMapping("/reset-password")
    public UserMutationResponse resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        return userService.resetPassword(request);
    }

    @DeleteMapping
    public UserResponse delete(@Valid @RequestBody DeleteUserRequest request) {
        return userService.delete(request.id());
    }

    @PatchMapping("/status")
    public UserResponse patchStatus(@Valid @RequestBody PatchUserStatusRequest request) {
        return userService.setActive(request);
    }
}