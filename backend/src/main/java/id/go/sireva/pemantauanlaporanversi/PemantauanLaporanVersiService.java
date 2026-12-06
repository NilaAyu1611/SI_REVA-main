package id.go.sireva.pemantauanlaporanversi;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import id.go.sireva.auth.AuthUserResponse;
import id.go.sireva.auth.KinerjaAuthorizationService;
import id.go.sireva.kinerjalevellaporan.KinerjaLevelLaporanService;
import id.go.sireva.laporankinerjatriwulan.LaporanKinerjaTriwulan;
import id.go.sireva.notification.NotificationRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PemantauanLaporanVersiService {
    private static final ObjectMapper JSON = new ObjectMapper();

    private final PemantauanLaporanVersiRepository repository;
    private final NotificationRepository notificationRepository;
    private final KinerjaLevelLaporanService levelLaporanService;
    private final KinerjaAuthorizationService kinerjaAuth;

    public PemantauanLaporanVersiService(
            PemantauanLaporanVersiRepository repository,
            NotificationRepository notificationRepository,
            KinerjaLevelLaporanService levelLaporanService,
            KinerjaAuthorizationService kinerjaAuth) {
        this.repository = repository;
        this.notificationRepository = notificationRepository;
        this.levelLaporanService = levelLaporanService;
        this.kinerjaAuth = kinerjaAuth;
    }

    public record SyncTransition(
            LaporanKinerjaTriwulan.LevelLaporanSync lap,
            String prevStatus,
            String nextStatus) {
    }

    private record BundleKey(int tahun, long unitKerjaId, String triwulan, String unitKerjaNama) {
    }

    @Transactional
    public void handleSyncTransitions(List<SyncTransition> transitions) {
        if (transitions == null || transitions.isEmpty()) {
            return;
        }

        // A submission transition creates one snapshot for the unit and quarter.
        Map<BundleKey, List<SyncTransition>> byBundle = new LinkedHashMap<>();

        for (SyncTransition t : transitions) {
            if (!isProposedTransition(t)) {
                continue;
            }
            BundleKey key = resolveBundleKey(t.lap());
            if (key == null || key.unitKerjaId() <= 0) {
                throw new IllegalStateException("Unit kerja pengajuan tidak dikenali; arsip tidak dapat dibuat");
            }
            byBundle.computeIfAbsent(key, k -> new ArrayList<>()).add(t);
        }

        for (var bundleEntry : byBundle.entrySet()) {
            BundleKey key = bundleEntry.getKey();
            List<SyncTransition> bundleTransitions = bundleEntry.getValue();
            int nextNo = repository.maxVersiNo(key.tahun(), key.unitKerjaId(), key.triwulan()) + 1;
            String snapshotJson = buildSnapshotJson(key, bundleTransitions);
            long versiId = repository.insertVersi(
                    key.tahun(), key.unitKerjaId(), key.triwulan(), nextNo, snapshotJson);

            for (SyncTransition t : bundleTransitions) {
                String level = normLevel(t.lap().level());
                String recordId = normRecordId(t.lap().recordId());
                String event = isResubmit(t) ? "resubmitted" : "submitted";
                String label = isResubmit(t) ? "Pengajuan ulang" : "Pengajuan pertama";

                repository.insertRiwayat(
                        key.tahun(),
                        key.unitKerjaId(),
                        key.triwulan(),
                        level,
                        recordId,
                        event,
                        versiId,
                        "unit",
                        label,
                        "proposed",
                        null);
            }
        }

        for (SyncTransition t : transitions) {
            BundleKey key = resolveBundleKey(t.lap());
            if (key == null || key.unitKerjaId() <= 0) {
                continue;
            }
            String level = normLevel(t.lap().level());
            String recordId = normRecordId(t.lap().recordId());
            String next = normStatus(t.nextStatus());

            if ("approved".equals(next) && !next.equals(normStatus(t.prevStatus()))) {
                Long versiId = repository.findLatestVersiIdForRecord(
                        key.tahun(), key.unitKerjaId(), key.triwulan(), level, recordId);
                repository.insertRiwayat(
                        key.tahun(),
                        key.unitKerjaId(),
                        key.triwulan(),
                        level,
                        recordId,
                        "approved",
                        versiId,
                        "verifikator",
                        "Disetujui",
                        "approved",
                        null);
                if (versiId != null) {
                    repository.clearFinalForBundle(key.tahun(), key.unitKerjaId(), key.triwulan());
                    repository.setFinal(versiId, true);
                }
            }

            if ("rejected".equals(next) && !next.equals(normStatus(t.prevStatus()))) {
                Long versiId = repository.findLatestVersiIdForRecord(
                        key.tahun(), key.unitKerjaId(), key.triwulan(), level, recordId);
                String cat = t.lap().catatanVerifikator() == null ? null : t.lap().catatanVerifikator().trim();
                repository.insertRiwayat(
                        key.tahun(),
                        key.unitKerjaId(),
                        key.triwulan(),
                        level,
                        recordId,
                        "rejected",
                        versiId,
                        "verifikator",
                        "Dikembalikan untuk revisi",
                        "rejected",
                        cat == null || cat.isBlank() ? null : cat);
            }
        }
    }

    public List<Map<String, Object>> listVersi(Integer tahun, Long unitKerjaId, String triwulan) {
        return repository.listVersi(tahun != null ? tahun : 0, unitKerjaId, triwulan);
    }

    public Map<String, Object> getVersi(long id, AuthUserResponse user) {
        Map<String, Object> row = repository.getVersiById(id);
        if (row == null) {
            return Map.of("found", false);
        }
        assertVersiRowAccess(user, row);
        Map<String, Object> out = new LinkedHashMap<>(row);
        out.put("found", true);
        return out;
    }

    public List<Map<String, Object>> listRiwayat(Integer tahun, Long unitKerjaId, String triwulan) {
        return repository.listRiwayat(tahun != null ? tahun : 0, unitKerjaId, triwulan);
    }

    public Map<String, Object> compare(long leftId, long rightId, AuthUserResponse user) {
        Map<String, Object> leftRow = repository.getVersiById(leftId);
        Map<String, Object> rightRow = repository.getVersiById(rightId);
        if (leftRow == null || rightRow == null) {
            return Map.of(
                    "success", false,
                    "message", "Salah satu versi tidak ditemukan");
        }
        assertVersiRowAccess(user, leftRow);
        assertVersiRowAccess(user, rightRow);
        try {
            JsonNode leftSnap = JSON.readTree(String.valueOf(leftRow.get("snapshot")));
            JsonNode rightSnap = JSON.readTree(String.valueOf(rightRow.get("snapshot")));
            List<Map<String, Object>> fieldDiffs = PemantauanLaporanCompare.diffSnapshots(leftSnap, rightSnap);
            Map<String, Object> out = new LinkedHashMap<>();
            out.put("success", true);
            out.put("leftId", leftId);
            out.put("rightId", rightId);
            out.put("leftVersiNo", leftRow.get("versi_no"));
            out.put("rightVersiNo", rightRow.get("versi_no"));
            out.put("changes", fieldDiffs);
            return out;
        } catch (Exception e) {
            return Map.of(
                    "success", false,
                    "message", "Gagal membandingkan versi: " + e.getMessage());
        }
    }

    private String buildSnapshotJson(BundleKey key, List<SyncTransition> transitions) {
        List<Map<String, Object>> enriched = levelLaporanService.list(
                key.tahun(),
                null,
                key.triwulan(),
                null,
                null,
                key.unitKerjaNama());
        for (SyncTransition transition : transitions) {
            String level = normLevel(transition.lap().level());
            String recordId = normRecordId(transition.lap().recordId());
            boolean present = enriched.stream().anyMatch(row ->
                    level.equals(normLevel((String) row.get("level")))
                            && recordId.equals(normRecordId(row.get("recordId"))));
            if (!present) {
                throw new IllegalStateException("Indikator pengajuan tidak ditemukan dalam snapshot arsip");
            }
        }
        ObjectNode root = JSON.createObjectNode();
        root.put("schemaVersion", 1);
        root.put("tahun", key.tahun());
        root.put("triwulan", key.triwulan());
        root.put("unitKerjaId", key.unitKerjaId());
        root.put("unitKerjaNama", key.unitKerjaNama() != null ? key.unitKerjaNama() : "");
        root.put("capturedAt", Instant.now().toString());
        ArrayNode rows = root.putArray("rows");
        for (Map<String, Object> row : enriched) {
            rows.add(JSON.valueToTree(row));
        }
        try {
            return JSON.writeValueAsString(root);
        } catch (Exception e) {
            throw new IllegalStateException("Gagal membuat snapshot laporan pemantauan", e);
        }
    }

    private BundleKey resolveBundleKey(LaporanKinerjaTriwulan.LevelLaporanSync lap) {
        if (lap.tahun() == null || lap.triwulan() == null) {
            return null;
        }
        int tahun;
        try {
            tahun = Integer.parseInt(lap.tahun().trim());
        } catch (Exception e) {
            return null;
        }
        String tw = lap.triwulan().trim();
        String unitNama = lap.unitKerja() == null ? "" : lap.unitKerja().trim();
        Long unitId = notificationRepository.findUnitKerjaIdByNama(unitNama);
        if (unitId == null) {
            return null;
        }
        return new BundleKey(tahun, unitId, tw, unitNama);
    }

    private boolean isProposedTransition(SyncTransition t) {
        String next = normStatus(t.nextStatus());
        if (!"proposed".equals(next)) {
            return false;
        }
        String prev = normStatus(t.prevStatus());
        return prev == null || prev.isBlank() || "draft".equals(prev) || "rejected".equals(prev);
    }

    private boolean isResubmit(SyncTransition t) {
        String prev = normStatus(t.prevStatus());
        return "rejected".equals(prev);
    }

    private static String normLevel(String level) {
        return level == null ? "" : level.trim().toLowerCase();
    }

    private static String normRecordId(Object recordId) {
        return recordId == null ? "" : String.valueOf(recordId).trim();
    }

    private static String normStatus(String status) {
        if (status == null) {
            return "";
        }
        return status.trim().toLowerCase();
    }

    private void assertVersiRowAccess(AuthUserResponse user, Map<String, Object> row) {
        Object raw = row.get("unit_kerja_id");
        if (raw == null) {
            raw = row.get("unitKerjaId");
        }
        if (raw instanceof Number number) {
            kinerjaAuth.requireUnitKerjaIdAccess(user, number.longValue());
        }
    }
}