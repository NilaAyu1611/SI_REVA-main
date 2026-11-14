package id.go.sireva.settings;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/settings/eselon-passwords")
public class EselonPasswordSettingsController {
    private final EselonPasswordSettingsService service;

    public EselonPasswordSettingsController(EselonPasswordSettingsService service) {
        this.service = service;
    }

    @GetMapping
    public EselonPasswordSettingsResponse get() {
        return service.getSettings();
    }

    @PutMapping
    public EselonPasswordSettingsResponse update(@Valid @RequestBody UpdateEselonPasswordSettingsRequest request) {
        return service.update(request);
    }
}
