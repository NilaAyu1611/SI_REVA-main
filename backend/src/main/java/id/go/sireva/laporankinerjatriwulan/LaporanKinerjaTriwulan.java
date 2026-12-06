package id.go.sireva.laporankinerjatriwulan;

import java.time.LocalDateTime;
import java.util.List;

public record LaporanKinerjaTriwulan(
        Long id,
        Integer tahun,
        String triwulan,
        String unitKerja,
        String ringkasanEksekutif,
        String kataPengantar,
        String rencanaTindakLanjut,
        String informasiTambahan,
        String lampiranUrl,
        String status,
        String snapshotCapaian,
        LocalDateTime createdAt
) {
    public record CapaianLine(String id, String uraian, String capaian) {}

    public record LevelLaporanSync(
            String level,
            String recordId,
            String tahun,
            String triwulan,
            String unitKerja,
            Number targetPkDisetujui,
            Number realisasi,
            String linkReferensi,
            String analisa,
            String analisaPencapaian,
            String analisaPermasalahan,
            String rencanaTindakLanjut,
            List<String> analisisCapaianKinerja,
            Number usulanTargetTahunDepan,
            String usulanTargetAlasan,
            List<CapaianLine> capaianAksi,
            String status,
            String catatanVerifikator,
            String updatedAt,
            Number targetRenstra,
            String kodeIndikator,
            String namaIndikator
    ) {}
}