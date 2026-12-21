package id.go.sireva.laporankinerjatahunan;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import id.go.sireva.auth.AuthUserResponse;
import id.go.sireva.laporankinerja.LaporanKinerjaNotificationService;
import id.go.sireva.periode.ActiveRenstraPolicy;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class LaporanKinerjaTahunanService {
    private final LaporanKinerjaTahunanRepository repository;
    private final ActiveRenstraPolicy activeRenstraPolicy;
    private final LaporanKinerjaNotificationService laporanNotifications;

    public LaporanKinerjaTahunanService(
            LaporanKinerjaTahunanRepository repository,
            ActiveRenstraPolicy activeRenstraPolicy,
            LaporanKinerjaNotificationService laporanNotifications) {
        this.repository = repository;
        this.activeRenstraPolicy = activeRenstraPolicy;
        this.laporanNotifications = laporanNotifications;
    }

    public Object find(Long id, Integer year, String unit) {
        if (id != null) {
            return repository.findById(id).stream().findFirst().orElse(null);
        }
        return findSummaryMaps(year, unit);
    }

    public List<Map<String, Object>> findSummaryMaps(Integer year, String unit) {
        return repository.findSummaryMaps(year, unit);
    }

    public java.util.List<LaporanKinerjaTahunan> findSummaries(Integer year, String unit) {
        return repository.findSummaries(year, unit);
    }

    public LaporanKinerjaTahunan requireReport(Long id) {
        if (id == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "ID laporan wajib disertakan.");
        }
        return repository.findById(id).stream().findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Laporan tidak ditemukan."));
    }

    @Transactional
    public Map<String, Object> save(LaporanKinerjaTahunan report, AuthUserResponse actor) {
        validateRequired(report);
        activeRenstraPolicy.assertYearWritable(report.tahun());
        List<LaporanKinerjaTahunan> existing =
                repository.findUnique(report.tahun(), report.unitKerja());
        LaporanKinerjaTahunan payload = withDefaults(report);
        if (!existing.isEmpty() && blank(payload.snapshotCapaian())) {
            payload = new LaporanKinerjaTahunan(
                    payload.id(),
                    payload.tahun(),
                    payload.unitKerja(),
                    payload.ringkasanEksekutif(),
                    payload.kataPengantar(),
                    payload.latarBelakang(),
                    payload.tugasFungsiStruktur(),
                    payload.kesimpulan(),
                    payload.langkahStrategis(),
                    payload.informasiTambahan(),
                    payload.lampiranUrl(),
                    payload.status(),
                    existing.get(0).snapshotCapaian(),
                    payload.createdAt());
        }
        List<LaporanKinerjaTahunan> saved = existing.isEmpty()
                ? repository.create(payload)
                : repository.update(existing.get(0).id(), payload);
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("success", true);
        response.put("action", existing.isEmpty() ? "insert" : "update");
        response.put("data", saved.isEmpty() ? null : saved.get(0));
        if (actor != null && report.tahun() != null && report.tahun() > 0) {
            laporanNotifications.notifyKelompokLeadersAfterUnitSave(
                    actor, report.unitKerja(), report.tahun(), null, true);
        }
        return response;
    }

    public Map<String, Object> delete(Long id) {
        if (id == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "ID wajib disertakan.");
        }
        repository.delete(id);
        return Map.of("success", true);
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
        var approved = new LaporanKinerjaTahunan(
                existing.id(),
                existing.tahun(),
                existing.unitKerja(),
                existing.ringkasanEksekutif(),
                existing.kataPengantar(),
                existing.latarBelakang(),
                existing.tugasFungsiStruktur(),
                existing.kesimpulan(),
                existing.langkahStrategis(),
                existing.informasiTambahan(),
                existing.lampiranUrl(),
                "Disetujui",
                existing.snapshotCapaian(),
                existing.createdAt());
        var updated = repository.update(id, approved);
        return Map.of(
                "success", true,
                "message", "Laporan tahunan disetujui.",
                "data", updated.isEmpty() ? Map.of() : updated.get(0));
    }

    private void validateRequired(LaporanKinerjaTahunan report) {
        if (report.tahun() == null || report.tahun() == 0 || blank(report.unitKerja())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tahun dan unit kerja wajib diisi.");
        }
    }

    private LaporanKinerjaTahunan withDefaults(LaporanKinerjaTahunan report) {
        return new LaporanKinerjaTahunan(
                report.id(),
                report.tahun(),
                report.unitKerja(),
                nz(report.ringkasanEksekutif()),
                nz(report.kataPengantar()),
                nz(report.latarBelakang()),
                nz(report.tugasFungsiStruktur()),
                nz(report.kesimpulan()),
                nz(report.langkahStrategis()),
                report.informasiTambahan(),
                report.lampiranUrl(),
                report.status() == null ? "Draft" : report.status(),
                report.snapshotCapaian(),
                report.createdAt());
    }

    private static String nz(String v) {
        return v == null ? "" : v;
    }

    private static boolean blank(String value) {
        return value == null || value.isBlank();
    }
}