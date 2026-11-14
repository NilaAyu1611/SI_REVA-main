package id.go.sireva.unitkerja;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class UnitKerjaService {
    private final UnitKerjaRepository repository;

    public UnitKerjaService(UnitKerjaRepository repository) {
        this.repository = repository;
    }

    public List<UnitKerja> findAll() {
        Map<String, UnitKerja> uniqueByKey = new LinkedHashMap<>();
        for (UnitKerja unit : repository.findAll()) {
            String key = unit.kode() != null && !unit.kode().isBlank()
                    ? "k:" + unit.kode()
                    : "n:" + normalizeName(unit.nama());
            UnitKerja existing = uniqueByKey.get(key);
            if (existing == null || preferUnit(unit, existing)) {
                uniqueByKey.put(key, unit);
            }
        }
        List<UnitKerja> units = new ArrayList<>(uniqueByKey.values());
        units.sort(this::compareOrganizationally);
        return units;
    }

    private static String normalizeName(String nama) {
        return nama == null ? "" : nama.trim().toLowerCase();
    }

    private static boolean preferUnit(UnitKerja candidate, UnitKerja current) {
        if (candidate.kode() != null && current.kode() == null) {
            return true;
        }
        if (candidate.level() != null && current.level() == null) {
            return true;
        }
        return candidate.id() != null && current.id() != null && candidate.id() < current.id();
    }

    private int compareOrganizationally(UnitKerja left, UnitKerja right) {
        int leftLevel = left.level() == null ? 99 : left.level();
        int rightLevel = right.level() == null ? 99 : right.level();
        if (leftLevel != rightLevel) {
            return Integer.compare(leftLevel, rightLevel);
        }
        Integer leftParent = left.parentId();
        Integer rightParent = right.parentId();
        if (leftParent != null && rightParent != null && !leftParent.equals(rightParent)) {
            return leftParent.compareTo(rightParent);
        }
        if (leftParent == null && rightParent != null) {
            return -1;
        }
        if (leftParent != null && rightParent == null) {
            return 1;
        }
        return normalizeName(left.nama()).compareTo(normalizeName(right.nama()));
    }

    public UnitKerja findById(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Unit kerja tidak ditemukan."));
    }

    public UnitKerja save(SaveUnitKerjaRequest request) {
        if (request.nama() == null || request.nama().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Field \"nama\" wajib diisi.");
        }
        validateHierarchy(request.id(), request.level(), request.parentId());

        var saved = request.id() == null
                ? repository.create(request)
                : repository.update(request.id(), request);
        return saved.orElseThrow(
                () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Unit kerja tidak ditemukan."));
    }

    public UnitKerja update(Long id, JsonNode body) {
        if (body.has("nama") && (!body.get("nama").isTextual() || body.get("nama").asText().isBlank())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Field \"nama\" tidak boleh kosong.");
        }
        validateInteger(body, "level");
        validateInteger(body, "parentId");

        UnitKerja current = findById(id);
        Integer level = body.has("level")
                ? (body.get("level").isNull() ? null : body.get("level").intValue())
                : current.level();
        Integer parentId = body.has("parentId")
                ? (body.get("parentId").isNull() ? null : body.get("parentId").intValue())
                : current.parentId();
        validateHierarchy(id, level, parentId);

        return repository.updatePartial(id, body)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Unit kerja tidak ditemukan."));
    }

    public UnitKerja delete(Long id) {
        UnitKerja unit = findById(id);
        if (unit.kode() != null && "LAN".equalsIgnoreCase(unit.kode())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Lembaga Administrasi Negara (unit puncak) tidak dapat dihapus.");
        }
        if (repository.countChildren(id) > 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Unit masih memiliki unit di bawahnya. Ubah induk unit anak terlebih dahulu atau hapus unit anak.");
        }
        int userRefs = repository.countUserReferences(id);
        int roleRefs = repository.countRoleAssignmentReferences(id);
        if (userRefs > 0 || roleRefs > 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Unit masih dipakai oleh " + userRefs + " user (dan " + roleRefs
                            + " penugasan peran). Pindahkan user ke unit canonical terlebih dahulu.");
        }
        return repository.deleteById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Unit kerja tidak ditemukan."));
    }

    public List<OrgNode> organizationTree() {
        List<UnitKerja> units = repository.findAllForOrganization();
        Map<Long, OrgNode> nodes = new LinkedHashMap<>();
        for (UnitKerja unit : units) {
            nodes.put(unit.id(), new OrgNode(unit.id(), unit.nama(), unit.level(), unit.parentId(), new ArrayList<>()));
        }

        List<OrgNode> roots = new ArrayList<>();
        for (OrgNode node : nodes.values()) {
            Long parentId = node.parentId() == null ? null : node.parentId().longValue();
            if (parentId != null && nodes.containsKey(parentId) && !parentId.equals(node.id())) {
                nodes.get(parentId).children().add(node);
            } else {
                roots.add(node);
            }
        }
        return roots;
    }

    private void validateInteger(JsonNode body, String field) {
        JsonNode value = body.get(field);
        if (value != null && !value.isNull() && !value.canConvertToInt()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Field \"" + field + "\" harus berupa angka.");
        }
    }

    private void validateHierarchy(Long unitId, Integer level, Integer parentId) {
        if (level != null && (level < 0 || level > 2)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Level unit hanya boleh 0 (LAN), 1 (Eselon I), atau 2 (Eselon II).");
        }
        if (level != null && level == 0 && parentId != null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Unit level 0 (LAN) tidak boleh memiliki unit induk.");
        }
        if (parentId == null) {
            return;
        }
        if (unitId != null && unitId.longValue() == parentId.longValue()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unit induk tidak boleh sama dengan unit itu sendiri.");
        }
        UnitKerja parent = repository.findById(parentId.longValue())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unit induk tidak ditemukan."));
        if (level == null) {
            return;
        }
        if (parent.level() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Unit induk belum memiliki level. Lengkapi level induk terlebih dahulu.");
        }
        if (parent.level() >= level) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Unit induk harus satu tingkat di atas unit ini. "
                            + "Contoh: Eselon II (level 2) induknya Eselon I (level 1) atau LAN (level 0), bukan Direktorat selevel.");
        }
    }

    public record OrgNode(Long id, String nama, Integer level, Integer parentId, List<OrgNode> children) {}
}