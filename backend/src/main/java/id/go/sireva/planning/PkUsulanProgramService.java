package id.go.sireva.planning;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

import com.fasterxml.jackson.databind.JsonNode;
import id.go.sireva.common.JsonValues;
import id.go.sireva.indikatorprogram.IndikatorProgram;
import id.go.sireva.indikatorprogram.IndikatorProgramService;
import id.go.sireva.notification.NotificationService;
import id.go.sireva.periode.ActiveRenstraPolicy;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class PkUsulanProgramService {
    private final PkUsulanProgramRepository repository;
    private final PkUsulanProgramHistoryRepository historyRepository;
    private final IndikatorProgramService indikatorProgramService;
    private final ActiveRenstraPolicy activeRenstraPolicy;
    private final NotificationService notificationService;

    public PkUsulanProgramService(
            PkUsulanProgramRepository repository,
            PkUsulanProgramHistoryRepository historyRepository,
            IndikatorProgramService indikatorProgramService,
            ActiveRenstraPolicy activeRenstraPolicy,
            NotificationService notificationService) {
        this.repository = repository;
        this.historyRepository = historyRepository;
        this.indikatorProgramService = indikatorProgramService;
        this.activeRenstraPolicy = activeRenstraPolicy;
        this.notificationService = notificationService;
    }

    private void assertWritableTahun(JsonNode body) {
        int tahun = (int) JsonValues.requireLong(body, "tahun", "tahun wajib.");
        activeRenstraPolicy.assertYearWritable(tahun);
    }

    public List<Map<String, Object>> listHistory(long indikatorProgramId, long unitKerjaId, int tahun) {
        return listHistory(indikatorProgramId, unitKerjaId, tahun, null);
    }

    public List<Map<String, Object>> listHistory(
            long indikatorProgramId, long unitKerjaId, int tahun, Long pkUsulanId) {
        List<Map<String, Object>> merged = new ArrayList<>();
        Set<String> seen = new HashSet<>();
        if (indikatorProgramId > 0) {
            for (Map<String, Object> r : historyRepository.list(indikatorProgramId, unitKerjaId, tahun)) {
                mergeHistoryRow(merged, seen, r);
            }
        }
        if (pkUsulanId != null && pkUsulanId > 0) {
            for (Map<String, Object> r : historyRepository.listByUsulanId(pkUsulanId)) {
                mergeHistoryRow(merged, seen, r);
            }
        }
        if (!merged.isEmpty()) {
            merged.sort(
                    Comparator.comparing((Map<String, Object> m) -> String.valueOf(m.get("createdAt")))
                            .thenComparing(m -> String.valueOf(m.get("id"))));
            return merged;
        }
        Optional<Map<String, Object>> current = resolveRow(indikatorProgramId, pkUsulanId, unitKerjaId, tahun);
        if (current.isEmpty()) {
            return List.of();
        }
        Map<String, Object> row = current.get();
        String status = String.valueOf(row.getOrDefault("status", "draft"));
        String eventType = historyEventForStatus(status);
        String actor = ("approved".equals(status) || "rejected".equals(status)) ? "verifikator" : "unit";
        appendHistoryFromRow(row, eventType, actor, null);
        long indForHistory = historyIndikatorId(row);
        if (indForHistory > 0) {
            return historyRepository.list(indForHistory, unitKerjaId, tahun);
        }
        Long usulanId = row.get("id") != null ? ((Number) row.get("id")).longValue() : pkUsulanId;
        return usulanId != null ? historyRepository.listByUsulanId(usulanId) : List.of();
    }

    public List<Map<String, Object>> list(Integer tahun, Long unitKerjaId, String status) {
        return repository.find(tahun, unitKerjaId, status);
    }

    public Map<String, Object> adminSaveUsulan(JsonNode body) {
        assertWritableTahun(body);
        long indikatorId = readIndikatorProgramId(body);
        long unitKerjaId = JsonValues.requireLong(body, "unitKerjaId", "unitKerjaId wajib.");
        int tahun = (int) JsonValues.requireLong(body, "tahun", "tahun wajib.");
        Long spId = JsonValues.longValue(body, "spId");
        long resolvedSpId = repository.resolveSpIdForIndikator(indikatorId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "SP indikator tidak ditemukan."));
        if (spId == null || !repository.indikatorBelongsToSp(indikatorId, spId)) {
            spId = resolvedSpId;
        }

        BigDecimal baseline = JsonValues.decimal(body, "baselineNilai", "baseline");
        BigDecimal targetUsulan = JsonValues.decimal(body, "targetUsulan", "targetUsulan");
        BigDecimal targetDisetujui = JsonValues.decimal(body, "targetDisetujui", "targetDisetujui");
        String baselineLink = JsonValues.firstText(body, "baselineReferensiUrl", "baselineLinkReferensi");
        if (baselineLink == null) {
            baselineLink = "";
        }
        String link = JsonValues.firstText(body, "linkReferensi");
        if (link == null) {
            link = "";
        }
        String status = JsonValues.firstText(body, "status");
        if (status == null || status.isBlank()) {
            status = "draft";
        }
        status = status.trim().toLowerCase();
        if (!List.of("draft", "proposed", "approved", "rejected").contains(status)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "status tidak valid.");
        }

        if (("proposed".equals(status) || "approved".equals(status)) && targetUsulan == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "targetUsulan wajib untuk status diusulkan/disetujui.");
        }

        repository.upsert(indikatorId, spId, unitKerjaId, tahun, baseline, targetUsulan, targetDisetujui, baselineLink, link, status);

        Map<String, Object> row = repository.findOne(indikatorId, unitKerjaId, tahun)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Gagal membaca usulan."));
        appendHistoryFromRow(row, historyEventForStatus(status), "super_admin", null);
        return enrichResponse(row, indikatorId, unitKerjaId, tahun);
    }

    public void deleteUsulan(JsonNode body) {
        assertWritableTahun(body);
        long unitKerjaId = JsonValues.requireLong(body, "unitKerjaId", "unitKerjaId wajib.");
        int tahun = (int) JsonValues.requireLong(body, "tahun", "tahun wajib.");
        Long pkUsulanId = JsonValues.longValue(body, "pkUsulanId");
        if (pkUsulanId != null) {
            if (!repository.deleteById(pkUsulanId, unitKerjaId, tahun)) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Usulan tidak ditemukan.");
            }
            return;
        }
        long indikatorId = readIndikatorProgramId(body);
        if (!repository.deleteOne(indikatorId, unitKerjaId, tahun)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Usulan tidak ditemukan.");
        }
    }

    private static long readIndikatorProgramId(JsonNode body) {
        if (body.hasNonNull("indikatorProgramId")) {
            return JsonValues.requireLong(body, "indikatorProgramId", "indikatorProgramId wajib.");
        }
        return JsonValues.requireLong(body, "indikatorKinerjaId", "indikatorProgramId wajib.");
    }

    private static String historyEventForStatus(String status) {
        return switch (status) {
            case "proposed" -> "submitted";
            case "approved" -> "approved";
            case "rejected" -> "rejected";
            default -> "draft_saved";
        };
    }

    @Transactional
    public Map<String, Object> saveUsulan(JsonNode body, boolean submit) {
        assertWritableTahun(body);
        long unitKerjaId = JsonValues.requireLong(body, "unitKerjaId", "unitKerjaId wajib.");
        int tahun = (int) JsonValues.requireLong(body, "tahun", "tahun wajib.");
        Long indikatorId = JsonValues.longValue(body, "indikatorProgramId");
        Long pkUsulanId = JsonValues.longValue(body, "pkUsulanId");
        String namaUsulan = JsonValues.firstText(body, "namaIkuUsulan");
        String satuanUsulan = JsonValues.firstText(body, "satuanUsulan");
        Long spId = JsonValues.longValue(body, "spId");
        if (spId == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "spId wajib.");
        }

        BigDecimal baseline = JsonValues.decimal(body, "baselineNilai", "baseline");
        BigDecimal targetUsulan = JsonValues.decimal(body, "targetUsulan", "targetUsulan");
        String baselineLink = JsonValues.firstText(body, "baselineReferensiUrl", "baselineLinkReferensi");
        if (baselineLink == null) {
            baselineLink = "";
        }
        String link = JsonValues.firstText(body, "linkReferensi");
        if (link == null) {
            link = "";
        }

        String status = submit ? "proposed" : "draft";
        if (submit) {
            if (baseline == null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "baselineNilai wajib sebelum ajukan.");
            }
            if (targetUsulan == null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "targetUsulan wajib sebelum ajukan.");
            }
            if (link.isBlank()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "linkReferensi wajib sebelum ajukan.");
            }
        }

        Map<String, Object> row;
        if (indikatorId == null || indikatorId <= 0) {
            var existing = pkUsulanId != null
                    ? repository.findById(pkUsulanId)
                    : Optional.<Map<String, Object>>empty();
            if (existing.isPresent()) {
                lockEditableUsulan(existing.get());
                if (namaUsulan == null || namaUsulan.isBlank()) {
                    namaUsulan = String.valueOf(existing.get().getOrDefault("namaIkuUsulan", "")).trim();
                }
                if (satuanUsulan == null || satuanUsulan.isBlank()) {
                    Object sat = existing.get().get("satuanUsulan");
                    if (sat != null) {
                        satuanUsulan = String.valueOf(sat);
                    }
                }
            }
            if (namaUsulan == null || namaUsulan.isBlank()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "namaIkuUsulan wajib untuk indikator usulan unit baru.");
            }
            row = repository.upsertPendingIndikator(
                    spId,
                    unitKerjaId,
                    tahun,
                    namaUsulan,
                    satuanUsulan,
                    baseline,
                    targetUsulan,
                    baselineLink,
                    link,
                    status);
        } else {
            if (!repository.indikatorBelongsToSp(indikatorId, spId)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Indikator tidak terikat ke sasaran program (spId).");
            }
            var existing = repository.findOne(indikatorId, unitKerjaId, tahun);
            if (existing.isPresent()) {
                lockEditableUsulan(existing.get());
            }
            repository.upsert(indikatorId, spId, unitKerjaId, tahun, baseline, targetUsulan, null, baselineLink, link, status);
            row = repository.findOne(indikatorId, unitKerjaId, tahun)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Gagal membaca usulan."));
        }

        appendHistoryFromRow(row, submit ? "submitted" : "draft_saved", "unit", null);
        if (submit) {
            String label = usulanIndikatorLabel(row);
            notificationService.notifyVerificationAudience(
                    "pk_submitted",
                    "Usulan PK program diajukan",
                    "Ada usulan PK \"" + label + "\" tahun " + tahun + " menunggu verifikasi.",
                    "/verifikator/verifikasi-usulan/program");
        }
        long indOut = historyIndikatorId(row);
        Long pkId = row.get("id") != null ? ((Number) row.get("id")).longValue() : pkUsulanId;
        return enrichResponse(row, indOut, unitKerjaId, tahun, pkId);
    }

    @Transactional
    public Map<String, Object> approve(JsonNode body) {
        assertWritableTahun(body);
        long unitKerjaId = JsonValues.requireLong(body, "unitKerjaId", "unitKerjaId wajib.");
        int tahun = (int) JsonValues.requireLong(body, "tahun", "tahun wajib.");
        Long indikatorId = JsonValues.longValue(body, "indikatorProgramId");
        Long pkUsulanId = JsonValues.longValue(body, "pkUsulanId");

        var current = resolveRow(indikatorId == null ? 0 : indikatorId, pkUsulanId, unitKerjaId, tahun)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Usulan tidak ditemukan."));
        if (!"proposed".equals(String.valueOf(current.get("status")))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Tidak ada usulan menunggu verifikasi.");
        }

        long pkId = ((Number) current.get("id")).longValue();
        Long linkedIndikatorId = current.get("indikatorProgramId") != null
                ? ((Number) current.get("indikatorProgramId")).longValue()
                : null;

        if (linkedIndikatorId == null || linkedIndikatorId <= 0) {
            String nama = String.valueOf(current.getOrDefault("namaIkuUsulan", "")).trim();
            if (nama.isBlank()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Nama indikator usulan tidak valid.");
            }
            int spId = ((Number) current.get("spId")).intValue();
            String satuan = current.get("satuanUsulan") != null
                    ? String.valueOf(current.get("satuanUsulan"))
                    : null;
            IndikatorProgram created = indikatorProgramService.createUsulanUnitApproved(spId, nama, satuan);
            linkedIndikatorId = created.id();
            repository.linkIndikatorProgram(pkId, linkedIndikatorId);
            current = repository.findOne(linkedIndikatorId, unitKerjaId, tahun)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Gagal menautkan indikator."));
        }

        BigDecimal approved = JsonValues.decimal(body, "targetDisetujui", "targetDisetujui");
        if (approved == null && current.get("targetUsulan") != null) {
            approved = new BigDecimal(String.valueOf(current.get("targetUsulan")));
        }

        Map<String, Object> row = repository.patchStatusByKeys(linkedIndikatorId, null, unitKerjaId, tahun, "approved", approved, null)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Gagal menyetujui usulan."));
        row = repository.findOne(linkedIndikatorId, unitKerjaId, tahun).orElse(row);

        appendHistoryFromRow(row, "approved", "verifikator", null);
        return enrichResponse(row, linkedIndikatorId, unitKerjaId, tahun);
    }

    public Map<String, Object> reject(JsonNode body) {
        assertWritableTahun(body);
        long unitKerjaId = JsonValues.requireLong(body, "unitKerjaId", "unitKerjaId wajib.");
        int tahun = (int) JsonValues.requireLong(body, "tahun", "tahun wajib.");
        String catatan = JsonValues.firstText(body, "catatan", "catatanVerifikator");
        if (catatan == null || catatan.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "catatan wajib saat menolak.");
        }

        Long indikatorId = JsonValues.longValue(body, "indikatorProgramId");
        Long pkUsulanId = JsonValues.longValue(body, "pkUsulanId");

        var current = resolveRow(indikatorId == null ? 0 : indikatorId, pkUsulanId, unitKerjaId, tahun)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Usulan tidak ditemukan."));
        if (!"proposed".equals(String.valueOf(current.get("status")))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Tidak ada usulan menunggu verifikasi.");
        }

        Long pkId = ((Number) current.get("id")).longValue();
        Long linked = current.get("indikatorProgramId") != null
                ? ((Number) current.get("indikatorProgramId")).longValue()
                : null;

        Map<String, Object> row = repository.patchStatusByKeys(linked, pkId, unitKerjaId, tahun, "rejected", null, catatan)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Gagal menolak usulan."));
        row = linked != null && linked > 0
                ? repository.findOne(linked, unitKerjaId, tahun).orElse(row)
                : repository.findById(pkId).orElse(row);

        appendHistoryFromRow(row, "rejected", "verifikator", catatan);
        long indOut = historyIndikatorId(row);
        return enrichResponse(row, indOut, unitKerjaId, tahun, pkId);
    }

    private static void lockEditableUsulan(Map<String, Object> existing) {
        String cur = String.valueOf(existing.get("status"));
        if ("proposed".equals(cur) || "approved".equals(cur)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Usulan terkunci (status " + cur + "). Hubungi verifikator.");
        }
    }

    private Optional<Map<String, Object>> resolveRow(
            long indikatorProgramId, Long pkUsulanId, long unitKerjaId, int tahun) {
        if (pkUsulanId != null && pkUsulanId > 0) {
            return repository.findById(pkUsulanId).filter(r -> matchesUnitTahun(r, unitKerjaId, tahun));
        }
        if (indikatorProgramId > 0) {
            return repository.findOne(indikatorProgramId, unitKerjaId, tahun);
        }
        return Optional.empty();
    }

    private static boolean matchesUnitTahun(Map<String, Object> row, long unitKerjaId, int tahun) {
        long uk = ((Number) row.get("unitKerjaId")).longValue();
        int th = ((Number) row.get("tahun")).intValue();
        return uk == unitKerjaId && th == tahun;
    }

    private static void mergeHistoryRow(
            List<Map<String, Object>> merged, Set<String> seen, Map<String, Object> row) {
        String sig = String.valueOf(row.get("id"))
                + "|"
                + row.get("eventType")
                + "|"
                + row.get("createdAt");
        if (seen.add(sig)) {
            merged.add(row);
        }
    }

    private static long historyIndikatorId(Map<String, Object> row) {
        if (row.get("indikatorProgramId") != null) {
            long id = ((Number) row.get("indikatorProgramId")).longValue();
            if (id > 0) {
                return id;
            }
        }
        return 0L;
    }

    private Map<String, Object> enrichResponse(
            Map<String, Object> row, long indikatorId, long unitKerjaId, int tahun) {
        return enrichResponse(row, indikatorId, unitKerjaId, tahun, null);
    }

    private Map<String, Object> enrichResponse(
            Map<String, Object> row,
            long indikatorId,
            long unitKerjaId,
            int tahun,
            Long pkUsulanId) {
        long pkId = row.get("id") != null ? ((Number) row.get("id")).longValue() : pkUsulanId != null ? pkUsulanId : 0;
        if (indikatorId > 0) {
            row.put("indikatorId", indikatorId);
            row.put("indikatorProgramId", indikatorId);
            row.put("recordId", indikatorId);
        } else if (pkId > 0) {
            row.put("recordId", "pk-" + pkId);
            row.put("pkUsulanId", pkId);
        }
        row.put("pkUsulanId", pkId);
        row.put("unitKerjaId", unitKerjaId);
        if ((row.get("kodeIku") == null || String.valueOf(row.get("kodeIku")).isBlank()) && indikatorId <= 0
                && pkId > 0) {
            row.put("kodeIku", null);
            row.put("kodeIkuPreview", true);
        }
        row.put("riwayat", listHistory(indikatorId, unitKerjaId, tahun, pkId > 0 ? pkId : null));
        return row;
    }

    private void appendHistoryFromRow(
            Map<String, Object> row,
            String eventType,
            String actorRole,
            String catatanOverride) {
        if (row == null || row.isEmpty()) {
            return;
        }
        long indikatorId = historyIndikatorId(row);
        long unitKerjaId = ((Number) row.get("unitKerjaId")).longValue();
        int tahun = ((Number) row.get("tahun")).intValue();
        Long usulanId = row.get("id") != null ? ((Number) row.get("id")).longValue() : null;
        BigDecimal baseline = decimalFromRow(row.get("baselineNilai"));
        BigDecimal targetUsulan = decimalFromRow(row.get("targetUsulan"));
        BigDecimal targetDisetujui = decimalFromRow(row.get("targetDisetujui"));
        String link = String.valueOf(row.getOrDefault("linkReferensi", ""));
        String catatan = catatanOverride;
        if (catatan == null && row.get("catatanVerifikator") != null) {
            catatan = String.valueOf(row.get("catatanVerifikator"));
        }
        historyRepository.insert(
                usulanId,
                indikatorId,
                unitKerjaId,
                tahun,
                eventType,
                actorRole,
                baseline,
                targetUsulan,
                targetDisetujui,
                link,
                catatan);
    }

    private static BigDecimal decimalFromRow(Object raw) {
        if (raw == null) {
            return null;
        }
        if (raw instanceof BigDecimal bd) {
            return bd;
        }
        String s = String.valueOf(raw).trim();
        if (s.isEmpty()) {
            return null;
        }
        return new BigDecimal(s);
    }

    private static String usulanIndikatorLabel(Map<String, Object> row) {
        String nama = String.valueOf(row.getOrDefault("namaIkuUsulan", "")).trim();
        if (!nama.isBlank() && !"null".equalsIgnoreCase(nama)) {
            return nama;
        }
        nama = String.valueOf(row.getOrDefault("indikatorProgram", "")).trim();
        if (!nama.isBlank() && !"null".equalsIgnoreCase(nama)) {
            return nama;
        }
        return "Indikator program";
    }
}