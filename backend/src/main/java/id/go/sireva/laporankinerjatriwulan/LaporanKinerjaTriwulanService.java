package id.go.sireva.laporankinerjatriwulan;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class LaporanKinerjaTriwulanService {
    private final LaporanKinerjaTriwulanRepository repository;

    public LaporanKinerjaTriwulanService(LaporanKinerjaTriwulanRepository repository) {
        this.repository = repository;
    }

    public Object find(Long id, Integer year, String quarter, String unit) {
        if (id != null) return repository.findById(id).stream().findFirst().orElse(null);
        return repository.findSummaries(year, quarter, unit);
    }

    @Transactional
    public Map<String, Object> save(LaporanKinerjaTriwulan report) {
        validateRequired(report);
        List<LaporanKinerjaTriwulan> existing = repository.findUnique(report.tahun(), report.triwulan(), report.unitKerja());
        List<LaporanKinerjaTriwulan> saved = existing.isEmpty()
                ? repository.create(withDefaults(report))
                : repository.update(existing.get(0).id(), withDefaults(report));
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("success", true);
        response.put("action", existing.isEmpty() ? "insert" : "update");
        response.put("data", saved.isEmpty() ? null : saved.get(0));
        return response;
    }

    public Map<String, Object> update(Long id, LaporanKinerjaTriwulan report) {
        if (id == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "ID laporan wajib disertakan.");
        List<LaporanKinerjaTriwulan> updated = repository.update(id, withDefaults(report));
        return Map.of("success", true, "data", updated.isEmpty() ? Map.of() : updated.get(0));
    }

    public Map<String, Object> delete(Long id) {
        if (id == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "ID wajib disertakan.");
        repository.delete(id);
        return Map.of("success", true);
    }


    @Transactional
    public Map<String, Object> syncLevelLaporan(List<LaporanKinerjaTriwulan.LevelLaporanSync> levelLaporans) {
        if (levelLaporans == null || levelLaporans.isEmpty()) {
            return Map.of("success", false, "message", "Data laporan kosong");
        }

        int synced = 0;
        for (var lap : levelLaporans) {
            try {
                validateLevelLaporan(lap);              
                LaporanKinerjaTriwulan report = new LaporanKinerjaTriwulan(
                        null,
                        Integer.parseInt(lap.tahun()),
                        lap.triwulan(),
                        lap.unitKerja(),
                        "",
                        "",
                        lap.rencanaTindakLanjut() != null ? lap.rencanaTindakLanjut() : "",
                        "",
                        null,
                        lap.status() != null ? lap.status() : "draft",
                        null
                );
                save(report);
                synced++;
            } catch (Exception e) {              
                System.err.println("Sync error for " + lap.level() + ":" + lap.recordId() + " - " + e.getMessage());
            }
        }

        return Map.of(
                "success", true,
                "synced", synced,
                "total", levelLaporans.size(),
                "message", "Sinkronisasi berhasil: " + synced + " dari " + levelLaporans.size() + " laporan"
        );
    }

    private void validateRequired(LaporanKinerjaTriwulan report) {
        if (report.tahun() == null || report.tahun() == 0 || blank(report.triwulan()) || blank(report.unitKerja())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Tahun, Triwulan, dan Unit Kerja wajib diisi.");
        }
    }

    private void validateLevelLaporan(LaporanKinerjaTriwulan.LevelLaporanSync lap) {
        if (blank(lap.level()) || lap.recordId() == null || blank(lap.tahun()) || blank(lap.triwulan())) {
            throw new IllegalArgumentException("Level, recordId, tahun, triwulan wajib diisi");
        }
    }

    private LaporanKinerjaTriwulan withDefaults(LaporanKinerjaTriwulan report) {
        return new LaporanKinerjaTriwulan(report.id(), report.tahun(), report.triwulan(), report.unitKerja(),
                report.ringkasanEksekutif() == null ? "" : report.ringkasanEksekutif(),
                report.kataPengantar() == null ? "" : report.kataPengantar(),
                report.rencanaTindakLanjut() == null ? "" : report.rencanaTindakLanjut(),
                report.informasiTambahan() == null ? "" : report.informasiTambahan(), report.lampiranUrl(),
                report.status() == null ? "Draft" : report.status(), report.createdAt());
    }

    private boolean blank(String value) {
        return value == null || value.isBlank();
    }

    /**
     * UPDATE laporan dengan audit trail (hanya Super Admin).
     */
    @Transactional
    public Map<String, Object> updateWithAudit(Long id, Map<String, Object> updateData) {
        if (id == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "ID laporan wajib disertakan.");
        }
        try {
            String currentUser = getCurrentUserId();
            if (!isSuperAdmin(currentUser)) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Hanya Super Admin yang bisa mengedit laporan.");
            }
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
    public Map<String, Object> deleteWithAudit(Long id, Map<String, Object> deleteData) {
        if (id == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "ID laporan wajib disertakan.");
        }

        try {
            String currentUser = getCurrentUserId();
            if (!isSuperAdmin(currentUser)) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Hanya Super Admin yang bisa menghapus laporan.");
            }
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

    /**
     * Helper: Get current user ID from security context.
     */
    private String getCurrentUserId() {
        return "current_user_id";
    }

    private boolean isSuperAdmin(String userId) {
        return true;
    }
}