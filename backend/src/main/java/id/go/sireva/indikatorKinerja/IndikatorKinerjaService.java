package id.go.sireva.indikatorKinerja;

import java.util.List;
import java.util.Map;

import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class IndikatorKinerjaService {
    private final IndikatorKinerjaRepository repository;

    public IndikatorKinerjaService(IndikatorKinerjaRepository repository) {
        this.repository = repository;
    }

    public Object find(Long id, Integer skId) {
        if (id != null) {
            return repository.findActiveById(id)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Data tidak ditemukan"));
        }
        return repository.findAll(skId);
    }

    @Transactional
    public Map<String, Object> create(JsonNode body) {
        if (!body.hasNonNull("sk_id") || !body.path("sk_id").canConvertToInt()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "sk_id wajib diisi");
        }
        if (!body.hasNonNull("nama_iku") || body.path("nama_iku").asText().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "nama_iku wajib diisi");
        }
        if (body.hasNonNull("kode_iku") || body.hasNonNull("nomor_urut") || body.hasNonNull("kodeIku")
                || body.hasNonNull("nomorUrut")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Kode and nomor_urut tidak boleh dikirim dari frontend");
        }

        int skId = body.path("sk_id").asInt();
        String parentCode = repository.lockParentCode(skId);
        if (parentCode == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Parent Sasaran Kegiatan tidak ditemukan");
        }
        String sumber = resolveSumber(body);
        String namaIku = body.path("nama_iku").asText();
        String satuan = nullableText(body, "satuan");
        IndikatorKinerja created;
        if ("usulan_unit".equals(sumber)) {
            var recycledId = repository.findRecyclableUsulanUnitId(skId);
            if (recycledId.isPresent()) {
                created = repository.reactivateUsulanUnit(recycledId.get(), namaIku, satuan)
                        .orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT,
                                "Slot indikator usulan tidak dapat dipakai ulang."));
            } else {
                int nextOrder = repository.findMaxOrder(skId) + 1;
                int skSeq = id.go.sireva.common.RenstraKodeStandar.parseSasaranSequence("SK", parentCode).orElse(1);
                String generatedCode = id.go.sireva.common.RenstraKodeStandar.indikator("SK", skSeq, nextOrder);
                created = repository.create(skId, nextOrder, generatedCode, namaIku, satuan,
                        nullableText(body, "target"), nullableText(body, "realisasi"), sumber);
            }
        } else {
            int nextOrder = repository.findMaxOrder(skId) + 1;
            int skSeq = id.go.sireva.common.RenstraKodeStandar.parseSasaranSequence("SK", parentCode).orElse(1);
            String generatedCode = id.go.sireva.common.RenstraKodeStandar.indikator("SK", skSeq, nextOrder);
            created = repository.create(skId, nextOrder, generatedCode, namaIku, satuan,
                    nullableText(body, "target"), nullableText(body, "realisasi"), sumber);
        }

        return Map.of("success", true, "message", "Data berhasil ditambahkan",
                "data", Map.of("id", created.id(), "kode", created.kodeIku(), "nama", created.namaIku()));
    }

    @Transactional
    public Map<String, Object> update(Long id, JsonNode body) {
        if (body.hasNonNull("kode_iku") || body.hasNonNull("nomor_urut") || body.hasNonNull("kodeIku")
                || body.hasNonNull("nomorUrut") || body.hasNonNull("sk_id") || body.hasNonNull("skId")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Kode, nomor_urut, dan sk_id tidak boleh diubah");
        }
        validateBoolean(body, "is_active");
        JsonNode targets = body.get("targets");
        if (targets != null && !targets.isNull() && !targets.isObject()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "targets harus berupa object");
        }
        if (body.size() <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tidak ada field yang diperbarui.");
        }

        if (targets != null && targets.isObject()) {
            targets.fields().forEachRemaining(entry -> {
                int year;
                try {
                    year = Integer.parseInt(entry.getKey());
                } catch (NumberFormatException exception) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tahun target tidak valid");
                }
                repository.upsertTarget(id, year, entry.getValue().isNull() ? null : entry.getValue().asText());
            });
        }

        IndikatorKinerja updated = repository.update(id, body)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Data tidak ditemukan"));
        return Map.of("success", true, "message", "Data berhasil diperbarui",
                "data", Map.of("id", updated.id(), "kode", updated.kodeIku(), "nama", updated.namaIku()));
    }

    @Transactional
    public Map<String, Object> delete(Long id) {
        IndikatorKinerja row = repository.findActiveById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Data tidak ditemukan"));
        String sumber = row.sumber() == null ? "renstra" : row.sumber();
        if (!"usulan_unit".equals(sumber) || repository.hasKegiatanRenstraTargets(id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Indikator Renstra tidak dapat dihapus. Keluarkan hanya usulan perencanaan (hapus dari daftar unit).");
        }
        if (!repository.softDelete(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Data tidak ditemukan");
        }
        return Map.of("success", true, "message", "Data berhasil dihapus");
    }

    /**
     * Hapus indikator usulan unit yang terlanjur masuk master sebelum verifikator setuju.
     * Indikator Renstra tidak disentuh (mengembalikan false).
     */
    @Transactional
    public boolean tryDeletePrematureUsulanUnit(long id) {
        IndikatorKinerja row = repository.findActiveById(id).orElse(null);
        if (row == null) {
            return false;
        }
        String sumber = row.sumber() == null ? "renstra" : row.sumber();
        if (!"usulan_unit".equals(sumber) || repository.hasKegiatanRenstraTargets(id)) {
            return false;
        }
        return repository.softDelete(id);
    }

    /** Materialisasi indikator usulan unit setelah verifikator menyetujui PK. */
    @Transactional
    public IndikatorKinerja createUsulanUnitApproved(int skId, String namaIku, String satuan) {
        if (namaIku == null || namaIku.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "nama_iku wajib diisi");
        }
        String parentCode = repository.lockParentCode(skId);
        if (parentCode == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Parent Sasaran Kegiatan tidak ditemukan");
        }
        String nama = namaIku.trim();
        String sat = satuan == null || satuan.isBlank() ? null : satuan.trim();
        IndikatorKinerja created;
        var recycledId = repository.findRecyclableUsulanUnitId(skId);
        if (recycledId.isPresent()) {
            created = repository.reactivateUsulanUnit(recycledId.get(), nama, sat)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT,
                            "Slot indikator usulan tidak dapat dipakai ulang."));
        } else {
            int nextOrder = repository.findMaxOrder(skId) + 1;
            int skSeq = id.go.sireva.common.RenstraKodeStandar.parseSasaranSequence("SK", parentCode).orElse(1);
            String generatedCode = id.go.sireva.common.RenstraKodeStandar.indikator("SK", skSeq, nextOrder);
            created = repository.create(skId, nextOrder, generatedCode, nama, sat, null, null, "usulan_unit");
        }
        return created;
    }

    private static String resolveSumber(JsonNode body) {
        if (body.hasNonNull("sumber")) {
            String s = body.path("sumber").asText().trim();
            if ("usulan_unit".equals(s)) {
                return "usulan_unit";
            }
        }
        return "renstra";
    }

    private String nullableText(JsonNode body, String field) {
        JsonNode value = body.get(field);
        return value == null || value.isNull() ? null : value.asText();
    }

    private void validateBoolean(JsonNode body, String field) {
        JsonNode value = body.get(field);
        if (value != null && !value.isNull() && !value.isBoolean()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, field + " harus berupa boolean");
        }
    }
}