package id.go.sireva.indikatorstrategis;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class IndikatorStrategisService {
    private final IndikatorStrategisRepository repository;

    public IndikatorStrategisService(IndikatorStrategisRepository repository) {
        this.repository = repository;
    }

    public List<IndikatorStrategis> find(Integer sasaranId) {
        return repository.find(sasaranId);
    }

    public Map<String, String> nextKode(int sasaranStrategisId) {
        int primaryId = repository.resolvePrimarySasaranId(sasaranStrategisId);
        String kode = buildNextIndikatorKode(primaryId);
        return Map.of("kode", kode, "sasaranStrategisId", String.valueOf(primaryId));
    }

    @Transactional
    public List<IndikatorStrategis> create(JsonNode body) {
        List<JsonNode> rows = new ArrayList<>();
        if (body.isArray()) {
            body.forEach(rows::add);
        } else {
            rows.add(body);
        }

        Set<String> batchKodes = new HashSet<>();
        for (JsonNode row : rows) {
            Integer ssId = readSasaranId(row);
            if (ssId == null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "sasaranStrategisId wajib diisi");
            }
            int primaryId = repository.resolvePrimarySasaranId(ssId);
            String clientKode = text(row, "kode");
            if (clientKode != null && !clientKode.isBlank()) {
                String kode = normalizeIkssKode(clientKode.trim());
                if (repository.existsKodeInKodeGroup(primaryId, kode, null)) {
                    throw new ResponseStatusException(HttpStatus.CONFLICT,
                            "Kode " + kode + " sudah dipakai pada " + groupLabel(primaryId) + ".");
                }
                String key = kode.toUpperCase(Locale.ROOT);
                if (!batchKodes.add(key)) {
                    throw new ResponseStatusException(HttpStatus.CONFLICT,
                            "Kode " + kode + " duplikat dalam permintaan yang sama.");
                }
            }
        }

        List<IndikatorStrategis> indicators = new ArrayList<>();
        int nextSuffix = -1;
        int nextPrimaryId = 0;
        for (JsonNode row : rows) {
            Integer ssId = readSasaranId(row);
            int primaryId = repository.resolvePrimarySasaranId(ssId);
            if (nextSuffix < 0 || nextPrimaryId != primaryId) {
                nextPrimaryId = primaryId;
                nextSuffix = repository.nextIndikatorSuffixForKodeGroup(primaryId);
            }
            String clientKode = text(row, "kode");
            IndikatorStrategis built = toIndicator(row, primaryId,
                    clientKode == null || clientKode.isBlank() ? nextSuffix : null);
            if (clientKode == null || clientKode.isBlank()) {
                nextSuffix++;
            }
            if (repository.existsKodeInKodeGroup(primaryId, built.kode(), null)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "Kode " + built.kode() + " sudah dipakai pada " + groupLabel(primaryId) + ".");
            }
            indicators.add(built);
        }
        return repository.createBatch(indicators);
    }

    public List<IndikatorStrategis> update(JsonNode body) {
        if (!body.hasNonNull("id") || !body.path("id").canConvertToLong()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "ID is required");
        }
        if (body.size() <= 1) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tidak ada field yang diperbarui.");
        }
        return repository.update(body);
    }

    public List<IndikatorStrategis> delete(JsonNode body) {
        if (!body.hasNonNull("id") || !body.path("id").canConvertToLong()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "ID is required");
        }
        return repository.delete(body.path("id").asLong());
    }

    /** Materialisasi indikator usulan unit setelah verifikator menyetujui PK strategis. */
    @Transactional
    public IndikatorStrategis createUsulanUnitApproved(int ssId, String nama, String satuan) {
        if (nama == null || nama.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "nama wajib diisi");
        }
        int primaryId = repository.resolvePrimarySasaranId(ssId);
        String kode = buildNextIndikatorKode(primaryId);
        String sat = SasaranStrategisIndikatorCodeHelper.normalizeSatuan(nama.trim(), satuan);
        var built = new IndikatorStrategis(null, primaryId, kode, nama.trim(), sat, null, null, null);
        var created = repository.createBatch(List.of(built));
        if (created.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Gagal membuat indikator strategis.");
        }
        return created.get(0);
    }

    private Integer readSasaranId(JsonNode row) {
        JsonNode sasaranId = row.get("sasaranStrategisId");
        return sasaranId == null || sasaranId.isNull() ? null : sasaranId.asInt();
    }

    private IndikatorStrategis toIndicator(JsonNode row, int primarySasaranId, Integer forcedSeq) {
        String kode = text(row, "kode");
        if (kode != null && !kode.isBlank()) {
            kode = normalizeIkssKode(kode.trim());
        } else if (primarySasaranId > 0) {
            int suffix = forcedSeq != null ? forcedSeq : repository.nextIndikatorSuffixForKodeGroup(primarySasaranId);
            kode = buildIndikatorKodeForSasaran(primarySasaranId, suffix);
        }
        String satuan = SasaranStrategisIndikatorCodeHelper.normalizeSatuan(text(row, "nama"), text(row, "satuan"));
        String instansi = nullableInstansi(row);
        return new IndikatorStrategis(row.hasNonNull("id") ? row.path("id").asLong() : null,
                primarySasaranId > 0 ? primarySasaranId : readSasaranId(row), kode, text(row, "nama"),
                satuan, text(row, "deskripsi"), text(row, "formula"), instansi);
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

    private String buildNextIndikatorKode(int primarySasaranId) {
        int suffix = repository.nextIndikatorSuffixForKodeGroup(primarySasaranId);
        return buildIndikatorKodeForSasaran(primarySasaranId, suffix);
    }

    private String buildIndikatorKodeForSasaran(int primarySasaranId, int suffix) {
        int ssSeq = 1;
        var kodeSs = repository.findKodeSsBySasaranId(primarySasaranId);
        if (kodeSs.isPresent()) {
            var parsed = SasaranStrategisIndikatorCodeHelper.parseSsSasaranSequence(kodeSs.get());
            if (parsed.isPresent()) {
                ssSeq = parsed.getAsInt();
            }
        }
        return SasaranStrategisIndikatorCodeHelper.indikatorKode(ssSeq, suffix);
    }

    private static String groupLabel(int primarySasaranId) {
        return "sasaran strategis yang sama (grup SS)";
    }

    private String text(JsonNode row, String field) {
        JsonNode value = row.get(field);
        return value == null || value.isNull() ? null : value.asText();
    }

    private static String normalizeIkssKode(String raw) {
        if (raw.matches("(?i)ikss-\\d+")) {
            return raw.toUpperCase(java.util.Locale.ROOT).replaceFirst("(?i)ikss-", "IKSS-");
        }
        return raw;
    }
}