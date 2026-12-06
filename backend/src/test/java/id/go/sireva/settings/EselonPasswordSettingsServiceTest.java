package id.go.sireva.settings;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Map;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import id.go.sireva.user.EselonDefaultPassword;

@ExtendWith(MockitoExtension.class)
class EselonPasswordSettingsServiceTest {
    @Mock
    private EselonPasswordSettingsRepository repository;

    private EselonPasswordSettingsService service;

    @BeforeEach
    void setUp() {
        service = new EselonPasswordSettingsService(repository);
    }

    @Test
    void passwordForUnitLevelReadsFromRepository() {
        when(repository.findAllAsMap()).thenReturn(Map.of(
                EselonPasswordSettingsRepository.KEY_ESELON_I, "alpha",
                EselonPasswordSettingsRepository.KEY_ESELON_II, "beta"));
        when(repository.findPassword(EselonPasswordSettingsRepository.KEY_ESELON_II))
                .thenReturn(java.util.Optional.of("beta"));
        when(repository.findPassword(EselonPasswordSettingsRepository.KEY_ESELON_I))
                .thenReturn(java.util.Optional.of("alpha"));

        assertEquals("beta", service.passwordForUnitLevel(2));
        assertEquals("alpha", service.passwordForUnitLevel(1));
    }

    @Test
    void updatePersistsBothTiers() {
        when(repository.findAllAsMap()).thenReturn(Map.of(
                EselonPasswordSettingsRepository.KEY_ESELON_I, "new-i",
                EselonPasswordSettingsRepository.KEY_ESELON_II, "new-ii"));

        EselonPasswordSettingsResponse response = service.update(
                new UpdateEselonPasswordSettingsRequest("new-i", "new-ii"));

        verify(repository).upsert(eq(EselonPasswordSettingsRepository.KEY_ESELON_I), eq("new-i"));
        verify(repository).upsert(eq(EselonPasswordSettingsRepository.KEY_ESELON_II), eq("new-ii"));
        assertEquals(Boolean.TRUE, response.eselonI().passwordConfigured());
        assertEquals(Boolean.TRUE, response.eselonIi().passwordConfigured());
        org.junit.jupiter.api.Assertions.assertNull(response.eselonI().password());
    }

    @Test
    void getSettingsSeedsMissingRows() {
        when(repository.findAllAsMap())
                .thenReturn(Map.of())
                .thenReturn(Map.of(
                        EselonPasswordSettingsRepository.KEY_ESELON_I, EselonDefaultPassword.ESELON_I,
                        EselonPasswordSettingsRepository.KEY_ESELON_II, EselonDefaultPassword.ESELON_II));

        service.getSettings();

        verify(repository).upsert(EselonPasswordSettingsRepository.KEY_ESELON_I, EselonDefaultPassword.ESELON_I);
        verify(repository).upsert(EselonPasswordSettingsRepository.KEY_ESELON_II, EselonDefaultPassword.ESELON_II);
    }
}
