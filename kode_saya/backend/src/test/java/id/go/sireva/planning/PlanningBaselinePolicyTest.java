package id.go.sireva.planning;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;

import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

class PlanningBaselinePolicyTest {

    @Test
    void adminTidakBolehSetujuiEditSendiri() {
        assertThrows(ResponseStatusException.class, () ->
                PlanningBaselinePolicy.assertAdminMayApprove(5L, 5L));
    }

    @Test
    void adminBolehSetujuiJikaEditorBed_user() {
        assertDoesNotThrow(() -> PlanningBaselinePolicy.assertAdminMayApprove(5L, 9L));
    }
}