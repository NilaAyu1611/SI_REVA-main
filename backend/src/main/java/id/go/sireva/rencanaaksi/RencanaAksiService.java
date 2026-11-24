package id.go.sireva.rencanaaksi;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import com.fasterxml.jackson.databind.JsonNode;
import id.go.sireva.common.JsonValues;
import id.go.sireva.planning.RaPaketUsulanRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class RencanaAksiService {
    private final RencanaAksiRepository repository;
    private final RaPaketUsulanRepository raPaketRepository;

    public RencanaAksiService(RencanaAksiRepository repository, RaPaketUsulanRepository raPaketRepository) {
        this.repository = repository;
        this.raPaketRepository = raPaketRepository;
    }

    public List<Map<String, Object>> find(
            Long id,
            String planningLevel,
            Long unitKerjaId,
            Integer tahun,
            Long indikatorStrategisId,
            Long indikatorProgramId,
            Long indikatorKinerjaId,
            Long indikatorId,
            Long skId) {
        if (id != null) {
            return repository.findByIdWithLabels(id).map(List::of).orElseGet(List::of);
        }
        var filter = resolveQueryFilter(
                planningLevel,
                unitKerjaId,
                tahun,
                indikatorStrategisId,
                indikatorProgramId,
                indikatorKinerjaId,
                indikatorId,
                skId);
        if (!filter.isEmpty()) {
            return repository.findWithLabels(filter);
        }
        return repository.findAllWithLabels();
    }

    private RencanaAksiQueryFilter resolveQueryFilter(
            String planningLevel,
            Long unitKerjaId,
            Integer tahun,
            Long indikatorStrategisId,
            Long indikatorProgramId,
            Long indikatorKinerjaId,
            Long indikatorId,
            Long skId) {
        String level = RencanaAksiQueryFilter.normalizeLevel(planningLevel);
        Long iss = positive(indikatorStrategisId);
        Long ip = positive(indikatorProgramId);
        Long iku = positive(indikatorKinerjaId);
        if (iku == null) {
            iku = positive(indikatorId);
        }
        Long sk = positive(skId);

        if (iss == null && ip == null && iku != null && level.isEmpty()) {
            if (repository.indikatorStrategisExists(iku)) {
                iss = iku;
                iku = null;
                level = "strategis";
            } else if (repository.indikatorProgramExists(iku)) {
                ip = iku;
                iku = null;
                level = "program";
            } else if (repository.resolveSkIdForIndikatorKinerja(iku).isPresent()) {
                level = "kegiatan";
            }
        }

        if ("strategis".equals(level) && iss != null && iku != null && iss.equals(iku)) {
            iku = null;
        }
        if ("program".equals(level) && ip != null && iku != null && ip.equals(iku)) {
            iku = null;
        }

        return new RencanaAksiQueryFilter(level, unitKerjaId, tahun, iss, ip, iku, sk);
    }

    private static Long positive(Long v) {
        return v != null && v > 0 ? v : null;
    }

    @Transactional
    public Map<String, Object> create(JsonNode body) {
        String nama = JsonValues.requireText(body, "Nama rencana aksi wajib diisi.", "namaAksi", "namaRencanaAksi");
        List<Object> numbers = new ArrayList<>();
        for (String column : RencanaAksiRepository.NUMERIC_COLUMNS) {
            numbers.add(JsonValues.decimalOrZero(body, column));
        }

        String planningLevel = normalizeLevel(JsonValues.firstText(body, "planningLevel", "anchor", "level"));
        Long sasaranStrategisId = firstLong(body, "sasaranStrategisId", "ssId", "sasaran_strategis_id");
        Long sasaranProgramId = firstLong(body, "sasaranProgramId", "spId", "sasaran_program_id");

        Long indikatorStrategisId = firstLong(body, "indikatorStrategisId", "indikator_strategis_id");
        Long indikatorProgramId = firstLong(body, "indikatorProgramId", "indikator_program_id");
        Long indikatorKinerjaId = firstLong(body, "indikatorKinerjaId", "indikator_kinerja_id");
        Long skIdHint = firstLong(body, "indikatorId", "skId", "indikator_id");
        
        if (indikatorKinerjaId != null && indikatorKinerjaId > 0
                && repository.resolveSkIdForIndikatorKinerja(indikatorKinerjaId).isPresent()
                && !"strategis".equals(planningLevel)
                && !"program".equals(planningLevel)
                && ("kegiatan".equals(planningLevel)
                        || skIdHint != null && skIdHint > 0
                        || planningLevel.isEmpty())) {
            planningLevel = "kegiatan";
            indikatorStrategisId = null;
            indikatorProgramId = null;
        }

        if (!"kegiatan".equals(planningLevel)
                && indikatorStrategisId == null
                && indikatorProgramId == null
                && indikatorKinerjaId != null
                && indikatorKinerjaId > 0) {
            if (sasaranStrategisId != null
                    && repository.resolveIndikatorStrategisId(indikatorKinerjaId, sasaranStrategisId).isPresent()) {
                indikatorStrategisId = indikatorKinerjaId;
                if (planningLevel.isEmpty()) {
                    planningLevel = "strategis";
                }
            } else if (repository.indikatorStrategisExists(indikatorKinerjaId)) {
                indikatorStrategisId = indikatorKinerjaId;
                if (planningLevel.isEmpty()) {
                    planningLevel = "strategis";
                }
            } else if (sasaranProgramId != null && repository.indikatorProgramExists(indikatorKinerjaId)) {
                indikatorProgramId = indikatorKinerjaId;
                if (planningLevel.isEmpty()) {
                    planningLevel = "program";
                }
            } else if (repository.indikatorProgramExists(indikatorKinerjaId)) {
                indikatorProgramId = indikatorKinerjaId;
                if (planningLevel.isEmpty()) {
                    planningLevel = "program";
                }
            }
        }
        if ("kegiatan".equals(planningLevel)) {
            indikatorStrategisId = null;
            indikatorProgramId = null;
        }

        Map<String, Object> saved;

        if ("strategis".equals(planningLevel) || indikatorStrategisId != null) {
            long rawId = indikatorStrategisId != null ? indikatorStrategisId
                    : indikatorKinerjaId != null ? indikatorKinerjaId : 0;
            long resolvedId = repository.resolveIndikatorStrategisId(rawId, sasaranStrategisId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST,
                            "Indikator strategis tidak ditemukan. Pastikan migrasi DB 0031 sudah dijalankan dan master SS sinkron (id="
                                    + rawId + ")."));
            saved = insertStrategicActivity(body, resolvedId, nama, numbers)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST,
                            "Gagal menyimpan ke indikator strategis — kolom indikator_strategis_id belum ada? Jalankan migrasi 0031 lalu restart backend."));
        } else if ("program".equals(planningLevel) || indikatorProgramId != null) {
            long rawId = indikatorProgramId != null ? indikatorProgramId
                    : indikatorKinerjaId != null ? indikatorKinerjaId : 0;
            if (rawId <= 0 || !repository.indikatorProgramExists(rawId)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Indikator program tidak ditemukan.");
            }
            saved = insertProgramActivity(body, rawId, nama, numbers)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST,
                            "Gagal menyimpan ke indikator program — jalankan migrasi 0030 lalu restart backend."));
        } else if (indikatorKinerjaId != null && indikatorKinerjaId > 0) {
            var skOpt = repository.resolveSkIdForIndikatorKinerja(indikatorKinerjaId);
            if (skOpt.isPresent()) {
                saved = insertKegiatanActivity(body, skOpt.get(), indikatorKinerjaId, nama, numbers)
                        .orElseThrow(() -> new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                                "Gagal menyimpan Rencana Aksi."));
            } else if (repository.indikatorProgramExists(indikatorKinerjaId)) {
                saved = insertProgramActivity(body, indikatorKinerjaId, nama, numbers)
                        .orElseThrow(() -> new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                                "Gagal menyimpan Rencana Aksi."));
            } else if (repository.resolveIndikatorStrategisId(indikatorKinerjaId, sasaranStrategisId).isPresent()) {
                long resolved = repository.resolveIndikatorStrategisId(indikatorKinerjaId, sasaranStrategisId).get();
                saved = insertStrategicActivity(body, resolved, nama, numbers)
                        .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST,
                                "Gagal menyimpan ke indikator strategis — jalankan migrasi 0031 dan restart backend."));
            } else {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Indikator tidak dikenali. Untuk SS/SP buka form dari daftar Rencana Aksi (bukan master SK).");
            }
        } else {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Indikator kinerja wajib dipilih untuk aktivitas kegiatan.");
        }
        Object rawId = saved.get("id");
        if (rawId == null) {
            return saved;
        }
        long newId = Long.parseLong(String.valueOf(rawId));
        return repository.findByIdWithLabels(newId)
                .orElse(saved);
    }

    private java.util.Optional<Map<String, Object>> insertStrategicActivity(
            JsonNode body, long indikatorId, String nama, List<Object> numbers) {
        long unitId = JsonValues.requireLong(body, "unitKerjaId", "Unit kerja wajib untuk aktivitas strategis.");
        long tahun = JsonValues.requireLong(body, "tahun", "Tahun wajib untuk aktivitas strategis.");
        if (unitId <= 0 || tahun <= 0 || tahun > Short.MAX_VALUE) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unit kerja atau tahun tidak valid.");
        }
        lockEditableScope("strategis", indikatorId, unitId, (int) tahun);
        return repository.insertForStrategis(indikatorId, unitId, (int) tahun, nama, numbers);
    }

    private java.util.Optional<Map<String, Object>> insertProgramActivity(
            JsonNode body, long indikatorId, String nama, List<Object> numbers) {
        long unitId = JsonValues.requireLong(body, "unitKerjaId", "Unit kerja wajib untuk aktivitas program.");
        int tahun = requireYear(body);
        if (unitId <= 0 || !repository.programBelongsToUnit(indikatorId, unitId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Indikator program tidak termasuk unit kerja tersebut.");
        }
        lockEditableScope("program", indikatorId, unitId, tahun);
        return repository.insertForProgram(indikatorId, unitId, tahun, nama, numbers);
    }

    private java.util.Optional<Map<String, Object>> insertKegiatanActivity(
            JsonNode body, long skId, long indikatorId, String nama, List<Object> numbers) {
        long unitId = JsonValues.requireLong(body, "unitKerjaId", "Unit kerja wajib untuk aktivitas kegiatan.");
        int tahun = requireYear(body);
        if (unitId <= 0 || !repository.kegiatanBelongsToUnit(indikatorId, unitId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Indikator kegiatan tidak termasuk unit kerja tersebut.");
        }
        lockEditableScope("kegiatan", indikatorId, unitId, tahun);
        return repository.insert(skId, indikatorId, unitId, tahun, nama, numbers);
    }

    private static int requireYear(JsonNode body) {
        long tahun = JsonValues.requireLong(body, "tahun", "Tahun aktivitas wajib diisi.");
        if (tahun <= 0 || tahun > Short.MAX_VALUE) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tahun aktivitas tidak valid.");
        }
        return (int) tahun;
    }

    private void lockEditableScope(String level, long indicatorId, long unitId, int tahun) {
        raPaketRepository.lockScope(level, indicatorId, unitId, tahun);
        var current = switch (level) {
            case "strategis" -> raPaketRepository.findStrategis(indicatorId, unitId, tahun);
            case "program" -> raPaketRepository.findProgram(indicatorId, unitId, tahun);
            default -> raPaketRepository.findKegiatan(indicatorId, unitId, tahun);
        };
        if (current.isPresent()) {
            String status = String.valueOf(current.get().get("status"));
            if (!"draft".equals(status) && !"rejected".equals(status)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Paket sudah diajukan atau disetujui; aktivitas terkunci.");
            }
        }
    }

    private Map<String, Object> lockEditableActivity(long id, Map<String, Object> row) {
        Long iss = positiveNumber(row.get("indikatorStrategisId"));
        Long ip = positiveNumber(row.get("indikatorProgramId"));
        Long iku = positiveNumber(row.get("indikatorKinerjaId"));
        Long unit = positiveNumber(row.get("unitKerjaId"));
        Long year = positiveNumber(row.get("tahun"));
        if (unit == null || year == null || year > Short.MAX_VALUE || (iss == null && ip == null && iku == null)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Aktivitas lama belum memiliki indikator, unit, atau tahun yang jelas; perlu ditetapkan terlebih dahulu.");
        }
        String level = iss != null ? "strategis" : ip != null ? "program" : "kegiatan";
        long indicator = iss != null ? iss : ip != null ? ip : iku;
        lockEditableScope(level, indicator, unit, year.intValue());
        var current = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Rencana aksi tidak ditemukan."));
        for (String key : List.of("indikatorStrategisId", "indikatorProgramId", "indikatorKinerjaId", "unitKerjaId", "tahun")) {
            if (!java.util.Objects.equals(positiveNumber(row.get(key)), positiveNumber(current.get(key)))) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Konteks aktivitas berubah; muat ulang data.");
            }
        }
        return current;
    }

    private static Long positiveNumber(Object value) {
        if (!(value instanceof Number number) || number.longValue() <= 0) return null;
        return number.longValue();
    }

    @Transactional
    public Map<String, Object> update(JsonNode body) {
        long id = JsonValues.requireLong(body, "id", "ID is required");
        var existing = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Rencana aksi tidak ditemukan."));
        existing = lockEditableActivity(id, existing);
        List<String> columns = new ArrayList<>();
        List<Object> values = new ArrayList<>();

        Long indikatorKinerjaId = JsonValues.longValue(body, "indikatorKinerjaId");
        if (indikatorKinerjaId != null) {
            if (!indikatorKinerjaId.equals(positiveNumber(existing.get("indikatorKinerjaId")))) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Indikator aktivitas tidak dapat diubah.");
            }
        } else {
            Long indikatorId = JsonValues.longValue(body, "indikatorId");
            if (indikatorId != null && !indikatorId.equals(positiveNumber(existing.get("indikatorId")))) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Sasaran aktivitas tidak dapat diubah.");
            }
        }
        String nama = JsonValues.firstText(body, "namaAksi", "namaRencanaAksi");
        if (nama != null && !nama.isBlank()) {
            columns.add("nama_rencana_aksi");
            values.add(nama);
        }
        for (String column : RencanaAksiRepository.NUMERIC_COLUMNS) {
            var value = JsonValues.decimal(body, column);
            if (value != null) {
                columns.add(column);
                values.add(value);
            }
        }

        var updated = columns.isEmpty() ? repository.findById(id) : repository.update(id, columns, values);
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("success", true);
        response.put("data", updated.orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Rencana aksi tidak ditemukan.")));
        return response;
    }

    @Transactional
    public Map<String, Object> delete(JsonNode body) {
        long id = JsonValues.requireLong(body, "id", "ID is required");
        var existing = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Rencana aksi tidak ditemukan."));
        existing = lockEditableActivity(id, existing);
        if (!repository.deleteById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Rencana aksi tidak ditemukan.");
        }
        raPaketRepository.reconcilePaketAfterAktivitasChange(existing);
        return Map.of("success", true);
    }

    private static String normalizeLevel(String raw) {
        if (raw == null || raw.isBlank()) {
            return "";
        }
        return raw.trim().toLowerCase();
    }

    private static Long firstLong(JsonNode body, String... keys) {
        for (String key : keys) {
            Long v = JsonValues.longValue(body, key);
            if (v != null && v > 0) {
                return v;
            }
        }
        return null;
    }
}