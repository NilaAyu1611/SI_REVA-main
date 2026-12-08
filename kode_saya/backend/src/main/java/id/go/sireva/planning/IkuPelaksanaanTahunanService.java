package id.go.sireva.planning;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.fasterxml.jackson.databind.JsonNode;
import id.go.sireva.common.JsonValues;

@Service
public class IkuPelaksanaanTahunanService {
    private final IkuPelaksanaanTahunanRepository repository;

    public IkuPelaksanaanTahunanService(IkuPelaksanaanTahunanRepository repository) {
        this.repository = repository;
    }

    public List<Map<String, Object>> list(Integer tahun, String level, Long unitKerjaId, String pelaksanaan) {
        return repository.list(tahun, level, unitKerjaId, pelaksanaan);
    }

    public Map<String, Object> upsert(JsonNode body) {
        int tahun = (int) JsonValues.requireLong(body, "tahun", "tahun wajib");
        String level = JsonValues.requireText(body, "level wajib", "level");
        Long indikatorIdBox = JsonValues.longValue(body, "indikatorId");
        if (indikatorIdBox == null) {
            indikatorIdBox = JsonValues.longValue(body, "indikator_id");
        }
        if (indikatorIdBox == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "indikator_id wajib");
        }
        Long unitKerjaIdBox = JsonValues.longValue(body, "unitKerjaId");
        if (unitKerjaIdBox == null) {
            unitKerjaIdBox = JsonValues.longValue(body, "unit_kerja_id");
        }
        if (unitKerjaIdBox == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "unit_kerja_id wajib");
        }
        String pelaksanaan = JsonValues.requireText(body, "pelaksanaan wajib", "pelaksanaan");
        String catatan = JsonValues.firstText(body, "catatan");
        try {
            return repository.upsert(
                    tahun, level, indikatorIdBox, unitKerjaIdBox, pelaksanaan, catatan);
        } catch (IllegalArgumentException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, exception.getMessage());
        } catch (IllegalStateException exception) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, exception.getMessage());
        }
    }

    public void delete(JsonNode body) {
        int tahun = (int) JsonValues.requireLong(body, "tahun", "tahun wajib");
        String level = JsonValues.requireText(body, "level wajib", "level");
        Long indikatorIdBox = JsonValues.longValue(body, "indikatorId");
        if (indikatorIdBox == null) {
            indikatorIdBox = JsonValues.longValue(body, "indikator_id");
        }
        if (indikatorIdBox == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "indikator_id wajib");
        }
        Long unitKerjaIdBox = JsonValues.longValue(body, "unitKerjaId");
        if (unitKerjaIdBox == null) {
            unitKerjaIdBox = JsonValues.longValue(body, "unit_kerja_id");
        }
        if (unitKerjaIdBox == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "unit_kerja_id wajib");
        }
        repository.delete(tahun, level, indikatorIdBox, unitKerjaIdBox);
    }

    public Map<String, Object> dashboardCounts(int tahun, String unitFilter) {
        long ss = repository.countDistinctTidakDilaksanakanStrategis(tahun, unitFilter);
        long sp = repository.countDistinctTidakDilaksanakanProgramEselon1(tahun, unitFilter);
        long sk = repository.countDistinctTidakDilaksanakanKegiatanEselon2(tahun, unitFilter);
        long ditunda = repository.countDistinctDitundaTotal(tahun, unitFilter);
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("ikuTidakDilaksanakanSs", ss);
        result.put("ikuTidakDilaksanakanSp", sp);
        result.put("ikuTidakDilaksanakanSk", sk);
        result.put("ikuTidakDilaksanakanTotal", ss + sp + sk);
        result.put("ikuDitundaTotal", ditunda);
        result.put("ikuPelaksanaanTabelSiap", repository.tableExists());
        return result;
    }
}