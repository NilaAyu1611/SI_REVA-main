package id.go.sireva.pemantauan;

import java.math.BigDecimal;
import java.util.Map;

import com.fasterxml.jackson.databind.JsonNode;
import id.go.sireva.common.JsonValues;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class PemantauanProgramService {
    private final PemantauanProgramRepository repository;

    public PemantauanProgramService(PemantauanProgramRepository repository) {
        this.repository = repository;
    }

    public Object find(Long id, Integer tahun) {
        int y = RenstraYears.clamp(tahun);
        if (id == null) {
            return repository.findAll(y);
        }
        return repository.findById(id, y).orElse(null);
    }

    public Map<String, Object> create(JsonNode body) {
        Long sasaranId = JsonValues.longValue(body, "sasaranProgramId");
        if (sasaranId == null) {
            sasaranId = JsonValues.longValue(body, "sasaranId");
        }
        if (sasaranId == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "sasaranProgramId wajib diisi.");
        }
        long indikatorId = JsonValues.requireLong(body, "indikatorId", "indikatorId wajib diisi.");
        if (!repository.indikatorMatchesSasaran(sasaranId, indikatorId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Indikator program tidak terhubung ke sasaran program yang dipilih.");
        }
        return repository.insert(sasaranId, indikatorId, realisasi(body), JsonValues.decimal(body, "realisasiKik"),
                analisaCapaian(body), analisaPermasalahan(body), tindakLanjut(body));
    }

    public Map<String, Object> update(JsonNode body) {
        long id = JsonValues.requireLong(body, "id", "ID is required");
        return repository.update(id, realisasi(body), JsonValues.decimal(body, "realisasiKik"),
                analisaCapaian(body), analisaPermasalahan(body), tindakLanjut(body)).orElse(null);
    }

    public Map<String, Object> delete(Long id) {
        if (id == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "ID is required");
        }
        repository.deleteById(id);
        return Map.of("success", true);
    }

    private BigDecimal realisasi(JsonNode body) {
        BigDecimal value = JsonValues.decimal(body, "realisasi");
        if (value == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Field realisasi wajib diisi.");
        }
        return value;
    }

    private String analisaCapaian(JsonNode body) {
        return required(JsonValues.firstText(body, "analisaPencapaian", "analisaCapaian"), "analisaPencapaian");
    }

    private String analisaPermasalahan(JsonNode body) {
        return required(JsonValues.firstText(body, "analisaPermasalahan"), "analisaPermasalahan");
    }

    private String tindakLanjut(JsonNode body) {
        String value = JsonValues.firstText(body, "tindakLanjut", "keteranganRencanaAksi");
        return value == null ? "" : value;
    }

    private String required(String value, String field) {
        if (value == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Field " + field + " wajib diisi.");
        }
        return value;
    }
}
