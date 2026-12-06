package id.go.sireva.kinerjalevellaporan;

import java.util.ArrayList;
import java.util.List;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import id.go.sireva.laporankinerjatriwulan.LaporanKinerjaTriwulan;

/**
 * Upload lama sering hanya kirim realisasi — jangan timpa payload isi lengkap di DB.
 */
final class KinerjaLevelLaporanPayloadMerge {
    private static final ObjectMapper JSON = new ObjectMapper();

    private KinerjaLevelLaporanPayloadMerge() {
    }

    static LaporanKinerjaTriwulan.LevelLaporanSync merge(
            String existingPayloadJson,
            LaporanKinerjaTriwulan.LevelLaporanSync incoming) {
        if (existingPayloadJson == null || existingPayloadJson.isBlank()) {
            return incoming;
        }
        try {
            JsonNode prev = JSON.readTree(existingPayloadJson);
            LaporanKinerjaTriwulan.LevelLaporanSync prevLap = JSON.treeToValue(prev, LaporanKinerjaTriwulan.LevelLaporanSync.class);
            return mergeRecords(prevLap, incoming);
        } catch (Exception e) {
            return incoming;
        }
    }

    private static LaporanKinerjaTriwulan.LevelLaporanSync mergeRecords(
            LaporanKinerjaTriwulan.LevelLaporanSync prev,
            LaporanKinerjaTriwulan.LevelLaporanSync next) {
        if (prev == null) {
            return next;
        }
        if ("proposed".equalsIgnoreCase(next.status())
                && !"proposed".equalsIgnoreCase(prev.status())
                && completeSubmission(next)) {
            return next;
        }
        if (richness(next) >= richness(prev)) {
            return enrichFromPrev(next, prev);
        }
        return enrichFromPrev(prev, next);
    }

  private static LaporanKinerjaTriwulan.LevelLaporanSync enrichFromPrev(
          LaporanKinerjaTriwulan.LevelLaporanSync base,
          LaporanKinerjaTriwulan.LevelLaporanSync filler) {
    return new LaporanKinerjaTriwulan.LevelLaporanSync(
            base.level(),
            base.recordId(),
            base.tahun(),
            base.triwulan(),
            base.unitKerja(),
            coalesceNum(base.targetPkDisetujui(), filler.targetPkDisetujui()),
            coalesceNum(base.realisasi(), filler.realisasi()),
            coalesceStr(base.linkReferensi(), filler.linkReferensi()),
            coalesceStr(base.analisa(), filler.analisa()),
            coalesceStr(base.analisaPencapaian(), filler.analisaPencapaian()),
            coalesceStr(base.analisaPermasalahan(), filler.analisaPermasalahan()),
            coalesceStr(base.rencanaTindakLanjut(), filler.rencanaTindakLanjut()),
            mergeAnalisis(base.analisisCapaianKinerja(), filler.analisisCapaianKinerja()),
            coalesceNum(base.usulanTargetTahunDepan(), filler.usulanTargetTahunDepan()),
            coalesceStr(base.usulanTargetAlasan(), filler.usulanTargetAlasan()),
            mergeCapaianAksi(base.capaianAksi(), filler.capaianAksi()),
            coalesceStr(base.status(), filler.status()),
            coalesceStr(base.catatanVerifikator(), filler.catatanVerifikator()),
            coalesceStr(base.updatedAt(), filler.updatedAt()),
            coalesceNum(base.targetRenstra(), filler.targetRenstra()),
            coalesceStr(base.kodeIndikator(), filler.kodeIndikator()),
            coalesceStr(base.namaIndikator(), filler.namaIndikator()));
  }

    private static boolean completeSubmission(LaporanKinerjaTriwulan.LevelLaporanSync lap) {
        if (lap.realisasi() == null || !nonBlank(lap.linkReferensi())) {
            return false;
        }
        if ("IV".equalsIgnoreCase(lap.triwulan()) || "4".equals(lap.triwulan())) {
            return lap.analisisCapaianKinerja() != null
                    && lap.analisisCapaianKinerja().size() == 7
                    && lap.analisisCapaianKinerja().stream().allMatch(KinerjaLevelLaporanPayloadMerge::nonBlank)
                    && lap.usulanTargetTahunDepan() != null
                    && nonBlank(lap.usulanTargetAlasan());
        }
        return nonBlank(lap.analisaPencapaian())
                && nonBlank(lap.analisaPermasalahan())
                && nonBlank(lap.rencanaTindakLanjut());
    }

    private static int richness(LaporanKinerjaTriwulan.LevelLaporanSync lap) {
        int s = 0;
        if (lap.realisasi() != null) {
            s += 2;
        }
        if (lap.capaianAksi() != null) {
            for (var line : lap.capaianAksi()) {
                if (line != null && nonBlank(line.capaian())) {
                    s += 8;
                }
            }
        }
        if (lap.analisisCapaianKinerja() != null) {
            for (String t : lap.analisisCapaianKinerja()) {
                if (nonBlank(t)) {
                    s += 6;
                }
            }
        }
        if (nonBlank(lap.analisaPencapaian())) {
            s += 3;
        }
        if (nonBlank(lap.usulanTargetTahunDepan() != null ? lap.usulanTargetTahunDepan().toString() : null)) {
            s += 2;
        }
        return s;
    }

    private static List<String> mergeAnalisis(List<String> a, List<String> b) {
        int n = Math.max(size(a), size(b));
        if (n == 0) {
            return a != null ? a : b;
        }
        List<String> out = new ArrayList<>(n);
        for (int i = 0; i < n; i++) {
            String av = get(a, i);
            String bv = get(b, i);
            out.add(nonBlank(av) ? av : bv);
        }
        return out;
    }

    private static List<LaporanKinerjaTriwulan.CapaianLine> mergeCapaianAksi(
            List<LaporanKinerjaTriwulan.CapaianLine> a,
            List<LaporanKinerjaTriwulan.CapaianLine> b) {
        if (a == null || a.isEmpty()) {
            return b;
        }
        if (b == null || b.isEmpty()) {
            return a;
        }
        if (scoreCapaian(b) > scoreCapaian(a)) {
            return b;
        }
        return a;
    }

    private static int scoreCapaian(List<LaporanKinerjaTriwulan.CapaianLine> lines) {
        if (lines == null) {
            return 0;
        }
        int s = 0;
        for (var line : lines) {
            if (line != null && nonBlank(line.capaian())) {
                s++;
            }
        }
        return s;
    }

    private static int size(List<String> list) {
        return list == null ? 0 : list.size();
    }

    private static String get(List<String> list, int i) {
        if (list == null || i >= list.size()) {
            return "";
        }
        String v = list.get(i);
        return v == null ? "" : v;
    }

    private static String coalesceStr(String a, String b) {
        return nonBlank(a) ? a : (b == null ? "" : b);
    }

    private static Number coalesceNum(Number a, Number b) {
        return a != null ? a : b;
    }

    private static boolean nonBlank(String s) {
        return s != null && !s.isBlank();
    }
}