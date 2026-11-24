package id.go.sireva.pemantauantwkalender;

import java.util.Map;

public record PemantauanTwKalenderRequest(int tahun, Map<String, TwWindowPayload> windows) {
    public record TwWindowPayload(
            int capaianBulanMulai,
            int capaianBulanAkhir,
            int pengisianBulanMulai,
            int pengisianHariMulai,
            int pengisianBulanAkhir,
            int pengisianHariAkhir) {
    }
}