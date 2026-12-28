package id.go.sireva.visimisitujuan;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import id.go.sireva.periode.Periode;
import id.go.sireva.periode.PeriodeRepository;

@ExtendWith(MockitoExtension.class)
class VisiMisiTujuanServiceTest {
    @Mock
    private VisiRepository visiRepository;

    @Mock
    private MisiRepository misiRepository;

    @Mock
    private TujuanRepository tujuanRepository;

    @Mock
    private PeriodeRepository periodeRepository;

    private VisiMisiTujuanService service;

    @BeforeEach
    void setUp() {
        service = new VisiMisiTujuanService(visiRepository, misiRepository, tujuanRepository, periodeRepository);
    }

    @Test
    void findVisiReturnsRowsFromRepository() {
        List<Visi> visions = List.of(new Visi(1L, 2, "V.01", "Visi", null));
        when(visiRepository.find(null)).thenReturn(visions);

        assertEquals(visions, service.findVisi(null));
    }

    @Test
    void saveVisiRejectsBlankText() {
        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> service.saveVisi(new VisiRequest(null, 2, " ", null)));

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
    }

    @Test
    void saveMisiDelegatesRequest() {
        when(visiRepository.find(1L)).thenReturn(List.of(new Visi(1L, 2, "V.01", "Visi", null)));
        when(misiRepository.nextMisiSequenceForVisi(1, 1, null)).thenReturn(1);
        MisiRequest request = new MisiRequest(null, 1, null, "Misi");
        List<Misi> missions = List.of(new Misi(3L, 1, "V.01.01", "Misi"));
        when(misiRepository.save(argThat(r -> r.visiId() == 1 && "V.01.01".equals(r.kode())))).thenReturn(missions);

        assertEquals(missions, service.saveMisi(request));
    }

    @Test
    void saveVisiUsesKodeUrutPerPeriode() {
        when(visiRepository.nextVisiSequenceForPeriode(2)).thenReturn(1);
        when(visiRepository.save(argThat(r -> r.periodeId() != null && r.periodeId() == 2
                && "V.01".equals(r.kode()) && "Visi baru".equals(r.visiText()))))
                .thenReturn(List.of(new Visi(5L, 2, "V.01", "Visi baru", null)));

        List<Visi> saved = service.saveVisi(new VisiRequest(null, 2, "Visi baru", null));

        assertEquals("V.01", saved.get(0).kode());
        assertEquals(2, saved.get(0).periodeId());
    }

    @Test
    void saveVisiRequiresPeriodeOnCreate() {
        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> service.saveVisi(new VisiRequest(null, null, "Visi", null)));

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
    }

    @Test
    void saveMisiGeneratesKodeFromVisiInduk() {
        when(visiRepository.find(2L)).thenReturn(List.of(new Visi(2L, null, "V.02", "Visi dua", null)));
        when(misiRepository.nextMisiSequenceForVisi(2, 2, null)).thenReturn(1);
        when(misiRepository.save(argThat(r -> "V.02.01".equals(r.kode()) && r.visiId() == 2)))
                .thenReturn(List.of(new Misi(9L, 2, "V.02.01", "Misi baru")));

        List<Misi> saved = service.saveMisi(new MisiRequest(null, 2, null, "Misi baru"));

        assertEquals("V.02.01", saved.get(0).kode());
    }

    @Test
    void saveTujuanDelegatesRequest() {
        when(tujuanRepository.nextTujuanSequenceForMisi(3)).thenReturn(1);
        TujuanRequest request = new TujuanRequest(null, 3, null, "Tujuan");
        List<Tujuan> goals = List.of(new Tujuan(4L, 3, "T.01", "Tujuan"));
        when(tujuanRepository.save(argThat(r -> r.misiId() == 3 && "T.01".equals(r.kode())))).thenReturn(goals);

        assertEquals(goals, service.saveTujuan(request));
    }

    @Test
    void deleteVisiRequiresId() {
        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> service.deleteVisi(null));

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        verifyNoInteractions(visiRepository);
    }
}