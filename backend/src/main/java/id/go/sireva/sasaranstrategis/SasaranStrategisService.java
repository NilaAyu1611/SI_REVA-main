package id.go.sireva.sasaranstrategis;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;

import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class SasaranStrategisService {
    private final SasaranStrategisRepository repository;

    public SasaranStrategisService(SasaranStrategisRepository repository) {
        this.repository = repository;
    }

    public Object find(Long id) {
        if (id == null) {
            return repository.findAllFlattened();
        }
        SasaranStrategis item = repository.findActiveById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Data tidak ditemukan"));
        List<Map<String, Object>> indicators = repository.findIndicatorsAndTargets(id);

        Map<String, Object> result = new LinkedHashMap<>();
        Map<String, Object> detail = new LinkedHashMap<>();
        detail.put("id", item.id());
        detail.put("tahun", item.tahun());
        detail.put("nomor_urut", item.nomorUrut());
        detail.put("kode_ss", item.kodeSs());
        detail.put("nama_ss", item.namaSs());
        detail.put("pengampu", item.pengampu());
        detail.put("instansi_terkait", item.instansiTerkait());
        result.put("success", true);
        result.put("data", detail);
        result.put("id", item.id());
        result.put("ssId", item.id());
        result.put("kode", item.kodeSs());
        result.put("kodeSs", item.kodeSs());
        result.put("sasaranText", item.namaSs());
        result.put("namaSs", item.namaSs());
        result.put("tahun", item.tahun());
        result.put("nomorUrut", item.nomorUrut());
        result.put("pengampu", item.pengampu());
        result.put("instansiTerkait", item.instansiTerkait());
        result.put("indikatorStrategis", indicators);
        return result;
    }

    @Transactional
    public Map<String, Object> create(JsonNode body) {
        String name = firstText(body, "nama_ss", "sasaranText", "nama");
        if (name == null || name.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "nama_ss atau sasaranText wajib diisi");
        }
        String year = body.hasNonNull("tahun") ? body.path("tahun").asText() : "2026";
        repository.lockYear(year);
        int nextSsSeq = repository.nextFreeSsSequence(year);
        int nextOrder = repository.nextFreeNomorUrut(year);
        String generatedCode = id.go.sireva.common.RenstraKodeStandar.sasaran("SS", nextSsSeq);
        String requestedCode = firstText(body, "kode_ss", "kode", "kodeSs");
        String code = generatedCode;
        if (requestedCode != null && !requestedCode.isBlank()) {
            String normalized = normalizeKodeSs(requestedCode.trim());
            var reqSeq = id.go.sireva.common.RenstraKodeStandar.parseSasaranSequence("SS", normalized);
            if (reqSeq.isPresent() && reqSeq.getAsInt() == nextSsSeq) {
                code = normalized;
            }
        }
        final String resolvedCode = code;

        if (repository.findActiveIdByYearAndKode(year, resolvedCode).isPresent()) {
            String existingKode = repository.findActiveKodeByYearAndKode(year, resolvedCode).orElse(resolvedCode);
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Kode " + existingKode + " sudah ada untuk Renstra " + year
                            + ". Data tidak disimpan ulang — buka menu Ubah/Lihat pada baris tersebut, "
                            + "atau gunakan kode lain (mis. "
                            + id.go.sireva.common.RenstraKodeStandar.sasaran("SS", nextSsSeq) + ").");
        }

        String pengampu = nullableText(body, "pengampu");
        String instansi = nullableText(body, "instansi_terkait");
        Integer unitId = repository.findLanUnitId();

        Optional<Long> softDeleted = repository.findSoftDeletedIdByYearAndKode(year, resolvedCode);
        if (softDeleted.isEmpty()) {
            softDeleted = repository.findSoftDeletedIdByYearAndSsSequence(year, nextSsSeq);
        }
        SasaranStrategis saved;
        boolean restored = false;
        if (softDeleted.isPresent()) {
            saved = repository.reactivateMaster(softDeleted.get(), name, resolvedCode, pengampu, instansi, unitId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT,
                            "Gagal mengaktifkan kembali sasaran dengan kode " + resolvedCode + "."));
            restored = true;
        } else {
            saved = repository.create(year, nextOrder, resolvedCode, name, pengampu, instansi);
        }

        String message = restored ? "Sasaran strategis diaktifkan kembali (master)." : "Data berhasil ditambahkan";
        return Map.of("success", true, "message", message,
                "data", Map.of("id", saved.id(), "kode", saved.kodeSs(), "nama", saved.namaSs()));
    }

    @Transactional
    public Map<String, Object> update(Long id, JsonNode body) {
        SasaranStrategis current = repository.findActiveById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Data tidak ditemukan"));
        String newKodeRaw = firstText(body, "kode_ss", "kode", "kodeSs");
        if (newKodeRaw != null && !newKodeRaw.isBlank()) {
            String newKode = normalizeKodeSs(newKodeRaw.trim());
            if (repository.existsOtherActiveWithKode(current.tahun(), newKode, id)) {
                String existingKode = repository.findActiveKodeByYearAndKode(current.tahun(), newKode)
                        .orElse(newKode);
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "Kode " + existingKode + " sudah dipakai sasaran lain untuk Renstra "
                                + current.tahun() + ". Pilih kode SS yang belum digunakan.");
            }
        }
        SasaranStrategis updated = repository.update(id, body)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Data tidak ditemukan"));
        return Map.of("success", true, "message", "Data berhasil diperbarui",
                "data", Map.of("id", updated.id(), "kode", updated.kodeSs(), "nama", updated.namaSs()));
    }

    @Transactional
    public Map<String, Object> delete(Long id) {
        if (repository.findActiveById(id).isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Data tidak ditemukan");
        }
        if (repository.countIndikator(id) > 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Hapus semua indikator kinerja pada sasaran ini terlebih dahulu.");
        }
        if (repository.countActiveChildren(id) > 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Tidak dapat menghapus data parent karena masih memiliki data turunan.");
        }
        if (!repository.hardDeleteMaster(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Data tidak ditemukan");
        }
        return Map.of("success", true, "message",
                "Sasaran strategis dihapus permanen. Nomor kode SS dapat dipakai lagi.");
    }

    public Map<String, String> suggestNextKode(String year) {
        String tahun = year == null || year.isBlank() ? "2026" : year.trim();
        int next = repository.nextFreeSsSequence(tahun);
        String kode = id.go.sireva.common.RenstraKodeStandar.sasaran("SS", next);
        return Map.of("kode", kode, "tahun", tahun);
    }

    private String firstText(JsonNode body, String... fields) {
        for (String field : fields) {
            JsonNode value = body.get(field);
            if (value != null && !value.isNull() && !value.asText().isBlank()) {
                return value.asText();
            }
        }
        return null;
    }

    private String nullableText(JsonNode body, String field) {
        JsonNode value = body.get(field);
        return value == null || value.isNull() ? null : value.asText();
    }
    static String normalizeKodeSs(String code) {
        if (code == null || code.isBlank()) {
            return code;
        }
        return id.go.sireva.common.RenstraKodeStandar.normalizeSasaran("SS", code.trim(), 0);
    }
}