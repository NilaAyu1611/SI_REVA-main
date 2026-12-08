package id.go.sireva.planning;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Map;
import java.util.Optional;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

class RaPaketStrategisScopeTest {
    @Test
    void submitCountsOnlyActivitiesForTheRequestedUnitAndYear() throws Exception {
        var repository = mock(RaPaketUsulanRepository.class);
        var service = new RaPaketUsulanService(repository);
        when(repository.pkStrategisApproved(1L, 62L, 2026)).thenReturn(true);
        when(repository.countAktivitasStrategis(1L, 62L, 2026)).thenReturn(0);

        var body = new ObjectMapper().readTree("""
                {"planningLevel":"strategis","indikatorStrategisId":1,"unitKerjaId":62,"tahun":2026}
                """);
        var error = assertThrows(ResponseStatusException.class, () -> service.submit(body));

        assertEquals(HttpStatus.BAD_REQUEST, error.getStatusCode());
        verify(repository).countAktivitasStrategis(1L, 62L, 2026);
    }

    @Test
    void programAndKegiatanSubmissionCountsUseExactScope() throws Exception {
        var repository = mock(RaPaketUsulanRepository.class);
        var service = new RaPaketUsulanService(repository);
        when(repository.pkProgramApproved(1L, 2L, 2026)).thenReturn(true);
        when(repository.pkKegiatanApproved(1L, 3L, 2027)).thenReturn(true);
        var json = new ObjectMapper();
        var program = json.readTree("""
                {"planningLevel":"program","indikatorProgramId":1,"unitKerjaId":2,"tahun":2026}
                """);
        var kegiatan = json.readTree("""
                {"planningLevel":"kegiatan","indikatorKinerjaId":1,"unitKerjaId":3,"tahun":2027}
                """);
        assertThrows(ResponseStatusException.class, () -> service.submit(program));
        assertThrows(ResponseStatusException.class, () -> service.submit(kegiatan));
        verify(repository).lockScope("program", 1L, 2L, 2026);
        verify(repository).lockScope("kegiatan", 1L, 3L, 2027);
        verify(repository).countAktivitasProgram(1L, 2L, 2026);
        verify(repository).countAktivitasKegiatan(1L, 3L, 2027);
    }

    @Test
    void cannotApproveAProposalWhenScopedActivitiesNoLongerMatch() throws Exception {
        var repository = mock(RaPaketUsulanRepository.class);
        var service = new RaPaketUsulanService(repository);
        when(repository.findProgram(1L, 2L, 2026))
                .thenReturn(Optional.of(Map.of("id", 1L, "status", "proposed", "aktivitasCount", 2)));
        when(repository.countAktivitasProgram(1L, 2L, 2026)).thenReturn(0);
        var body = new ObjectMapper().readTree("""
                {"planningLevel":"program","indikatorProgramId":1,"unitKerjaId":2,"tahun":2026}
                """);
        var error = assertThrows(ResponseStatusException.class, () -> service.approve(body));
        assertEquals(HttpStatus.CONFLICT, error.getStatusCode());
        verify(repository, org.mockito.Mockito.never()).patchStatus(1L, "approved", null);
    }
}
