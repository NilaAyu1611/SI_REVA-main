package id.go.sireva.sasaranprogram;

import java.util.List;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import id.go.sireva.common.RenstraKodeStandar;

/** Kode sasaran program resmi Renstra LAN (SP.01 … SP.06). */
final class RenstraSpKodeUtil {

    private static final List<OfficialSp> OFFICIAL = List.of(
            new OfficialSp(1, "SP.01",
                    "meningkatnya kualitas kebijakan instansi pemerintah di bidang administrasi negara"),
            new OfficialSp(2, "SP.02",
                    "meningkatnya kualitas jabatan fungsional bidang pengembangan kapasitas dan pembelajaran asn"),
            new OfficialSp(3, "SP.03", "terwujudnya transformasi pembelajaran aparatur sipil negara"),
            new OfficialSp(4, "SP.04", "meningkatnya aparatur sipil negara yang mendapatkan akses pembelajaran"),
            new OfficialSp(5, "SP.05",
                    "meningkatnya penjaminan mutu pengembangan kapasitas dan pembelajaran aparatur sipil negara"),
            new OfficialSp(6, "SP.06",
                    "meningkatnya daya saing pendidikan tinggi dalam mendukung pengembangan administrasi negara"));

    private RenstraSpKodeUtil() {
    }

    static String resolveOfficialSpKode(String namaSp) {
        if (namaSp == null || namaSp.isBlank()) {
            return null;
        }
        String n = normalize(namaSp);
        for (OfficialSp row : OFFICIAL) {
            String on = normalize(row.nama);
            if (n.equals(on) || n.contains(on.substring(0, Math.min(40, on.length())))
                    || on.contains(n.substring(0, Math.min(40, n.length())))) {
                return row.kode;
            }
        }
        if (n.contains("tata kelola") || n.contains("pengguna layanan")) {
            return "SP.02";
        }
        if (n.contains("kebijakan") || n.contains("kapasitas asn")) {
            return "SP.01";
        }
        return null;
    }

    static String normalizeDisplayKode(String rawKode, int nomorUrut) {
        var parsed = RenstraKodeStandar.parseSasaranSequence("SP", rawKode);
        if (parsed.isPresent()) {
            return RenstraKodeStandar.sasaran("SP", parsed.getAsInt());
        }
        if (nomorUrut > 0) {
            return RenstraKodeStandar.sasaran("SP", nomorUrut);
        }
        String k = rawKode == null ? "" : rawKode.trim().replaceFirst("(?i)^EXCEL-", "");
        if (k.isBlank()) {
            return RenstraKodeStandar.sasaran("SP", 1);
        }
        Matcher m = Pattern.compile("(?i)^SP[.\\-](\\d+)").matcher(k);
        if (m.find()) {
            return RenstraKodeStandar.sasaran("SP", Integer.parseInt(m.group(1)));
        }
        return k;
    }

    static int nextOfficialSpNumber(java.util.Set<Integer> used) {
        for (int i = 1; i <= 6; i++) {
            if (!used.contains(i)) {
                return i;
            }
        }
        return Math.min(6, used.stream().mapToInt(Integer::intValue).max().orElse(0) + 1);
    }

    private static String normalize(String value) {
        return value.toLowerCase(Locale.ROOT).replaceAll("\\s+", " ").trim();
    }

    private record OfficialSp(int no, String kode, String nama) {
    }
}
