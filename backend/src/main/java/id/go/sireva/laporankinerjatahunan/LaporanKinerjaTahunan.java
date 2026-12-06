package id.go.sireva.laporankinerjatahunan;

import java.time.LocalDateTime;

public record LaporanKinerjaTahunan(
        Long id,
        Integer tahun,
        String unitKerja,
        String ringkasanEksekutif,
        String kataPengantar,
        String latarBelakang,
        String tugasFungsiStruktur,
        String kesimpulan,
        String langkahStrategis,
        String informasiTambahan,
        String lampiranUrl,
        String status,
        String snapshotCapaian,
        LocalDateTime createdAt) {
}