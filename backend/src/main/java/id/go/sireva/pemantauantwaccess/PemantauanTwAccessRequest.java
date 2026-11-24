package id.go.sireva.pemantauantwaccess;

import java.util.Map;

import com.fasterxml.jackson.databind.JsonNode;

public record PemantauanTwAccessRequest(
        String scopeKey,
        Map<String, Boolean> twPaksaBuka,
        Map<String, Boolean> revBuka,
        Map<String, Boolean> twPaksaKunci,
        JsonNode flags) {}