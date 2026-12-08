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
import id.go.sireva.indikatorKinerja.IndikatorKinerja;
import id.go.sireva.indikatorKinerja.IndikatorKinerjaService;
import id.go.sireva.notification.NotificationService;
import id.go.sireva.periode.ActiveRenstraPolicy;
import id.go.sireva.perjanjiankinerja.PerjanjianKinerjaRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class PkUsulanKegiatanService {
    private final PkUsulanKegiatanRepository repository;
    private final PkUsulanKegiatanHistoryRepository historyRepository;
    private final PerjanjianKinerjaRepository perjanjianKinerjaRepository;
    private final IndikatorKinerjaService indikatorKinerjaService;
    private final NotificationService notificationService;
    private final PlanningBaselinePkService baselinePkService;
    private final PlanningBaselineLogRepository baselineLogRepository;
    private final ActiveRenstraPolicy activeRenstraPolicy;

    public PkUsulanKegiatanService(
            PkUsulanKegiatanRepository repository,
            PkUsulanKegiatanHistoryRepository historyRepository,
            PerjanjianKinerjaRepository perjanjianKinerjaRepository,
            IndikatorKinerjaService indikatorKinerjaService,
            NotificationService notificationService,
            PlanningBaselinePkService baselinePkService,
            PlanningBaselineLogRepository baselineLogRepository,
            ActiveRenstraPolicy activeRenstraPolicy) {
        this.repository = repository;
        this.historyRepository = historyRepository;
        this.perjanjianKinerjaRepository = perjanjianKinerjaRepository;
        this.indikatorKinerjaService = indikatorKinerjaService;
        this.notificationService = notificationService;
        this.baselinePkService = baselinePkService;
        this.baselineLogRepository = baselineLogRepository;
        this.activeRenstraPolicy = activeRenstraPolicy;
    }

    private void assertWritableTahun(JsonNode body) {
        int tahun = (int) JsonValues.requireLong(body, "tahun", "tahun wajib.");
        activeRenstraPolicy.assertYearWritable(tahun);
    }

    public List<Map<String, Object>> listHistory(long indikatorKinerjaId, long unitKerjaId, int tahun) {
        return listHistory(indikatorKinerjaId, unitKerjaId, tahun, null);
    }

    public List<Map<String, Object>> listHistory(
            long indikatorKinerjaId, long unitKerjaId, int tahun, Long pkUsulanId) {
        List<Map<String, Object>> merged = new ArrayList<>();
        Set<String> seen = new HashSet<>();
        if (indikatorKinerjaId > 0) {
            for (Map<String, Object> r : historyRepository.list(indikatorKinerjaId, unitKerjaId, tahun)) {
                mergeHistoryRow(merged, seen, r);
            }
        }
        if (pkUsulanId != null && pkUsulanId > 0) {
            for (Map<String, Object> r : historyRepository.listByUsulanId(pkUsulanId)) {
                mergeHistoryRow(merged, seen, r);
            }
        }
        long pkForLogs = pkUsulanId != null && pkUsulanId > 0
                ? pkUsulanId
                : merged.stream()
                        .map(m -> m.get("usulanId"))
                        .filter(v -> v != null)
                        .map(v -> ((Number) v).longValue())
                        .findFirst()
                        .orElse(0L);
        if (pkForLogs <= 0 && indikatorKinerjaId > 0) {
            resolveRow(indikatorKinerjaId, null, unitKerjaId, tahun)
                    .map(r -> ((Number) r.get("id")).longValue())
                    .ifPresent(id -> mergeBaselineAuditLogs(merged, seen, id));
        } else if (pkForLogs > 0) {
            mergeBaselineAuditLogs(merged, seen, pkForLogs);
        }
        if (!merged.isEmpty()) {
            merged.sort(
                    Comparator.comparing((Map<String, Object> m) -> String.valueOf(m.get("createdAt")))
                            .thenComparing(m -> String.valueOf(m.get("id"))));
            return merged;
        }
        Optional<Map<String, Object>> current = resolveRow(indikatorKinerjaId, pkUsulanId, unitKerjaId, tahun);
        if (current.isEmpty()) {
            return List.of();
        }
        Map<String, Object> row = current.get();
        String status = String.valueOf(row.getOrDefault("status", "draft"));
        String eventType = switch (status) {
            case "proposed", "reverify" -> "submitted";
            case "approved" -> "approved";
            case "rejected" -> "rejected";
            default -> "draft_saved";
        };
        String actor = ("approved".equals(status) || "rejected".equals(status)) ? "verifikator" : "unit";
        appendHistoryFromRow(row, eventType, actor, null);
        long indForHistory = historyIndikatorId(row);
        if (indForHistory > 0) {
            return historyRepository.list(indForHistory, unitKerjaId, tahun);
        }
        Long usulanId = row.get("id") != null ? ((Number) row.get("id")).longValue() : pkUsulanId;
        return usulanId != null ? historyRepository.listByUsulanId(usulanId) : List.of();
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

    private void mergeBaselineAuditLogs(List<Map<String, Object>> merged, Set<String> seen, long pkUsulanId) {
        for (Map<String, Object> log : baselineLogRepository.listForUsulan("kegiatan", pkUsulanId)) {
            String alasan = log.get("alasan") != null ? String.valueOf(log.get("alasan")).trim() : "";
            if (alasan.isEmpty()) {
                continue;
            }
            String created = String.valueOf(log.get("createdAt"));
            boolean dupe = merged.stream().anyMatch(
                    m -> "baseline_admin_edit".equals(String.valueOf(m.get("eventType")))
                            && created.equals(String.valueOf(m.get("createdAt"))));
            if (dupe) {
                continue;
            }
            String sig = "log-baseline|" + log.get("id");
            if (!seen.add(sig)) {
                continue;
            }
            Map<String, Object> event = new java.util.HashMap<>();
            event.put("id", "log-" + log.get("id"));
            event.put("usulanId", pkUsulanId);
            event.put("eventType", "baseline_admin_edit");
            event.put("actorRole", "super_admin");
            event.put("baselineNilai", log.get("nilaiBaru"));
            event.put("baselineLinkReferensi", log.get("urlBaru"));
            event.put("catatan", formatBaselineLogCatatan(log));
            event.put("createdAt", log.get("createdAt"));
            event.put("targetUsulan", null);
            event.put("targetDisetujui", null);
            event.put("linkReferensi", "");
            merged.add(event);
        }
    }

    private void appendBaselineAdminHistoryRow(
            Map<String, Object> row,
            Map<String, Object> existing,
            PlanningBaselineBodyParser.ParseResult parse,
            String alasan) {
        if (row == null || row.isEmpty()) {
            return;
        }
        long indikatorId = historyIndikatorId(row);
        long unitKerjaId = ((Number) row.get("unitKerjaId")).longValue();
        int tahun = ((Number) row.get("tahun")).intValue();
        Long usulanId = row.get("id") != null ? ((Number) row.get("id")).longValue() : null;
        var parsed = parse.parsed();
        BigDecimal targetUsulan = decimalFromRow(row.get("targetUsulan"));
        String pkLink = String.valueOf(row.getOrDefault("linkReferensi", ""));
        String blLink = parsed.referensiUrl() != null ? parsed.referensiUrl().trim() : "";
        if (blLink.isEmpty() && row.get("baselineReferensiUrl") != null) {
            blLink = String.valueOf(row.get("baselineReferensiUrl")).trim();
        }
        historyRepository.insert(
                usulanId,
                indikatorId,
                unitKerjaId,
                tahun,
                "baseline_admin_edit",
                "super_admin",
                parsed.nilai(),
                targetUsulan,
                null,
                pkLink,
                blLink,
                formatBaselineAdminCatatan(existing, parse, alasan));
    }

    private static String formatBaselineAdminCatatan(
            Map<String, Object> existing,
            PlanningBaselineBodyParser.ParseResult parse,
            String alasan) {
        String lama = formatBaselineSnapshot(existing);
        String baru = formatBaselineSnapshotFromParsed(parse.parsed());
        String al = alasan == null ? "" : alasan.trim();
        StringBuilder sb = new StringBuilder();
        if (!lama.equals(baru)) {
            sb.append("Perubahan: ").append(lama).append(" → ").append(baru);
        } else {
            sb.append("Baseline diperbarui oleh Super Admin");
        }
        if (!al.isEmpty()) {
            if (sb.length() > 0) {
                sb.append(". ");
            }
            sb.append("Alasan: ").append(al);
        }
        return sb.toString();
    }

    private static String formatBaselineLogCatatan(Map<String, Object> log) {
        String lama = formatDecimalForDisplay(log.get("nilaiLama"));
        String baru = formatDecimalForDisplay(log.get("nilaiBaru"));
        String al = log.get("alasan") != null ? String.valueOf(log.get("alasan")).trim() : "";
        StringBuilder sb = new StringBuilder("Perubahan: ").append(lama).append(" → ").append(baru);
        if (!al.isEmpty()) {
            sb.append(". Alasan: ").append(al);
        }
        return sb.toString();
    }

    private static String formatBaselineSnapshot(Map<String, Object> existing) {
        if (existing == null) {
            return "—";
        }
        return formatDecimalForDisplay(existing.get("baselineNilai"));
    }

    private static String formatBaselineSnapshotFromParsed(PlanningBaselineRules.ParsedBaseline parsed) {
        if (parsed.nilai() == null) {
            return "—";
        }
        return formatDecimalForDisplay(parsed.nilai());
    }

    private static String formatDecimalForDisplay(Object raw) {
        if (raw == null) {
            return "—";
        }
        if (raw instanceof BigDecimal bd) {
            return bd.stripTrailingZeros().toPlainString();
        }
        String s = String.valueOf(raw).trim();
        return s.isEmpty() ? "—" : s;
    }

    public List<Map<String, Object>> list(Integer tahun, Long unitKerjaId, String status) {
        return repository.find(tahun, unitKerjaId, status);
    }

    @Transactional
    public Map<String, Object> adminSaveUsulan(JsonNode body) {
        assertWritableTahun(body);
        long indikatorId = JsonValues.requireLong(body, "indikatorKinerjaId", "indikatorKinerjaId wajib.");
        long unitKerjaId = JsonValues.requireLong(body, "unitKerjaId", "unitKerjaId wajib.");
        int tahun = (int) JsonValues.requireLong(body, "tahun", "tahun wajib.");
        Long skId = JsonValues.longValue(body, "skId");
        long resolvedSkId = repository.resolveSkIdForIndikator(indikatorId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "SK indikator tidak ditemukan."));
        if (skId == null || !repository.indikatorBelongsToSk(indikatorId, skId)) {
            skId = resolvedSkId;
        }

        var existing = repository.findOne(indikatorId, unitKerjaId, tahun);
        Long actorUserId = JsonValues.longValue(body, "actorUserId");
        String alasan = JsonValues.firstText(body, "baselineAlasan", "alasanBaseline");
        var baselineParse = PlanningBaselineBodyParser.resolve(body, true, existing.orElse(null), actorUserId);
        PlanningBaselineMeta baselineMeta = PlanningBaselineBodyParser.toMeta(baselineParse.parsed(), actorUserId);
        PlanningBaselinePolicy.assertAdminMaySetStatusApproved(
                baselineParse.changed(), JsonValues.firstText(body, "status"), true);

        BigDecimal targetUsulan = JsonValues.decimal(body, "targetUsulan", "targetUsulan");
        BigDecimal targetDisetujui = JsonValues.decimal(body, "targetDisetujui", "targetDisetujui");
        String link = JsonValues.firstText(body, "linkReferensi");
        if (link == null) {
            link = "";
        }
        String status = JsonValues.firstText(body, "status");
        if (status == null || status.isBlank()) {
            status = "draft";
        }
        status = status.trim().toLowerCase();
        if (!List.of("draft", "proposed", "approved", "rejected", "reverify").contains(status)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "status tidak valid.");
        }
        String priorStatus = existing.map(r -> String.valueOf(r.get("status"))).orElse("draft");
        String reverify = baselinePkService.statusAfterAdminBaselineEdit(priorStatus, baselineParse.changed(), true);
        if (reverify != null) {
            status = reverify;
        }

        Map<String, Object> row = repository.upsert(
                indikatorId,
                skId,
                unitKerjaId,
                tahun,
                baselineMeta,
                targetUsulan,
                targetDisetujui,
                link,
                status);

        long pkId = ((Number) row.get("id")).longValue();
        PlanningBaselinePkService.enrichRow(row);
        String alasanTrim = alasan == null ? "" : alasan.trim();
        boolean nilaiAdmin = baselineParse.parsed().nilai() != null;
        boolean catatAudit =
                baselineParse.changed() || (nilaiAdmin && alasanTrim.length() >= 10);
        if (catatAudit) {
            if (baselineParse.changed()) {
                baselinePkService.logChange(
                        "kegiatan", pkId, existing.orElse(null), baselineParse, true, actorUserId, alasan);
            }
            appendBaselineAdminHistoryRow(row, existing.orElse(null), baselineParse, alasanTrim);
            String label = pkIndikatorLabel(row);
            String alasanRingkas = alasanTrim;
            if (alasanRingkas.length() > 120) {
                alasanRingkas = alasanRingkas.substring(0, 117) + "…";
            }
            String bodyNotif =
                    "Super Admin mengubah baseline usulan \"" + label + "\" tahun " + tahun
                            + (alasanRingkas.isEmpty() ? "." : ": " + alasanRingkas);
            notificationService.notifyUsersInUnit(
                    unitKerjaId,
                    "pk_baseline_admin_edit",
                    "Baseline usulan disesuaikan Super Admin",
                    bodyNotif,
                    "/unit-kerja/perencanaan/sasaran-kegiatan");
            notificationService.notifyRole(
                    "verifikator",
                    "pk_baseline_admin_edit",
                    "Perubahan baseline oleh Super Admin",
                    bodyNotif,
                    "/verifikator/perencanaan/sasaran-kegiatan");
        }

        if ("reverify".equals(status)) {
            String label = pkIndikatorLabel(row);
            notificationService.notifyUsersInUnit(
                    unitKerjaId,
                    "pk_reverify",
                    "Perlu verifikasi ulang",
                    "Usulan \"" + label + "\" tahun " + tahun
                            + " perlu verifikasi ulang setelah perubahan baseline Super Admin.",
                    "/unit-kerja/perencanaan/sasaran-kegiatan");
        }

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
        long indikatorId = JsonValues.requireLong(body, "indikatorKinerjaId", "indikatorKinerjaId atau pkUsulanId wajib.");
        if (!repository.deleteOne(indikatorId, unitKerjaId, tahun)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Usulan tidak ditemukan.");
        }
    }

    @Transactional
    public Map<String, Object> saveUsulan(JsonNode body, boolean submit) {
        assertWritableTahun(body);
        long unitKerjaId = JsonValues.requireLong(body, "unitKerjaId", "unitKerjaId wajib.");
        int tahun = (int) JsonValues.requireLong(body, "tahun", "tahun wajib.");
        Long indikatorId = JsonValues.longValue(body, "indikatorKinerjaId");
        Long pkUsulanId = JsonValues.longValue(body, "pkUsulanId");
        String namaUsulan = JsonValues.firstText(body, "namaIkuUsulan");
        String satuanUsulan = JsonValues.firstText(body, "satuanUsulan");
        Long skId = JsonValues.longValue(body, "skId");
        if (skId == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "skId wajib.");
        }

        Long actorUserId = JsonValues.longValue(body, "actorUserId");
        BigDecimal targetUsulan = JsonValues.decimal(body, "targetUsulan", "targetUsulan");
        String link = JsonValues.firstText(body, "linkReferensi");
        if (link == null) {
            link = "";
        }

        String status = submit ? "proposed" : "draft";
        if (submit) {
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
            var baselineParse = PlanningBaselineBodyParser.resolve(
                    body, false, existing.orElse(null), actorUserId, submit);
            PlanningBaselineMeta baselineMeta =
                    PlanningBaselineBodyParser.toMeta(baselineParse.parsed(), actorUserId);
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
                    skId,
                    unitKerjaId,
                    tahun,
                    namaUsulan,
                    satuanUsulan,
                    baselineMeta,
                    targetUsulan,
                    link,
                    status);
            if (baselineParse.changed()) {
                long pkId = ((Number) row.get("id")).longValue();
                baselinePkService.logChange(
                        "kegiatan", pkId, existing.orElse(null), baselineParse, false, actorUserId, null);
            }
        } else {
            if (!repository.indikatorBelongsToSk(indikatorId, skId)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Indikator tidak terikat ke sasaran kegiatan (skId).");
            }
            var existing = repository.findOne(indikatorId, unitKerjaId, tahun);
            if (existing.isPresent()) {
                lockEditableUsulan(existing.get());
            }
            var baselineParse = PlanningBaselineBodyParser.resolve(
                    body, false, existing.orElse(null), actorUserId, submit);
            PlanningBaselineMeta baselineMeta =
                    PlanningBaselineBodyParser.toMeta(baselineParse.parsed(), actorUserId);
            row = repository.upsert(
                    indikatorId,
                    skId,
                    unitKerjaId,
                    tahun,
                    baselineMeta,
                    targetUsulan,
                    null,
                    link,
                    status);
            if (baselineParse.changed()) {
                long pkId = ((Number) row.get("id")).longValue();
                baselinePkService.logChange(
                        "kegiatan", pkId, existing.orElse(null), baselineParse, false, actorUserId, null);
            }
        }

        PlanningBaselinePkService.enrichRow(row);
        appendHistoryFromRow(row, submit ? "submitted" : "draft_saved", "unit", null);
        if (submit) {
            String label = pkIndikatorLabel(row);
            notificationService.notifyRole(
                    "verifikator",
                    "pk_submitted",
                    "Usulan PK kegiatan diajukan",
                    "Ada usulan PK \"" + label + "\" tahun " + tahun + " menunggu verifikasi.",
                    "/verifikator/perencanaan/sasaran-kegiatan");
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
        Long indikatorId = JsonValues.longValue(body, "indikatorKinerjaId");
        Long pkUsulanId = JsonValues.longValue(body, "pkUsulanId");

        var current = resolveRow(indikatorId == null ? 0 : indikatorId, pkUsulanId, unitKerjaId, tahun)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Usulan tidak ditemukan."));
        String approveStatus = String.valueOf(current.get("status"));
        if (!List.of("proposed", "reverify").contains(approveStatus)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Tidak ada usulan menunggu verifikasi.");
        }

        Long pkId = ((Number) current.get("id")).longValue();
        Long approverUserId = JsonValues.longValue(body, "actorUserId");
        Long lastEditor = baselineLogRepository.latestEditorUserId("kegiatan", pkId);
        PlanningBaselinePolicy.assertAdminMayApprove(approverUserId, lastEditor);
        Long linkedIndikatorId = current.get("indikatorKinerjaId") != null
                ? ((Number) current.get("indikatorKinerjaId")).longValue()
                : null;

        if (linkedIndikatorId == null || linkedIndikatorId <= 0) {
            String nama = String.valueOf(current.getOrDefault("namaIkuUsulan", "")).trim();
            if (nama.isBlank()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Nama indikator usulan tidak valid.");
            }
            int skId = ((Number) current.get("skId")).intValue();
            String satuan = current.get("satuanUsulan") != null
                    ? String.valueOf(current.get("satuanUsulan"))
                    : null;
            IndikatorKinerja created = indikatorKinerjaService.createUsulanUnitApproved(skId, nama, satuan);
            linkedIndikatorId = created.id();
            repository.linkIndikatorKinerja(pkId, linkedIndikatorId);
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

        syncPerjanjianKinerja(current, linkedIndikatorId, unitKerjaId, tahun, approved);

        appendHistoryFromRow(row, "approved", "verifikator", null);
        String label = pkIndikatorLabel(row);
        notificationService.notifyUsersInUnit(
                unitKerjaId,
                "pk_approved",
                "Usulan PK disetujui",
                "Usulan PK \"" + label + "\" tahun " + tahun + " telah disetujui verifikator.",
                "/unit-kerja/perencanaan/sasaran-kegiatan");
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

        Long indikatorId = JsonValues.longValue(body, "indikatorKinerjaId");
        Long pkUsulanId = JsonValues.longValue(body, "pkUsulanId");

        var current = resolveRow(indikatorId == null ? 0 : indikatorId, pkUsulanId, unitKerjaId, tahun)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Usulan tidak ditemukan."));
        String curStatus = String.valueOf(current.get("status"));
        if (!List.of("proposed", "reverify").contains(curStatus)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Tidak ada usulan menunggu verifikasi.");
        }

        Long pkId = ((Number) current.get("id")).longValue();
        Long linked = current.get("indikatorKinerjaId") != null
                ? ((Number) current.get("indikatorKinerjaId")).longValue()
                : null;

        Map<String, Object> row = repository.patchStatusByKeys(linked, pkId, unitKerjaId, tahun, "rejected", null, catatan)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Gagal menolak usulan."));

        if (linked != null && linked > 0) {
            boolean removedUsulan = indikatorKinerjaService.tryDeletePrematureUsulanUnit(linked);
            if (removedUsulan) {
                String namaFallback = String.valueOf(current.getOrDefault("namaIkuUsulan", "")).trim();
                if (namaFallback.isBlank()) {
                    namaFallback = String.valueOf(current.getOrDefault("indikatorKinerja", "")).trim();
                }
                String satuanFallback = current.get("satuanUsulan") != null
                        ? String.valueOf(current.get("satuanUsulan"))
                        : null;
                repository.revertLinkedUsulanToPending(pkId, namaFallback, satuanFallback);
                row = repository.findById(pkId).orElse(row);
            } else {
                row = repository.findOne(linked, unitKerjaId, tahun).orElse(row);
            }
        } else {
            row = repository.findById(pkId).orElse(row);
        }

        appendHistoryFromRow(row, "rejected", "verifikator", catatan);
        String label = pkIndikatorLabel(row);
        notificationService.notifyUsersInUnit(
                unitKerjaId,
                "pk_rejected",
                "Usulan PK perlu revisi",
                "Usulan PK \"" + label + "\" tahun " + tahun + " dikembalikan: " + catatan.trim(),
                "/unit-kerja/perencanaan/sasaran-kegiatan");
        long indOut = historyIndikatorId(row);
        return enrichResponse(row, indOut, unitKerjaId, tahun, pkId);
    }

    private static String mapText(Object value) {
        if (value == null) {
            return "";
        }
        String s = String.valueOf(value).trim();
        if (s.isEmpty() || "null".equalsIgnoreCase(s)) {
            return "";
        }
        return s;
    }

    private static String pkIndikatorLabel(Map<String, Object> row) {
        String nama = mapText(row.get("namaIkuUsulan"));
        if (!nama.isBlank()) {
            return nama;
        }
        nama = mapText(row.get("indikatorKinerja"));
        if (!nama.isBlank()) {
            return nama;
        }
        Long indId = null;
        Object rawInd = row.get("indikatorKinerjaId");
        if (rawInd instanceof Number number) {
            indId = number.longValue();
        }
        if (indId != null && indId > 0) {
            return "Indikator kegiatan #" + indId;
        }
        return "Indikator kegiatan";
    }

    private static void lockEditableUsulan(Map<String, Object> existing) {
        String cur = String.valueOf(existing.get("status"));
        if ("proposed".equals(cur) || "approved".equals(cur)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Usulan terkunci (status " + cur + "). Hubungi verifikator.");
        }
    }

    private Optional<Map<String, Object>> resolveRow(
            long indikatorKinerjaId, Long pkUsulanId, long unitKerjaId, int tahun) {
        if (pkUsulanId != null && pkUsulanId > 0) {
            return repository.findById(pkUsulanId).filter(r -> matchesUnitTahun(r, unitKerjaId, tahun));
        }
        if (indikatorKinerjaId > 0) {
            return repository.findOne(indikatorKinerjaId, unitKerjaId, tahun);
        }
        return Optional.empty();
    }

    private static boolean matchesUnitTahun(Map<String, Object> row, long unitKerjaId, int tahun) {
        long uk = ((Number) row.get("unitKerjaId")).longValue();
        int th = ((Number) row.get("tahun")).intValue();
        return uk == unitKerjaId && th == tahun;
    }

    private static long historyIndikatorId(Map<String, Object> row) {
        if (row.get("indikatorKinerjaId") != null) {
            long id = ((Number) row.get("indikatorKinerjaId")).longValue();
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
            row.put("indikatorKinerjaId", indikatorId);
            row.put("recordId", indikatorId);
        } else if (pkId > 0) {
            row.put("recordId", "pk-" + pkId);
            row.put("pkUsulanId", pkId);
        }
        row.put("pkUsulanId", pkId);
        if ((row.get("kodeIku") == null || String.valueOf(row.get("kodeIku")).isBlank()) && indikatorId <= 0
                && pkId > 0) {
            row.put("kodeIku", null);
            row.put("kodeIkuPreview", true);
        }
        row.put("riwayat", listHistory(indikatorId, unitKerjaId, tahun, pkId > 0 ? pkId : null));
        PlanningBaselinePkService.enrichRow(row);
        return row;
    }

    private static String historyEventForStatus(String status) {
        return switch (status) {
            case "proposed" -> "submitted";
            case "approved" -> "approved";
            case "rejected" -> "rejected";
            case "reverify" -> "submitted";
            default -> "draft_saved";
        };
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
        String baselineLink = "";
        if (row.get("baselineReferensiUrl") != null) {
            baselineLink = String.valueOf(row.get("baselineReferensiUrl")).trim();
        }
        if (baselineLink.isEmpty() && row.get("baselineLinkReferensi") != null) {
            baselineLink = String.valueOf(row.get("baselineLinkReferensi")).trim();
        }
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
                baselineLink,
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

    private void syncPerjanjianKinerja(
            Map<String, Object> usulan,
            long indikatorId,
            long unitKerjaId,
            int tahun,
            BigDecimal approved) {
        if (approved == null) {
            return;
        }
        long skId = ((Number) usulan.get("skId")).longValue();
        String unitName = String.valueOf(usulan.getOrDefault("unitKerja", ""));
        if (unitName.isBlank()) {
            unitName = "Unit-" + unitKerjaId;
        }
        String targetStr = approved.stripTrailingZeros().toPlainString();
        if (!perjanjianKinerjaRepository.exists(tahun, indikatorId, unitName)) {
            perjanjianKinerjaRepository.insert(tahun, unitName, skId, indikatorId, targetStr, "Approved");
        }
    }
}
