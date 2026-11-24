package id.go.sireva.pemantauantwaccess;

import java.util.HashMap;
import java.util.Map;
import java.util.regex.Pattern;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class PemantauanTwAccessService {

    private static final Pattern SCOPE =
            Pattern.compile("^(strategis|program|kegiatan)-\\d{4}$");

    private final PemantauanTwAccessRepository repository;
    private final ObjectMapper objectMapper;

    public PemantauanTwAccessService(PemantauanTwAccessRepository repository, ObjectMapper objectMapper) {
        this.repository = repository;
        this.objectMapper = objectMapper;
    }

    public PemantauanTwAccessResponse find(String scopeKey) {
        validateScope(scopeKey);
        return repository.findByScope(scopeKey).orElseGet(() -> PemantauanTwAccessResponse.empty(scopeKey));
    }

    public PemantauanTwAccessResponse save(PemantauanTwAccessRequest request) {
        String scope = request.scopeKey();
        if (scope == null || scope.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "scopeKey wajib.");
        }
        validateScope(scope);

        ObjectNode flags = objectMapper.createObjectNode();
        if (request.flags() != null && !request.flags().isNull()) {
            flags = (ObjectNode) request.flags().deepCopy();
        } else {
            flags.set("twPaksaBuka", objectMapper.valueToTree(mapOrEmpty(request.twPaksaBuka())));
            flags.set("revBuka", objectMapper.valueToTree(mapOrEmpty(request.revBuka())));
            flags.set("twPaksaKunci", objectMapper.valueToTree(mapOrEmpty(request.twPaksaKunci())));
        }
        return repository.upsert(scope, flags);
    }

    private static Map<String, Boolean> mapOrEmpty(Map<String, Boolean> m) {
        return m == null ? new HashMap<>() : new HashMap<>(m);
    }

    private static void validateScope(String scopeKey) {
        if (!SCOPE.matcher(scopeKey).matches()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "scopeKey tidak valid (contoh: kegiatan-2026).");
        }
    }
}