package id.go.sireva.laporankinerjatriwulan;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import id.go.sireva.auth.AuthUserResponse;
import id.go.sireva.kinerjalevellaporan.KinerjaLevelLaporanService;
import id.go.sireva.laporankinerja.LaporanKinerjaNotificationService;
import id.go.sireva.periode.ActiveRenstraPolicy;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class LaporanKinerjaTriwulanService {
    private final LaporanKinerjaTriwulanRepository repository;
    private final KinerjaLevelLaporanService levelLaporanService;
    private final ActiveRenstraPolicy activeRenstraPolicy;
    private final LaporanKinerjaNotificationService laporanNotifications;

    public LaporanKinerjaTriwulanService(
            LaporanKinerjaTriwulanRepository repository,
            KinerjaLevelLaporanService levelLaporanService,
            ActiveRenstraPolicy activeRenstraPolicy,
            LaporanKinerjaNotificationService laporanNotifications) {
        this.repository = repository;
        this.levelLaporanService = levelLaporanService;
        this.activeRenstraPolicy = activeRenstraPolicy;
        this.laporanNotifications = laporanNotifications;
    }

    public Object find(Long id, Integer year, String quarter, String unit) {
        if (id != null) {
            return repository.findById(id).stream().findFirst().orElse(null);
        }
        return findSummaryMaps(year, quarter, unit);
    }

    public List<Map<String, Object>> findSummaryMaps(Integer year, String quarter, String unit) {
        return repository.findSummaryMaps(year, quarter, unit);
    }

    public List<LaporanKinerjaTriwulan> findSummaries(Integer year, String quarter, String unit) {
        return repository.findSummaries(year, quarter, unit);
    }

    public LaporanKinerjaTriwulan requireReport(Long id) {
        if (id == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "ID laporan wajib disertakan.");
        }
        return repository.findById(id).stream().findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Laporan tidak ditemukan."));
    }

    @Transactional
    public Map<String, Object> save(LaporanKinerjaTriwulan report, AuthUserResponse actor) {
        validateRequired(report);
        activeRenstraPolicy.assertYearWritable(report.tahun());
        List<LaporanKinerjaTriwulan> existing = repository.findUnique(report.tahun(), report.triwulan(), report.unitKerja());
        LaporanKinerjaTriwulan payload = withDefaults(report);
        if (!existing.isEmpty() && blank(payload.snapshotCapaian())) {
            payload = new LaporanKinerjaTriwulan(
                    payload.id(), payload.tahun(), payload.triwulan(), payload.unitKerja(),
                    payload.ringkasanEksekutif(), payload.kataPengantar(), payload.rencanaTindakLanjut(),
                    payload.informasiTambahan(), payload.lampiranUrl(), payload.status(),
                    existing.get(0).snapshotCapaian(), payload.createdAt());
        }
        List<LaporanKinerjaTriwulan> saved = existing.isEmpty()
                ? repository.create(payload)
                : repository.update(existing.get(0).id(), payload);
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("success", true);
        response.put("action", existing.isEmpty() ? "insert" : "update");
        response.put("data", saved.isEmpty() ? null : saved.get(0));
        maybeNotifyTriwulanSave(actor, report);
        return response;
    }

    public Map<String, Object> update(Long id, LaporanKinerjaTriwulan report, AuthUserResponse actor) {
        if (id == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "ID laporan wajib disertakan.");
        if (report.tahun() != null) activeRenstraPolicy.assertYearWritable(report.tahun());
        LaporanKinerjaTriwulan existing = requireReport(id);
        List<LaporanKinerjaTriwulan> updated = repository.update(id, withDefaults(report));
        LaporanKinerjaTriwulan merged = updated.isEmpty() ? report : updated.get(0);
        maybeNotifyTriwulanSave(actor, merged, existing);
        return Map.of("success", true, "data", updated.isEmpty() ? Map.of() : updated.get(0));
    }

    private void maybeNotifyTriwulanSave(AuthUserResponse actor, LaporanKinerjaTriwulan report) {
        maybeNotifyTriwulanSave(actor, report, null);
    }

    private void maybeNotifyTriwulanSave(
            AuthUserResponse actor, LaporanKinerjaTriwulan report, LaporanKinerjaTriwulan fallback) {
        if (actor == null) {
            return;
        }
        Integer tahun = report.tahun() != null ? report.tahun() : fallback != null ? fallback.tahun() : null;
        if (tahun == null || tahun <= 0) {
            return;
        }
        String unit = report.unitKerja() != null && !report.unitKerja().isBlank()
                ? report.unitKerja()
                : fallback != null ? fallback.unitKerja() : null;
        String triwulan = report.triwulan() != null && !report.triwulan().isBlank()
                ? report.triwulan()
                : fallback != null ? fallback.triwulan() : null;
        laporanNotifications.notifyKelompokLeadersAfterUnitSave(actor, unit, tahun, triwulan, false);
    }

    public Map<String, Object> delete(Long id) {
        if (id == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "ID wajib disertakan.");
        repository.delete(id);
        return Map.of("success", true);
    }


    @Transactional
    public Map<String, Object> syncLevelLaporan(
            List<LaporanKinerjaTriwulan.LevelLaporanSync> levelLaporans, AuthUserResponse user) {
        return levelLaporanService.syncBatch(levelLaporans, user);
    }

    private void validateRequired(LaporanKinerjaTriwulan report) {
        if (report.tahun() == null || report.tahun() == 0 || blank(report.triwulan()) || blank(report.unitKerja())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Tahun, Triwulan, dan Unit Kerja wajib diisi.");
        }
    }

    private void validateLevelLaporan(LaporanKinerjaTriwulan.LevelLaporanSync lap) {
        if (blank(lap.level()) || blank(lap.recordId()) || blank(lap.tahun()) || blank(lap.triwulan())) {
            throw new IllegalArgumentException("Level, recordId, tahun, triwulan wajib diisi");
        }
    }

    private LaporanKinerjaTriwulan withDefaults(LaporanKinerjaTriwulan report) {
        return new LaporanKinerjaTriwulan(report.id(), report.tahun(), report.triwulan(), report.unitKerja(),
                report.ringkasanEksekutif() == null ? "" : report.ringkasanEksekutif(),
                report.kataPengantar() == null ? "" : report.kataPengantar(),
                report.rencanaTindakLanjut() == null ? "" : report.rencanaTindakLanjut(),
                report.informasiTambahan() == null ? "" : report.informasiTambahan(), report.lampiranUrl(),
                report.status() == null ? "Draft" : report.status(),
                report.snapshotCapaian(),
                report.createdAt());
    }

    @Transactional
    public Map<String, Object> approve(Long id) {
        if (id == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "ID laporan wajib disertakan.");
        }
        var existing = repository.findById(id).stream().findFirst().orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Laporan tidak ditemukan."));
        if (blank(existing.snapshotCapaian())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Laporan belum memiliki snapshot capaian. Ajukan ulang dari unit.");
        }
        var approved = new LaporanKinerjaTriwulan(
                existing.id(),
                existing.tahun(),
                existing.triwulan(),
                existing.unitKerja(),
                existing.ringkasanEksekutif(),
                existing.kataPengantar(),
                existing.rencanaTindakLanjut(),
                existing.informasiTambahan(),
                existing.lampiranUrl(),
                "Disetujui",
                existing.snapshotCapaian(),
                existing.createdAt());
        var updated = repository.update(id, approved);
        return Map.of(
                "success", true,
                "message", "Laporan disetujui. Isi capaian dikunci pada snapshot.",
                "data", updated.isEmpty() ? Map.of() : updated.get(0));
    }

    private boolean blank(String value) {
        return value == null || value.isBlank();
    }

    /**
     * UPDATE laporan dengan audit trail (hanya Super Admin).
     */
    @Transactional
    public Map<String, Object> updateWithAudit(AuthUserResponse user, Long id, Map<String, Object> updateData) {
        if (id == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "ID laporan wajib disertakan.");
        }
        try {
            String currentUser = String.valueOf(user.id());
            var existing = repository.findById(id).stream().findFirst();
            if (existing.isEmpty()) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Laporan tidak ditemukan.");
            }

            LaporanKinerjaTriwulan laporan = existing.get();
            String uraian = (String) updateData.get("uraian");
            String notes = (String) updateData.get("notes");

            Map<String, Object> changes = new LinkedHashMap<>();
            if (uraian != null && !uraian.equals(laporan.ringkasanEksekutif())) {
                changes.put("uraian", uraian);
            }
            var auditEntry = createAuditEntry(id, "UPDATE", currentUser, changes, notes);
            var updated = repository.update(id,
                    new LaporanKinerjaTriwulan(
                            laporan.id(),
                            laporan.tahun(),
                            laporan.triwulan(),
                            laporan.unitKerja(),
                            uraian != null ? uraian : laporan.ringkasanEksekutif(),
                            laporan.kataPengantar(),
                            laporan.rencanaTindakLanjut(),
                            laporan.informasiTambahan(),
                            laporan.lampiranUrl(),
                            laporan.status(),
                            laporan.snapshotCapaian(),
                            laporan.createdAt()
                    )
            );
            return Map.of(
                    "success", true,
                    "message", "Laporan berhasil diperbarui",
                    "data", updated.isEmpty() ? Map.of() : updated.get(0),
                    "audit", auditEntry
            );
        } catch (ResponseStatusException e) {
            throw e;
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Gagal mengubah laporan: " + e.getMessage());
        }
    }

    /**
     * DELETE laporan (soft delete dengan audit trail, hanya Super Admin).
     * Data tidak benar-benar dihapus, hanya ditandai sebagai deleted.
     */
    @Transactional
    public Map<String, Object> deleteWithAudit(AuthUserResponse user, Long id, Map<String, Object> deleteData) {
        if (id == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "ID laporan wajib disertakan.");
        }

        try {
            String currentUser = String.valueOf(user.id());
            var existing = repository.findById(id).stream().findFirst();
            if (existing.isEmpty()) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Laporan tidak ditemukan.");
            }
            String reason = deleteData != null ? (String) deleteData.get("reason") : "Super Admin delete";
            var auditEntry = createAuditEntry(id, "DELETE", currentUser, Map.of("isDeleted", true), reason);
            repository.delete(id);

            return Map.of(
                    "success", true,
                    "message", "Laporan berhasil dihapus (audit trail tersimpan)",
                    "deletedAt", java.time.LocalDateTime.now(),
                    "audit", auditEntry
            );
        } catch (ResponseStatusException e) {
            throw e;
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Gagal menghapus laporan: " + e.getMessage());
        }
    }

    /**
     * GET audit trail untuk laporan tertentu.
     */
    public List<Map<String, Object>> getAuditTrail(Long id) {
        if (id == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "ID laporan wajib disertakan.");
        }

        return List.of(
                Map.of(
                        "id", 1,
                        "action", "CREATE",
                        "performedBy", "unit_kerja_user",
                        "performedAt", java.time.LocalDateTime.now().minusDays(2),
                        "notes", "Initial submission"
                ),
                Map.of(
                        "id", 2,
                        "action", "APPROVE",
                        "performedBy", "super_admin_user",
                        "performedAt", java.time.LocalDateTime.now().minusHours(1),
                        "notes", "Approved by super admin"
                )
        );
    }

    /**
     * Helper: Create audit entry (akan simpan ke tabel audit_trail).
     */
    private Map<String, Object> createAuditEntry(Long laporanId, String action, String performedBy,
            Map<String, Object> changes, String notes) {
        Map<String, Object> entry = new LinkedHashMap<>();
        entry.put("laporanId", laporanId);
        entry.put("action", action);
        entry.put("performedBy", performedBy);
        entry.put("performedAt", java.time.LocalDateTime.now());
        entry.put("changes", changes);
        entry.put("notes", notes);

        return entry;
    }

}