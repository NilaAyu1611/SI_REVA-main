package id.go.sireva.indikatorprogram;

import java.util.OptionalInt;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import id.go.sireva.common.RenstraKodeStandar;

public final class SasaranProgramIndikatorCodeHelper {
    private static final Pattern LEGACY_IKSP = Pattern.compile("^IKSP-?(\\d+)$", Pattern.CASE_INSENSITIVE);

    private SasaranProgramIndikatorCodeHelper() {
    }

    public static OptionalInt parseSpSasaranSequence(String kodeSp) {
        return RenstraKodeStandar.parseSasaranSequence("SP", kodeSp);
    }

    public static OptionalInt parseIndikatorSuffix(String kode, int spSequence) {
        var hierarchical = RenstraKodeStandar.parseIndikatorSuffix("SP", kode, spSequence);
        if (hierarchical.isPresent()) {
            return hierarchical;
        }
        if (kode == null || kode.isBlank()) {
            return OptionalInt.empty();
        }
        Matcher legacy = LEGACY_IKSP.matcher(kode.trim());
        if (legacy.matches()) {
            return OptionalInt.of(Integer.parseInt(legacy.group(1)));
        }
        return OptionalInt.empty();
    }

    public static String indikatorKode(int spSequence, int indikatorSuffix) {
        return RenstraKodeStandar.indikator("SP", spSequence, indikatorSuffix);
    }
}
