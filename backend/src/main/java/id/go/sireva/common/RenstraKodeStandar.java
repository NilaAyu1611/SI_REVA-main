package id.go.sireva.common;

import java.util.Locale;
import java.util.OptionalInt;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public final class RenstraKodeStandar {

    private static final Pattern VISI_DOT = Pattern.compile("^V\\.(\\d+)$", Pattern.CASE_INSENSITIVE);
    private static final Pattern VISI_LEGACY = Pattern.compile("^V-(\\d+)$", Pattern.CASE_INSENSITIVE);
    private static final Pattern TUJUAN_DOT = Pattern.compile("^T\\.(\\d+)$", Pattern.CASE_INSENSITIVE);
    private static final Pattern TUJUAN_LEGACY = Pattern.compile("^T-(\\d+)$", Pattern.CASE_INSENSITIVE);
    private static final Pattern SASARAN_ONLY = Pattern.compile("^(SS|SP|SK)[.\\-](\\d+)$", Pattern.CASE_INSENSITIVE);
    private static final Pattern SASARAN_IND = Pattern.compile("^(SS|SP|SK)[.\\-](\\d+)\\.(\\d+)$",
            Pattern.CASE_INSENSITIVE);
    private static final Pattern MISI = Pattern.compile("^V[.\\-](\\d+)\\.(\\d+)$", Pattern.CASE_INSENSITIVE);

    private RenstraKodeStandar() {
    }

    public static String pad2(int n) {
        int v = Math.max(1, n);
        return String.format(Locale.ROOT, "%02d", v);
    }

    public static String visi(int sequence) {
        return "V." + pad2(sequence);
    }

    public static String misi(int visiSequence, int misiSequence) {
        return "V." + pad2(visiSequence) + "." + pad2(misiSequence);
    }

    public static String tujuan(int sequence) {
        return "T." + pad2(sequence);
    }

    public static String sasaran(String level, int sequence) {
        return level.toUpperCase(Locale.ROOT) + "." + pad2(sequence);
    }

    public static String indikator(String level, int sasaranSequence, int indikatorSequence) {
        return level.toUpperCase(Locale.ROOT) + "." + pad2(sasaranSequence) + "." + pad2(indikatorSequence);
    }

    public static OptionalInt parseVisiSequence(String kode) {
        if (kode == null || kode.isBlank()) {
            return OptionalInt.empty();
        }
        String t = kode.trim();
        Matcher m = VISI_DOT.matcher(t);
        if (m.matches()) {
            return OptionalInt.of(Integer.parseInt(m.group(1)));
        }
        m = VISI_LEGACY.matcher(t);
        if (m.matches()) {
            return OptionalInt.of(Integer.parseInt(m.group(1)));
        }
        return OptionalInt.empty();
    }

    public static OptionalInt parseTujuanSequence(String kode) {
        if (kode == null || kode.isBlank()) {
            return OptionalInt.empty();
        }
        String t = kode.trim();
        Matcher m = TUJUAN_DOT.matcher(t);
        if (m.matches()) {
            return OptionalInt.of(Integer.parseInt(m.group(1)));
        }
        m = TUJUAN_LEGACY.matcher(t);
        if (m.matches()) {
            return OptionalInt.of(Integer.parseInt(m.group(1)));
        }
        return OptionalInt.empty();
    }

    public static OptionalInt parseSasaranSequence(String level, String kode) {
        if (kode == null || kode.isBlank()) {
            return OptionalInt.empty();
        }
        String want = level.toUpperCase(Locale.ROOT);
        String t = kode.trim();
        Matcher ind = SASARAN_IND.matcher(t);
        if (ind.matches() && ind.group(1).equalsIgnoreCase(want)) {
            return OptionalInt.of(Integer.parseInt(ind.group(2)));
        }
        Matcher only = SASARAN_ONLY.matcher(t);
        if (only.matches() && only.group(1).equalsIgnoreCase(want)) {
            return OptionalInt.of(Integer.parseInt(only.group(2)));
        }
        return OptionalInt.empty();
    }

    public static OptionalInt parseMisiSuffix(String kode, int visiSequence) {
        if (kode == null || kode.isBlank()) {
            return OptionalInt.empty();
        }
        Matcher m = MISI.matcher(kode.trim());
        if (!m.matches()) {
            return OptionalInt.empty();
        }
        int visi = Integer.parseInt(m.group(1));
        if (visi != visiSequence) {
            return OptionalInt.empty();
        }
        return OptionalInt.of(Integer.parseInt(m.group(2)));
    }

    public static String normalizeSasaran(String level, String raw, int fallbackSequence) {
        var parsed = parseSasaranSequence(level, raw);
        if (parsed.isPresent()) {
            return sasaran(level, parsed.getAsInt());
        }
        if (fallbackSequence > 0) {
            return sasaran(level, fallbackSequence);
        }
        return raw == null ? "" : raw.trim();
    }

    public static String normalizeVisi(String raw, int fallbackSequence) {
        var parsed = parseVisiSequence(raw);
        if (parsed.isPresent()) {
            return visi(parsed.getAsInt());
        }
        return visi(fallbackSequence);
    }

    public static String normalizeTujuan(String raw, int fallbackSequence) {
        var parsed = parseTujuanSequence(raw);
        if (parsed.isPresent()) {
            return tujuan(parsed.getAsInt());
        }
        return tujuan(fallbackSequence);
    }

    public static String normalizeMisi(String raw, int visiSequence, int misiSequence) {
        if (raw != null && !raw.isBlank()) {
            Matcher m = MISI.matcher(raw.trim());
            if (m.matches()) {
                return misi(Integer.parseInt(m.group(1)), Integer.parseInt(m.group(2)));
            }
            var suffix = parseMisiSuffix(raw, visiSequence);
            if (suffix.isPresent()) {
                return misi(visiSequence, suffix.getAsInt());
            }
        }
        return misi(visiSequence, misiSequence);
    }

    public static OptionalInt parseIndikatorSuffix(String level, String kode, int sasaranSequence) {
        if (kode == null || kode.isBlank()) {
            return OptionalInt.empty();
        }
        String want = level.toUpperCase(Locale.ROOT);
        Matcher m = SASARAN_IND.matcher(kode.trim());
        if (!m.matches() || !m.group(1).equalsIgnoreCase(want)) {
            return OptionalInt.empty();
        }
        int sasaran = Integer.parseInt(m.group(2));
        if (sasaran != sasaranSequence) {
            return OptionalInt.empty();
        }
        return OptionalInt.of(Integer.parseInt(m.group(3)));
    }
}
