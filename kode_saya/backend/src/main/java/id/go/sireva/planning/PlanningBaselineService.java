package id.go.sireva.planning;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;

import com.fasterxml.jackson.databind.JsonNode;
import id.go.sireva.common.JsonValues;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class PlanningBaselineService {
    private final PlanningBaselineRepository repository;

    public PlanningBaselineService(PlanningBaselineRepository repository) {
        this.repository = repository;
    }

    public List<Map<String, Object>> listOverrides(Integer tahunPerencanaan, String level, Long unitKerjaId) {
        return repository.list(tahunPerencanaan, normalizeLevel(level), unitKerjaId);
    }

    public Map<String, Object> resolve(
            int tahunPerencanaan, String level, long indikatorId, long unitKerjaId) {
        String lvl = requireLevel(level);
        Optional<Map<String, Object>> manual = repository.findOverride(tahunPerencanaan, lvl, indikatorId, unitKerjaId);
        if (manual.isPresent()) {
            Object nilai = manual.get().get("nilai");
            return Map.of(
                    "tahunPerencanaan",
                    tahunPerencanaan,
                    "tahunAcuan",
                    tahunPerencanaan - 1,
                    "level",
                    lvl,
                    "indikatorId",
                    indikatorId,
                    "unitKerjaId",
                    unitKerjaId,
                    "nilai",
                    nilai,
                    "sumber",
                    "manual_injection",
                    "fromPemantauan",
                    false);
        }
        int tahunAcuan = tahunPerencanaan - 1;
        Optional<BigDecimal> capaian = repository.capaianPemantauan(lvl, tahunAcuan, indikatorId, unitKerjaId);
        if (capaian.isPresent()) {
            return Map.of(
                    "tahunPerencanaan",
                    tahunPerencanaan,
                    "tahunAcuan",
                    tahunAcuan,
                    "level",
                    lvl,
                    "indikatorId",
                    indikatorId,
                    "unitKerjaId",
                    unitKerjaId,
                    "nilai",
                    capaian.get(),
                    "sumber",
                    "capaian_tahun_sebelumnya",
                    "fromPemantauan",
                    true);
        }
        return Map.of(
                "tahunPerencanaan",
                tahunPerencanaan,
                "tahunAcuan",
                tahunAcuan,
                "level",
                lvl,
                "indikatorId",
                indikatorId,
                "unitKerjaId",
                unitKerjaId,
                "nilai",
                BigDecimal.ZERO,
                "sumber",
                "none",
                "fromPemantauan",
                false);
    }

    public Map<String, Object> resolveMapFromBody(JsonNode body) {
        int tahun = (int) JsonValues.requireLong(body, "tahunPerencanaan", "tahunPerencanaan wajib diisi.");
        String level = requireLevel(JsonValues.requireText(body, "level wajib diisi.", "level"));
        List<Map<String, Object>> keys = new java.util.ArrayList<>();
        JsonNode keysNode = body.get("keys");
        if (keysNode != null && keysNode.isArray()) {
            for (JsonNode item : keysNode) {
                keys.add(
                        Map.of(
                                "indikatorId",
                                JsonValues.requireLong(item, "indikatorId", "indikatorId wajib."),
                                "unitKerjaId",
                                JsonValues.requireLong(item, "unitKerjaId", "unitKerjaId wajib.")));
            }
        }
        return resolveMap(tahun, level, keys);
    }

    public Map<String, Object> resolveMap(int tahunPerencanaan, String level, List<Map<String, Object>> keys) {
        String lvl = requireLevel(level);
        Map<String, Object> overrides = new HashMap<>();
        for (Map<String, Object> row : repository.list(tahunPerencanaan, lvl, null)) {
            long ind = toLong(row.get("indikatorId"));
            long uk = toLong(row.get("unitKerjaId"));
            if (ind <= 0 || uk <= 0) {
                continue;
            }
            overrides.put(ind + ":" + uk, row.get("nilai"));
        }
        Map<String, Object> out = new HashMap<>();
        if (keys != null) {
            for (Map<String, Object> key : keys) {
                long ind = toLong(key.get("indikatorId"));
                long uk = toLong(key.get("unitKerjaId"));
                if (ind <= 0 || uk <= 0) {
                    continue;
                }
                String k = ind + ":" + uk;
                if (overrides.containsKey(k)) {
                    out.put(
                            k,
                            Map.of(
                                    "nilai",
                                    overrides.get(k),
                                    "sumber",
                                    "manual_injection",
                                    "fromPemantauan",
                                    false));
                    continue;
                }
                out.put(k, stripMeta(resolve(tahunPerencanaan, lvl, ind, uk)));
            }
        }
        return Map.of(
                "tahunPerencanaan",
                tahunPerencanaan,
                "level",
                lvl,
                "resolved",
                out,
                "manualOverrides",
                overrides);
    }

    private Map<String, Object> stripMeta(Map<String, Object> row) {
        return Map.of(
                "nilai", row.get("nilai"),
                "sumber", row.get("sumber"),
                "fromPemantauan", row.get("fromPemantauan"));
    }

    @Transactional
    public Map<String, Object> upsert(JsonNode body, Long actorUserId, boolean confirmLockBypass) {
        int tahun = (int) JsonValues.requireLong(body, "tahunPerencanaan", "tahunPerencanaan wajib diisi.");
        String level = requireLevel(JsonValues.requireText(body, "level wajib diisi.", "level"));
        long indikatorId = JsonValues.requireLong(body, "indikatorId", "indikatorId wajib diisi.");
        long unitKerjaId = JsonValues.requireLong(body, "unitKerjaId", "unitKerjaId wajib diisi.");
        BigDecimal nilai = JsonValues.decimal(body, "nilai", "nilai");
        if (nilai == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "nilai wajib diisi.");
        }
        String catatan = JsonValues.firstText(body, "catatan");
        if (repository.isLocked(tahun, level) && !confirmLockBypass) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Baseline untuk tahun/level ini dikunci. Kirim confirmLockBypass=true dengan catatan perubahan.");
        }
        var existing = repository.findOverride(tahun, level, indikatorId, unitKerjaId);
        BigDecimal nilaiLama = existing.map(m -> (BigDecimal) m.get("nilai")).orElse(null);
        Map<String, Object> saved = repository.upsert(tahun, level, indikatorId, unitKerjaId, nilai, catatan, actorUserId);
        Long overrideId = saved.get("id") != null ? ((Number) saved.get("id")).longValue() : null;
        repository.appendHistory(
                overrideId,
                tahun,
                level,
                indikatorId,
                unitKerjaId,
                existing.isPresent() ? "updated" : "created",
                nilaiLama,
                nilai,
                catatan,
                actorUserId);
        return Map.of("success", true, "data", saved);
    }

    @Transactional
    public Map<String, Object> delete(JsonNode body, Long actorUserId, boolean confirmLockBypass) {
        int tahun = (int) JsonValues.requireLong(body, "tahunPerencanaan", "tahunPerencanaan wajib diisi.");
        String level = requireLevel(JsonValues.requireText(body, "level wajib diisi.", "level"));
        long indikatorId = JsonValues.requireLong(body, "indikatorId", "indikatorId wajib diisi.");
        long unitKerjaId = JsonValues.requireLong(body, "unitKerjaId", "unitKerjaId wajib diisi.");
        if (repository.isLocked(tahun, level) && !confirmLockBypass) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Baseline dikunci. Hapus override manual memerlukan confirmLockBypass=true.");
        }
        var existing = repository.findOverride(tahun, level, indikatorId, unitKerjaId);
        if (existing.isEmpty()) {
            return Map.of("success", true, "deleted", false);
        }
        BigDecimal nilaiLama = (BigDecimal) existing.get().get("nilai");
        Long overrideId = existing.get().get("id") != null ? ((Number) existing.get().get("id")).longValue() : null;
        String catatan = JsonValues.firstText(body, "catatan");
        repository.delete(tahun, level, indikatorId, unitKerjaId);
        repository.appendHistory(
                overrideId,
                tahun,
                level,
                indikatorId,
                unitKerjaId,
                "deleted",
                nilaiLama,
                null,
                catatan,
                actorUserId);
        return Map.of("success", true, "deleted", true);
    }

    public Map<String, Object> getLock(int tahunPerencanaan, String level) {
        return repository.getLock(tahunPerencanaan, requireLevel(level));
    }

    public Map<String, Object> setLock(JsonNode body, Long actorUserId) {
        int tahun = (int) JsonValues.requireLong(body, "tahunPerencanaan", "tahunPerencanaan wajib diisi.");
        String level = requireLevel(JsonValues.requireText(body, "level wajib diisi.", "level"));
        boolean locked = body.has("locked") && body.get("locked").asBoolean();
        repository.setLock(tahun, level, locked, actorUserId);
        return Map.of("success", true, "lock", repository.getLock(tahun, level));
    }

    public List<Map<String, Object>> listHistory(Integer tahunPerencanaan, String level, Long unitKerjaId) {
        if (tahunPerencanaan == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "tahunPerencanaan wajib.");
        }
        return repository.listHistory(tahunPerencanaan, normalizeLevel(level), unitKerjaId);
    }

    private static String requireLevel(String level) {
        String lvl = normalizeLevel(level);
        if (lvl == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "level harus strategis, program, atau kegiatan.");
        }
        return lvl;
    }

    private static String normalizeLevel(String level) {
        if (level == null || level.isBlank()) {
            return null;
        }
        String lvl = level.trim().toLowerCase();
        if (Objects.equals(lvl, "strategis") || Objects.equals(lvl, "program") || Objects.equals(lvl, "kegiatan")) {
            return lvl;
        }
        return null;
    }

    private static long toLong(Object v) {
        if (v == null) {
            return 0;
        }
        if (v instanceof Number n) {
            return n.longValue();
        }
        try {
            return Long.parseLong(String.valueOf(v));
        } catch (NumberFormatException e) {
            return 0;
        }
    }
}