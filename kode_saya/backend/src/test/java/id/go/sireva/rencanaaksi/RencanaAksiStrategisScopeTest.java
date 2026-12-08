package id.go.sireva.rencanaaksi;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Map;
import java.util.Optional;

import com.fasterxml.jackson.databind.ObjectMapper;
import id.go.sireva.planning.RaPaketUsulanRepository;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import static org.mockito.Mockito.mock;

class RencanaAksiStrategisScopeTest {
    private final RencanaAksiRepository repository = mock(RencanaAksiRepository.class);
    private final RaPaketUsulanRepository paketRepository = mock(RaPaketUsulanRepository.class);
    private final RencanaAksiService service = new RencanaAksiService(repository, paketRepository);
    private final ObjectMapper json = new ObjectMapper();

    @Test
    void savesStrategicActivityWithUnitAndYear() throws Exception {
        when(repository.resolveIndikatorStrategisId(1L, null)).thenReturn(Optional.of(1L));
        when(repository.insertForStrategis(eq(1L), eq(62L), eq(2026), eq("Aktivitas"), anyList()))
                .thenReturn(Optional.of(Map.of("id", 34L)));
        when(repository.findByIdWithLabels(34L)).thenReturn(Optional.of(Map.of("id", 34L)));

        var result = service.create(json.readTree("""
                {"planningLevel":"strategis","indikatorStrategisId":1,
                 "unitKerjaId":62,"tahun":2026,"namaAksi":"Aktivitas"}
                """));

        assertEquals(34L, result.get("id"));
        verify(repository).insertForStrategis(eq(1L), eq(62L), eq(2026), eq("Aktivitas"), anyList());
    }

    @Test
    void rejectsStrategicActivityWithoutScope() throws Exception {
        when(repository.resolveIndikatorStrategisId(1L, null)).thenReturn(Optional.of(1L));
        var body = json.readTree("""
                {"planningLevel":"strategis","indikatorStrategisId":1,"namaAksi":"Aktivitas"}
                """);

        var error = assertThrows(ResponseStatusException.class, () -> service.create(body));
        assertEquals(HttpStatus.BAD_REQUEST, error.getStatusCode());
        verify(repository, never()).insertForStrategis(eq(1L), org.mockito.ArgumentMatchers.anyLong(),
                org.mockito.ArgumentMatchers.anyInt(), eq("Aktivitas"), anyList());
    }

    @Test
    void savesProgramAndKegiatanWithTheirOwnScope() throws Exception {
        when(repository.indikatorProgramExists(1L)).thenReturn(true);
        when(repository.programBelongsToUnit(1L, 2L)).thenReturn(true);
        when(repository.insertForProgram(eq(1L), eq(2L), eq(2026), eq("Program"), anyList()))
                .thenReturn(Optional.of(Map.of("id", 1L)));
        when(repository.resolveSkIdForIndikatorKinerja(1L)).thenReturn(Optional.of(7L));
        when(repository.kegiatanBelongsToUnit(1L, 3L)).thenReturn(true);
        when(repository.insert(eq(7L), eq(1L), eq(3L), eq(2027), eq("Kegiatan"), anyList()))
                .thenReturn(Optional.of(Map.of("id", 2L)));

        service.create(json.readTree("""
                {"planningLevel":"program","indikatorProgramId":1,"unitKerjaId":2,"tahun":2026,"namaAksi":"Program"}
                """));
        service.create(json.readTree("""
                {"planningLevel":"kegiatan","indikatorKinerjaId":1,"unitKerjaId":3,"tahun":2027,"namaAksi":"Kegiatan"}
                """));
        verify(paketRepository).lockScope("program", 1L, 2L, 2026);
        verify(paketRepository).lockScope("kegiatan", 1L, 3L, 2027);
        verify(repository).insertForProgram(eq(1L), eq(2L), eq(2026), eq("Program"), anyList());
        verify(repository).insert(eq(7L), eq(1L), eq(3L), eq(2027), eq("Kegiatan"), anyList());
    }

    @Test
    void rejectsWrongUnitAndSubmittedPackage() throws Exception {
        when(repository.indikatorProgramExists(1L)).thenReturn(true);
        var body = json.readTree("""
                {"planningLevel":"program","indikatorProgramId":1,"unitKerjaId":2,"tahun":2026,"namaAksi":"Program"}
                """);
        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(ResponseStatusException.class, () -> service.create(body)).getStatusCode());
        when(repository.programBelongsToUnit(1L, 2L)).thenReturn(true);
        when(paketRepository.findProgram(1L, 2L, 2026)).thenReturn(Optional.of(Map.of("status", "proposed")));
        assertEquals(HttpStatus.CONFLICT, assertThrows(ResponseStatusException.class, () -> service.create(body)).getStatusCode());
        verify(repository, never()).insertForProgram(anyLong(), anyLong(), anyInt(), anyString(), anyList());
    }

    @Test
    void refusesLegacyActivityOrDeletedConcurrentActivity() throws Exception {
        var body = json.readTree(""" 
                {"id":5,"namaAksi":"Diubah"}
                """);
        when(repository.findById(5L)).thenReturn(Optional.of(Map.of("indikatorProgramId", 1L, "unitKerjaId", 2L)));
        assertEquals(HttpStatus.CONFLICT, assertThrows(ResponseStatusException.class, () -> service.update(body)).getStatusCode());
        when(repository.findById(5L))
                .thenReturn(Optional.of(Map.of("indikatorProgramId", 1L, "unitKerjaId", 2L, "tahun", 2026)))
                .thenReturn(Optional.empty());
        assertEquals(HttpStatus.NOT_FOUND, assertThrows(ResponseStatusException.class, () -> service.update(body)).getStatusCode());
    }
}
