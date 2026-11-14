package id.go.sireva.settings;

import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import id.go.sireva.user.EselonDefaultPassword;

@Service
public class EselonPasswordSettingsService {
    private final EselonPasswordSettingsRepository repository;

    public EselonPasswordSettingsService(EselonPasswordSettingsRepository repository) {
        this.repository = repository;
    }

    public EselonPasswordSettingsResponse getSettings() {
        ensureSeedRows();
        return toResponse(repository.findAllAsMap());
    }

    public EselonPasswordSettingsResponse update(UpdateEselonPasswordSettingsRequest request) {
        ensureSeedRows();
        String eselonI = normalizePassword(request.eselonI());
        String eselonIi = normalizePassword(request.eselonIi());
        repository.upsert(EselonPasswordSettingsRepository.KEY_ESELON_I, eselonI);
        repository.upsert(EselonPasswordSettingsRepository.KEY_ESELON_II, eselonIi);
        return toResponse(repository.findAllAsMap());
    }

    public String passwordForUnitLevel(Integer unitLevel) {
        ensureSeedRows();
        String key = unitLevel != null && unitLevel == 2
                ? EselonPasswordSettingsRepository.KEY_ESELON_II
                : EselonPasswordSettingsRepository.KEY_ESELON_I;
        return repository.findPassword(key).orElseGet(() -> fallbackForKey(key));
    }

    public String labelForUnitLevel(Integer unitLevel) {
        if (unitLevel != null && unitLevel == 2) {
            return "Eselon II";
        }
        return "Eselon I";
    }

    private void ensureSeedRows() {
        Map<String, String> current = repository.findAllAsMap();
        if (!current.containsKey(EselonPasswordSettingsRepository.KEY_ESELON_I)) {
            repository.upsert(EselonPasswordSettingsRepository.KEY_ESELON_I, EselonDefaultPassword.ESELON_I);
        }
        if (!current.containsKey(EselonPasswordSettingsRepository.KEY_ESELON_II)) {
            repository.upsert(EselonPasswordSettingsRepository.KEY_ESELON_II, EselonDefaultPassword.ESELON_II);
        }
    }

    private static EselonPasswordSettingsResponse toResponse(Map<String, String> map) {
        String eselonI = map.getOrDefault(EselonPasswordSettingsRepository.KEY_ESELON_I,
                EselonDefaultPassword.ESELON_I);
        String eselonIi = map.getOrDefault(EselonPasswordSettingsRepository.KEY_ESELON_II,
                EselonDefaultPassword.ESELON_II);
        return new EselonPasswordSettingsResponse(
                tier("Eselon I", eselonI,
                        "Unit level 0–1 (LAN, Sekretariat Utama, Deputi, dan setara)."),
                tier("Eselon II", eselonIi,
                        "Unit level 2 (Biro, Direktorat, Pusat, Politeknik, dan setara)."));
    }

    private static EselonPasswordTierResponse tier(String label, String password, String description) {
        return new EselonPasswordTierResponse(label, password, description);
    }

    private static String normalizePassword(String raw) {
        if (raw == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Password eselon wajib diisi.");
        }
        String trimmed = raw.trim();
        if (trimmed.length() < 4) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Password eselon minimal 4 karakter.");
        }
        return trimmed;
    }

    private static String fallbackForKey(String key) {
        if (EselonPasswordSettingsRepository.KEY_ESELON_II.equals(key)) {
            return EselonDefaultPassword.ESELON_II;
        }
        return EselonDefaultPassword.ESELON_I;
    }
}
