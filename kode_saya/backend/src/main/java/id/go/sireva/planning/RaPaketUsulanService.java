package id.go.sireva.planning;

import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;

import com.fasterxml.jackson.databind.JsonNode;
import id.go.sireva.common.JsonValues;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class RaPaketUsulanService {
    private final RaPaketUsulanRepository repository;

    public RaPaketUsulanService(RaPaketUsulanRepository repository) {
        this.repository = repository;
    }

    public List<Map<String, Object>> list(Integer tahun, Long unitKerjaId, String status) {
        return repository.find(tahun, unitKerjaId, status);
    }

    @Transactional
    public Map<String, Object> submit(JsonNode body) {
        ResolvedAnchor anchor = resolveAnchor(body);
        long unitKerjaId = JsonValues.requireLong(body, "unitKerjaId", "unitKerjaId wajib.");
        int tahun = requireYear(body);
        if (unitKerjaId <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "unitKerjaId tidak valid.");
        }
        lockAnchor(anchor, unitKerjaId, tahun);

        if (!pkApproved(anchor, unitKerjaId, tahun)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Target PK indikator belum disetujui verifikator.");
        }

        int count = aktivitasCount(anchor, unitKerjaId, tahun);
        if (count <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Isi minimal satu aktivitas rencana aksi untuk indikator ini.");
        }

        Optional<Map<String, Object>> current = findRow(anchor, unitKerjaId, tahun);
        if (current.isPresent()) {
            String st = String.valueOf(current.get().getOrDefault("status", "draft"));
            if ("proposed".equals(st)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Paket sudah menunggu verifikasi.");
            }
            if ("approved".equals(st)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Paket sudah disetujui.");
            }
        }

        return repository.upsert(
                anchor.planningLevel(),
                anchor.indikatorStrategisId(),
                anchor.indikatorProgramId(),
                anchor.indikatorKinerjaId(),
                anchor.ssId(),
                anchor.spId(),
                anchor.skId(),
                unitKerjaId,
                tahun,
                count,
                "proposed");
    }

    @Transactional
    public Map<String, Object> approve(JsonNode body) {
        ResolvedAnchor anchor = resolveAnchor(body);
        int tahun = requireYear(body);
        long unitKerjaId = resolveUnitKerjaId(body, anchor, tahun);
        lockAnchor(anchor, unitKerjaId, tahun);

        Map<String, Object> current = findRow(anchor, unitKerjaId, tahun)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Usulan RA tidak ditemukan."));
        if (!"proposed".equals(String.valueOf(current.get("status")))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Tidak ada usulan menunggu verifikasi.");
        }
        int count = aktivitasCount(anchor, unitKerjaId, tahun);
        Object submittedCount = current.get("aktivitasCount");
        if (!(submittedCount instanceof Number) || count <= 0 || count != ((Number) submittedCount).intValue()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Aktivitas paket tidak sesuai dengan pengajuan. Tolak dan ajukan kembali setelah data ditinjau.");
        }
        long id = ((Number) current.get("id")).longValue();
        return repository.patchStatus(id, "approved", null)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Gagal menyetujui."));
    }

    @Transactional
    public Map<String, Object> reject(JsonNode body) {
        String catatan = JsonValues.firstText(body, "catatan", "catatanVerifikator");
        if (catatan == null || catatan.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "catatan wajib saat menolak.");
        }
        ResolvedAnchor anchor = resolveAnchor(body);
        int tahun = requireYear(body);
        long unitKerjaId = resolveUnitKerjaId(body, anchor, tahun);
        lockAnchor(anchor, unitKerjaId, tahun);

        Map<String, Object> current = findRow(anchor, unitKerjaId, tahun)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Usulan RA tidak ditemukan."));
        String paketStatus = String.valueOf(current.get("status"));
        if (!"proposed".equals(paketStatus) && !"approved".equals(paketStatus)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Tidak ada usulan yang dapat ditolak.");
        }
        long id = ((Number) current.get("id")).longValue();
        return repository.patchStatus(id, "rejected", catatan.trim())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Gagal menolak."));
    }

    private long resolveUnitKerjaId(JsonNode body, ResolvedAnchor anchor, int tahun) {
        Long uk = JsonValues.longValue(body, "unitKerjaId");
        if (uk != null && uk > 0) {
            return uk;
        }

        long indikatorId = switch (anchor.planningLevel()) {
            case "strategis" -> anchor.indikatorStrategisId();
            case "program" -> anchor.indikatorProgramId();
            default -> anchor.indikatorKinerjaId();
        };
        return repository
                .resolveUnitKerjaIdForAnchor(anchor.planningLevel(), indikatorId, tahun)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "unitKerjaId wajib."));
    }

    private static int requireYear(JsonNode body) {
        long year = JsonValues.requireLong(body, "tahun", "tahun wajib.");
        if (year <= 0 || year > Short.MAX_VALUE) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "tahun tidak valid.");
        }
        return (int) year;
    }

    private Optional<Map<String, Object>> findRow(ResolvedAnchor anchor, long unitKerjaId, int tahun) {
        return switch (anchor.planningLevel()) {
            case "strategis" -> repository.findStrategis(anchor.indikatorStrategisId(), unitKerjaId, tahun);
            case "program" -> repository.findProgram(anchor.indikatorProgramId(), unitKerjaId, tahun);
            default -> repository.findKegiatan(anchor.indikatorKinerjaId(), unitKerjaId, tahun);
        };
    }

    private boolean pkApproved(ResolvedAnchor anchor, long unitKerjaId, int tahun) {
        return switch (anchor.planningLevel()) {
            case "strategis" ->
                    repository.pkStrategisApproved(anchor.indikatorStrategisId(), unitKerjaId, tahun);
            case "program" -> repository.pkProgramApproved(anchor.indikatorProgramId(), unitKerjaId, tahun);
            default -> repository.pkKegiatanApproved(anchor.indikatorKinerjaId(), unitKerjaId, tahun);
        };
    }

    private int aktivitasCount(ResolvedAnchor anchor, long unitKerjaId, int tahun) {
        return switch (anchor.planningLevel()) {
            case "strategis" -> repository.countAktivitasStrategis(anchor.indikatorStrategisId(), unitKerjaId, tahun);
            case "program" -> repository.countAktivitasProgram(anchor.indikatorProgramId(), unitKerjaId, tahun);
            default -> repository.countAktivitasKegiatan(anchor.indikatorKinerjaId(), unitKerjaId, tahun);
        };
    }

    private void lockAnchor(ResolvedAnchor anchor, long unitKerjaId, int tahun) {
        long id = switch (anchor.planningLevel()) {
            case "strategis" -> anchor.indikatorStrategisId();
            case "program" -> anchor.indikatorProgramId();
            default -> anchor.indikatorKinerjaId();
        };
        repository.lockScope(anchor.planningLevel(), id, unitKerjaId, tahun);
    }

    private ResolvedAnchor resolveAnchor(JsonNode body) {
        String level = JsonValues.firstText(body, "planningLevel");
        if (level == null || level.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "planningLevel wajib (strategis|program|kegiatan).");
        }
        level = level.trim().toLowerCase(Locale.ROOT);
        Long ssId = JsonValues.longValue(body, "ssId");
        Long spId = JsonValues.longValue(body, "spId");
        Long skId = JsonValues.longValue(body, "skId");

        return switch (level) {
            case "strategis" -> {
                long ind = JsonValues.requireLong(body, "indikatorStrategisId", "indikatorStrategisId wajib.");
                yield new ResolvedAnchor(level, ind, null, null, ssId, spId, skId);
            }
            case "program" -> {
                long ind = JsonValues.requireLong(body, "indikatorProgramId", "indikatorProgramId wajib.");
                yield new ResolvedAnchor(level, null, ind, null, ssId, spId, skId);
            }
            case "kegiatan" -> {
                Long ind = JsonValues.longValue(body, "indikatorKinerjaId");
                if (ind == null || ind <= 0) {
                    ind = JsonValues.requireLong(body, "recordId", "indikatorKinerjaId wajib.");
                }
                yield new ResolvedAnchor(level, null, null, ind, ssId, spId, skId);
            }
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "planningLevel tidak valid.");
        };
    }

    private record ResolvedAnchor(
            String planningLevel,
            Long indikatorStrategisId,
            Long indikatorProgramId,
            Long indikatorKinerjaId,
            Long ssId,
            Long spId,
            Long skId) {}
}