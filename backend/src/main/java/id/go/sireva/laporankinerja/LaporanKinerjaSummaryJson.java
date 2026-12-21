package id.go.sireva.laporankinerja;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import id.go.sireva.laporankinerjatahunan.LaporanKinerjaTahunan;
import id.go.sireva.laporankinerjatriwulan.LaporanKinerjaTriwulan;

/** Ringkasan daftar laporan — mengekspos waktu terakhir disimpan sebagai savedAt (+ createdAt selaras). */
public final class LaporanKinerjaSummaryJson {
    private LaporanKinerjaSummaryJson() {
    }

    public static List<Map<String, Object>> triwulan(List<LaporanKinerjaTriwulan> rows) {
        return rows.stream().map(LaporanKinerjaSummaryJson::oneTriwulan).toList();
    }

    public static List<Map<String, Object>> tahunan(List<LaporanKinerjaTahunan> rows) {
        return rows.stream().map(LaporanKinerjaSummaryJson::oneTahunan).toList();
    }

    private static Map<String, Object> oneTriwulan(LaporanKinerjaTriwulan r) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", r.id());
        m.put("tahun", r.tahun());
        m.put("triwulan", r.triwulan());
        m.put("unitKerja", r.unitKerja());
        m.put("status", r.status());
        putSavedAt(m, r.createdAt());
        return m;
    }

    private static Map<String, Object> oneTahunan(LaporanKinerjaTahunan r) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", r.id());
        m.put("tahun", r.tahun());
        m.put("unitKerja", r.unitKerja());
        m.put("status", r.status());
        putSavedAt(m, r.createdAt());
        return m;
    }

    private static final ZoneId WIB = ZoneId.of("Asia/Jakarta");

    private static void putSavedAt(Map<String, Object> target, LocalDateTime savedAt) {
        if (savedAt == null) {
            return;
        }
        // String ISO — Map + LocalDateTime di JSON jadi objek {year, monthValue, …} dan tidak terbaca di UI.
        String iso = savedAt.atZone(WIB).format(DateTimeFormatter.ISO_OFFSET_DATE_TIME);
        target.put("savedAt", iso);
        target.put("createdAt", iso);
    }
}