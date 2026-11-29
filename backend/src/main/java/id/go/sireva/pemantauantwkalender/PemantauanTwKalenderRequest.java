package id.go.sireva.pemantauantwkalender;

import java.util.Map;

public record PemantauanTwKalenderRequest(int tahun, Map<String, TwWindowPayload> windows) {
    public record TwWindowPayload(
            Integer capaianBulanMulai,
            Integer capaianBulanAkhir,
            String pengisianMulai,
            String pengisianAkhir,
            String revisiAkhir) {
    }
}