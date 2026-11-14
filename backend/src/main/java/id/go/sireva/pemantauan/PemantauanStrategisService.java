package id.go.sireva.pemantauan;

import java.math.BigDecimal;
import java.util.Map;

import com.fasterxml.jackson.databind.JsonNode;
import id.go.sireva.common.JsonValues;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class PemantauanStrategisService {
    private final PemantauanStrategisRepository repository;

    public PemantauanStrategisService(PemantauanStrategisRepository repository) {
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
        long sasaranId = JsonValues.requireLong(body, "sasaranId", "sasaranId wajib diisi.");
        long indikatorId = JsonValues.requireLong(body, "indikatorId", "indikatorId wajib diisi.");
        if (!repository.indikatorMatchesSasaran(sasaranId, indikatorId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Indikator tidak terhubung ke sasaran strategis yang dipilih.");
        }
        return repository.insert(sasaranId, indikatorId, capaian(body), analisaCapaian(body),
                analisaPermasalahan(body), keterangan(body));
    }

    public Map<String, Object> update(JsonNode body) {
        long id = JsonValues.requireLong(body, "id", "ID is required");
        return repository.update(id, capaian(body), analisaCapaian(body), analisaPermasalahan(body),
                keterangan(body)).orElse(null);
    }

    public Map<String, Object> delete(Long id) {
        if (id == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "ID is required");
        }
        repository.deleteById(id);
        return Map.of("success", true);
    }

    private BigDecimal capaian(JsonNode body) {
        BigDecimal value = JsonValues.decimal(body, "capaian");
        if (value == null) {
            value = JsonValues.decimal(body, "realisasi");
        }
        if (value == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Field capaian wajib diisi.");
        }
        return value;
    }

    private String analisaCapaian(JsonNode body) {
        return required(JsonValues.firstText(body, "analisaPencapaian", "analisaCapaian"), "analisaCapaian");
    }

    private String analisaPermasalahan(JsonNode body) {
        return required(JsonValues.firstText(body, "analisaPermasalahan"), "analisaPermasalahan");
    }

    private String keterangan(JsonNode body) {
        String value = JsonValues.firstText(body, "keteranganRencanaAksi", "tindakLanjut", "keterangan");
        return value == null ? "" : value;
    }

    private String required(String value, String field) {
        if (value == null || value.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Field " + field + " wajib diisi.");
        }
        return value;
    }
}
