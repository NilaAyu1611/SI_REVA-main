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
        return toPublicResponse(repository.findAllAsMap());
    }

    public EselonPasswordSettingsResponse update(UpdateEselonPasswordSettingsRequest request) {
        ensureSeedRows();
        String eselonI = normalizePassword(request.eselonI());
        String eselonIi = normalizePassword(request.eselonIi());
        repository.upsert(EselonPasswordSettingsRepository.KEY_ESELON_I, eselonI);
        repository.upsert(EselonPasswordSettingsRepository.KEY_ESELON_II, eselonIi);
        return toPublicResponse(repository.findAllAsMap());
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

    private static EselonPasswordSettingsResponse toPublicResponse(Map<String, String> map) {
        return new EselonPasswordSettingsResponse(
                publicTier("Eselon I", EselonPasswordSettingsRepository.KEY_ESELON_I, map,
                        "Unit level 0–1 (LAN, Sekretariat Utama, Deputi, dan setara)."),
                publicTier("Eselon II", EselonPasswordSettingsRepository.KEY_ESELON_II, map,
                        "Unit level 2 (Biro, Direktorat, Pusat, Politeknik, dan setara)."));
    }

    private static EselonPasswordTierResponse publicTier(
            String label, String key, Map<String, String> map, String description) {
        String stored = map.get(key);
        boolean configured = stored != null && !stored.isBlank();
        return EselonPasswordTierResponse.forPublicView(label, configured, description);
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
