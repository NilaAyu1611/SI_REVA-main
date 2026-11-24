package id.go.sireva.pemantauantwkalender;

import java.util.Map;

public record PemantauanTwKalenderResponse(int tahun, Map<String, PemantauanTwKalenderRequest.TwWindowPayload> windows) {
}