package id.go.sireva.pemantauantwaccess;

import java.util.Map;

public record PemantauanTwAccessResponse(
        String scopeKey,
        Map<String, Boolean> twPaksaBuka,
        Map<String, Boolean> revBuka,
        Map<String, Boolean> twPaksaKunci) {

    public static PemantauanTwAccessResponse empty(String scopeKey) {
        return new PemantauanTwAccessResponse(scopeKey, Map.of(), Map.of(), Map.of());
    }
}