package id.go.sireva.kinerjalevellaporan;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import id.go.sireva.auth.AuthUserResponse;
import id.go.sireva.auth.KinerjaAuthorizationService;
import id.go.sireva.laporankinerjatriwulan.LaporanKinerjaTriwulan;
import id.go.sireva.laporankinerjatriwulan.LaporanKinerjaTriwulanRepository;
import id.go.sireva.notification.NotificationRepository;
import id.go.sireva.notification.NotificationService;
import id.go.sireva.pemantauanlaporanversi.PemantauanLaporanVersiService;
import id.go.sireva.periode.ActiveRenstraPolicy;
import org.springframework.context.annotation.Lazy;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class KinerjaLevelLaporanService {
    private static final ObjectMapper JSON = new ObjectMapper();

    private final KinerjaLevelLaporanRepository repository;
    private final NotificationService notificationService;
    private final NotificationRepository notificationRepository;
    private final ActiveRenstraPolicy activeRenstraPolicy;
    private final PemantauanLaporanVersiService pemantauanLaporanVersiService;
    private final KinerjaAuthorizationService kinerjaAuth;
    private final LaporanKinerjaTriwulanRepository laporanTriwulanRepository;

    public KinerjaLevelLaporanService(
            KinerjaLevelLaporanRepository repository,
            NotificationService notificationService,
            NotificationRepository notificationRepository,
            ActiveRenstraPolicy activeRenstraPolicy,
            @Lazy PemantauanLaporanVersiService pemantauanLaporanVersiService,
            KinerjaAuthorizationService kinerjaAuth,
            LaporanKinerjaTriwulanRepository laporanTriwulanRepository) {
        this.repository = repository;
        this.notificationService = notificationService;
        this.notificationRepository = notificationRepository;
        this.activeRenstraPolicy = activeRenstraPolicy;
        this.pemantauanLaporanVersiService = pemantauanLaporanVersiService;
        this.kinerjaAuth = kinerjaAuth;
        this.laporanTriwulanRepository = laporanTriwulanRepository;
    }

    public List<Map<String, Object>> list(
            Integer tahun,
            String level,
            String triwulan,
            Long unitKerjaId,
            String status,
            String unitKerjaNama) {
        List<Map<String, Object>> rows = repository.list(tahun, level, triwulan, unitKerjaId, status, unitKerjaNama);
        List<Map<String, Object>> out = new ArrayList<>(rows.size());
        for (Map<String, Object> row : rows) {
            out.add(enrichWithPayload(row));
        }
        return out;
    }

    private Map<String, Object> enrichWithPayload(Map<String, Object> row) {
        Object raw = row.get("payload");
        if (raw == null) {
            return row;
        }
        try {
            JsonNode root = JSON.readTree(String.valueOf(raw));
            Map<String, Object> enriched = new LinkedHashMap<>(row);
            putIfPresent(enriched, root, "linkReferensi");
            putIfPresent(enriched, root, "analisaPencapaian");
            putIfPresent(enriched, root, "analisaPermasalahan");
            putIfPresent(enriched, root, "rencanaTindakLanjut");
            putIfPresent(enriched, root, "usulanTargetAlasan");
            putIfPresent(enriched, root, "usulanTargetTahunDepan");
            if (root.has("analisisCapaianKinerja") && root.get("analisisCapaianKinerja").isArray()) {
                enriched.put("analisisCapaianKinerja", JSON.convertValue(root.get("analisisCapaianKinerja"), List.class));
            }
            if (root.has("capaianAksi") && root.get("capaianAksi").isArray()) {
                enriched.put("capaianAksi", JSON.convertValue(root.get("capaianAksi"), List.class));
            }
            return enriched;
        } catch (Exception e) {
            return row;
        }
    }

    private static void putIfPresent(Map<String, Object> target, JsonNode root, String field) {
        if (root.has(field) && !root.get(field).isNull()) {
            JsonNode n = root.get(field);
            if (n.isNumber()) {
                target.put(field, n.numberValue());
            } else {
                target.put(field, n.asText());
            }
        }
    }

    @Transactional
    public Map<String, Object> syncBatch(List<LaporanKinerjaTriwulan.LevelLaporanSync> rows, AuthUserResponse user) {
        if (rows == null || rows.isEmpty()) {
            return Map.of("success", false, "message", "Data laporan kosong");
        }
        int synced = 0;
        var transitions = new ArrayList<PemantauanLaporanVersiService.SyncTransition>();
        for (var lap : rows) {
            try {
                String nextStatus = lap.status() == null ? "draft" : lap.status().trim().toLowerCase();
                kinerjaAuth.assertVerifikatorSyncStatus(user, nextStatus);
                if (kinerjaAuth.isVerifikator(user)
                        && !"approved".equals(nextStatus)
                        && !"rejected".equals(nextStatus)) {
                    throw new org.springframework.web.server.ResponseStatusException(
                            org.springframework.http.HttpStatus.FORBIDDEN,
                            "Verifikator hanya dapat menyetujui atau mengembalikan laporan.");
                }
                if (!"approved".equals(nextStatus) && !"rejected".equals(nextStatus)) {
                    kinerjaAuth.requireUnitKerjaNameAccess(user, lap.unitKerja());
                }
                if (lap.level() == null || lap.level().isBlank()
                        || lap.recordId() == null || lap.recordId().isBlank()
                        || lap.tahun() == null || lap.tahun().isBlank()
                        || lap.triwulan() == null || lap.triwulan().isBlank()) {
                    continue;
                }
                String level = lap.level().trim().toLowerCase();
                String recordId = String.valueOf(lap.recordId()).trim();
                int tahun = Integer.parseInt(lap.tahun().trim());
                activeRenstraPolicy.assertYearWritable(tahun);
                String tw = lap.triwulan().trim();
                String prevStatus = repository.findStatus(level, recordId, tahun, tw);
                synced += repository.upsertFromSync(lap);
                if (lap.unitKerja() != null && !lap.unitKerja().isBlank()) {
                    laporanTriwulanRepository.touchUpdatedAt(tahun, lap.unitKerja(), tw);
                }
                transitions.add(new PemantauanLaporanVersiService.SyncTransition(lap, prevStatus, nextStatus));
                notifyLaporanStatusChange(lap, prevStatus);
            } catch (org.springframework.web.server.ResponseStatusException forbidden) {
                throw forbidden;
            } catch (Exception e) {
                System.err.println("KinerjaLevelLaporan sync error: " + lap.level() + ":" + lap.recordId() + " — " + e.getMessage());
            }
        }
        pemantauanLaporanVersiService.handleSyncTransitions(transitions);
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("success", true);
        out.put("synced", synced);
        out.put("total", rows.size());
        out.put("message", "Sinkronisasi berhasil: " + synced + " dari " + rows.size() + " laporan");
        return out;
    }

    private void notifyLaporanStatusChange(LaporanKinerjaTriwulan.LevelLaporanSync lap, String prevStatus) {
        String next = lap.status() == null ? "draft" : lap.status().trim().toLowerCase();
        if (next.equals(prevStatus)) {
            return;
        }
        String level = lap.level() == null ? "kegiatan" : lap.level().trim().toLowerCase();
        String scope = switch (level) {
            case "strategis" -> "SS";
            case "program" -> "SP";
            default -> "SK";
        };
        String pathTail = switch (level) {
            case "strategis" -> "sasaran-strategis";
            case "program" -> "sasaran-program";
            default -> "sasaran-kegiatan";
        };
        String tahun = lap.tahun();
        String tw = lap.triwulan();
        String unit = lap.unitKerja() == null ? "" : lap.unitKerja().trim();
        String indikator = recordLabel(lap.recordId());
        Long unitId = notificationRepository.findUnitKerjaIdByNama(unit);

        if ("proposed".equals(next)) {
            notificationService.notifyVerificationAudience(
                    "laporan_submitted",
                    "Laporan pemantauan diajukan",
                    "Laporan " + scope + " \"" + indikator + "\" · TW " + tw + " tahun " + tahun
                            + (unit.isBlank() ? "" : " dari " + unit)
                            + " menunggu verifikasi.",
                    "/verifikator/pemantauan-kinerja/" + pathTail);
        }
        if (unitId != null && "approved".equals(next)) {
            notificationService.notifyUsersInUnit(
                    unitId,
                    "laporan_approved",
                    "Laporan disetujui",
                    "Laporan " + scope + " \"" + indikator + "\" · TW " + tw + " tahun " + tahun
                            + " telah disetujui verifikator.",
                    "/unit-kerja/pemantauan-kinerja/" + pathTail);
        }
        if (unitId != null && "rejected".equals(next)) {
            String cat = lap.catatanVerifikator() == null ? "" : lap.catatanVerifikator().trim();
            String tail = cat.isBlank() ? "" : " Catatan: " + (cat.length() > 100 ? cat.substring(0, 97) + "…" : cat);
            notificationService.notifyUsersInUnit(
                    unitId,
                    "laporan_rejected",
                    "Laporan perlu perbaikan",
                    "Laporan " + scope + " \"" + indikator + "\" · TW " + tw + " tahun " + tahun
                            + " dikembalikan verifikator." + tail,
                    "/unit-kerja/pemantauan-kinerja/" + pathTail);
        }
    }

    private static String recordLabel(String recordId) {
        if (recordId == null || recordId.isBlank()) {
            return "indikator";
        }
        String s = recordId.trim();
        int at = s.indexOf('@');
        if (at > 0) {
            s = s.substring(0, at);
        }
        return "indikator " + s;
    }

    @Transactional
    public Map<String, Object> delete(String level, String recordId, int tahun, String triwulan) {
        activeRenstraPolicy.assertYearWritable(tahun);
        int n = repository.deleteByKey(level, recordId, tahun, triwulan);
        return Map.of("success", n > 0, "deleted", n);
    }
}