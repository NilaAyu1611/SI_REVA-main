package id.go.sireva.indikatorstrategis;

import java.util.OptionalInt;

import id.go.sireva.common.RenstraKodeStandar;

public final class SasaranStrategisIndikatorCodeHelper {

    private SasaranStrategisIndikatorCodeHelper() {
    }

    public static OptionalInt parseSsSasaranSequence(String kodeSs) {
        return RenstraKodeStandar.parseSasaranSequence("SS", kodeSs);
    }

    public static OptionalInt parseIndikatorSuffix(String kode, int ssSequence) {
        var hierarchical = RenstraKodeStandar.parseIndikatorSuffix("SS", kode, ssSequence);
        if (hierarchical.isPresent()) {
            return hierarchical;
        }
        Integer legacy = IndikatorStrategisRepository.parseIkssSequenceFromDbKode(kode);
        return legacy == null ? OptionalInt.empty() : OptionalInt.of(legacy);
    }

    public static String indikatorKode(int ssSequence, int indikatorSuffix) {
        return RenstraKodeStandar.indikator("SS", ssSequence, indikatorSuffix);
    }

    public static String normalizeSatuan(String nama, String satuan) {
        String combined = ((satuan == null ? "" : satuan) + " " + (nama == null ? "" : nama)).toLowerCase();
        if (combined.contains("persentase") || combined.contains("prosentase") || combined.contains("percent")
                || combined.indexOf('%') >= 0) {
            return "PRESENTASE";
        }
        return "NILAI";
    }
}
