package id.go.sireva.indikatorprogram;

import java.util.ArrayList;
import java.util.List;

import com.fasterxml.jackson.databind.JsonNode;
import id.go.sireva.common.RenstraKodeStandar;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class IndikatorProgramService {
    private final IndikatorProgramRepository repository;

    public IndikatorProgramService(IndikatorProgramRepository repository) {
        this.repository = repository;
    }

    public List<IndikatorProgram> find(Integer sasaranProgramId) {
        return repository.find(sasaranProgramId);
    }

    @Transactional
    public List<IndikatorProgram> create(JsonNode body) {
        List<JsonNode> rows = new ArrayList<>();
        if (body.isArray()) {
            body.forEach(rows::add);
        } else {
            rows.add(body);
        }
        List<IndikatorProgramRequest> requests = rows.stream().map(this::toRequest).toList();
        return repository.createBatch(requests);
    }

    public List<IndikatorProgram> update(JsonNode body) {
        if (!body.hasNonNull("id") || !body.path("id").canConvertToLong()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "ID is required");
        }
        if (body.size() <= 1) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tidak ada field yang diperbarui.");
        }
        return repository.update(body);
    }

    public List<IndikatorProgram> delete(JsonNode body) {
        if (!body.hasNonNull("id") || !body.path("id").canConvertToLong()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "ID is required");
        }
        return repository.delete(body.path("id").asLong());
    }

    /** Materialisasi indikator usulan unit setelah verifikator menyetujui PK program. */
    @Transactional
    public IndikatorProgram createUsulanUnitApproved(int spId, String nama, String satuan) {
        if (nama == null || nama.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "nama wajib diisi");
        }
        String kode = repository.nextIndikatorKodeForSasaran(spId, null);
        String sat = satuan == null || satuan.isBlank() ? null : satuan.trim();
        var created = repository.createBatch(
                List.of(new IndikatorProgramRequest(null, spId, kode, nama.trim(), sat, null, null, null)));
        if (created.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Gagal membuat indikator program.");
        }
        return created.get(0);
    }

    private IndikatorProgramRequest toRequest(JsonNode row) {
        JsonNode sasaranId = row.has("sasaranProgramId") ? row.get("sasaranProgramId") : row.get("sasaran_program_id");
        Integer spId = sasaranId == null || sasaranId.isNull() ? null : sasaranId.asInt();
        String kode = text(row, "kode");
        if (spId == null) {
            return new IndikatorProgramRequest(
                    row.hasNonNull("id") ? row.path("id").asLong() : null,
                    null, kode, text(row, "nama"), text(row, "satuan"), text(row, "deskripsi"), text(row, "formula"),
                    nullableInstansi(row));
        }
        if (kode == null || kode.isBlank()) {
            String displaySp = text(row, "spKode");
            if (displaySp == null || displaySp.isBlank()) {
                displaySp = text(row, "sp_kode");
            }
            kode = repository.nextIndikatorKodeForSasaran(spId, displaySp);
        } else {
            kode = resolveKodeForCreate(spId, kode.trim());
        }
        return new IndikatorProgramRequest(
                row.hasNonNull("id") ? row.path("id").asLong() : null,
                spId, kode, text(row, "nama"), text(row, "satuan"), text(row, "deskripsi"), text(row, "formula"),
                nullableInstansi(row));
    }

    private String nullableInstansi(JsonNode row) {
        if (row.has("instansiTerkait") && !row.path("instansiTerkait").isNull()) {
            String v = row.path("instansiTerkait").asText("");
            return v.isBlank() ? null : v.trim();
        }
        if (row.has("instansi_terkait") && !row.path("instansi_terkait").isNull()) {
            String v = row.path("instansi_terkait").asText("");
            return v.isBlank() ? null : v.trim();
        }
        return null;
    }

    private String resolveKodeForCreate(int spId, String rawKode) {
        var spSeq = SasaranProgramIndikatorCodeHelper.parseSpSasaranSequence(rawKode);
        if (spSeq.isPresent()) {
            var indSeq = RenstraKodeStandar.parseIndikatorSuffix("SP", rawKode, spSeq.getAsInt());
            if (indSeq.isPresent()) {
                String normalized = SasaranProgramIndikatorCodeHelper.indikatorKode(spSeq.getAsInt(), indSeq.getAsInt());
                if (repository.indikatorKodeExistsOnSasaran(spId, normalized)) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                            "Kode " + normalized + " sudah dipakai pada sasaran program ini.");
                }
                return normalized;
            }
        }
        if (repository.indikatorKodeExistsOnSasaran(spId, rawKode)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Kode " + rawKode + " sudah dipakai pada sasaran program ini.");
        }
        return rawKode;
    }

    private String text(JsonNode row, String field) {
        JsonNode value = row.get(field);
        return value == null || value.isNull() ? null : value.asText();
    }
}