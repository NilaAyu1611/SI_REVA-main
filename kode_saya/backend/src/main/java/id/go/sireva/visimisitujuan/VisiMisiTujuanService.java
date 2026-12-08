package id.go.sireva.visimisitujuan;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import id.go.sireva.common.RenstraKodeStandar;

@Service
public class VisiMisiTujuanService {
    private final VisiRepository visiRepository;
    private final MisiRepository misiRepository;
    private final TujuanRepository tujuanRepository;

    public VisiMisiTujuanService(VisiRepository visiRepository, MisiRepository misiRepository,
            TujuanRepository tujuanRepository) {
        this.visiRepository = visiRepository;
        this.misiRepository = misiRepository;
        this.tujuanRepository = tujuanRepository;
    }

    public List<Visi> findVisi(Long id) {
        return visiRepository.find(id).stream().map(this::withNormalizedVisiKode).toList();
    }

    public List<Visi> saveVisi(VisiRequest request) {
        if (request.visiText() == null || request.visiText().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "visiText wajib diisi.");
        }
        if (request.id() == null && request.periodeId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "periodeId wajib — pilih periode Renstra di header sebelum menambah visi.");
        }
        VisiRequest normalized = normalizeVisiRequest(request);
        return visiRepository.save(normalized);
    }

    public void deleteVisi(Long id) {
        requireId(id);
        visiRepository.delete(id);
    }

    public List<Misi> findMisi(Long id) {
        return misiRepository.find(id).stream().map(this::withNormalizedMisiKode).toList();
    }

    public List<Misi> saveMisi(MisiRequest request) {
        if (request.misiText() == null || request.misiText().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "misiText wajib diisi.");
        }
        if (request.visiId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "visiId wajib dipilih.");
        }
        MisiRequest normalized = normalizeMisiRequest(request);
        return misiRepository.save(normalized);
    }

    public List<Misi> deleteMisi(Long id) {
        requireId(id);
        return misiRepository.delete(id);
    }

    public List<Tujuan> findTujuan(Long id) {
        return tujuanRepository.find(id).stream().map(this::withNormalizedTujuanKode).toList();
    }

    public List<Tujuan> saveTujuan(TujuanRequest request) {
        if (request.tujuanText() == null || request.tujuanText().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "tujuanText wajib diisi.");
        }
        if (request.misiId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "misiId wajib dipilih.");
        }
        TujuanRequest normalized = normalizeTujuanRequest(request);
        return tujuanRepository.save(normalized);
    }

    public List<Tujuan> deleteTujuan(Long id) {
        requireId(id);
        return tujuanRepository.delete(id);
    }

    private void requireId(Long id) {
        if (id == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "ID is required");
        }
    }

    private VisiRequest normalizeVisiRequest(VisiRequest request) {
        Integer periodeId = request.periodeId();
        if (request.id() != null && periodeId == null) {
            periodeId = visiRepository.find(request.id()).stream()
                    .findFirst()
                    .map(Visi::periodeId)
                    .orElse(null);
        }
        int fallback = request.id() == null
                ? visiRepository.nextVisiSequenceForPeriode(periodeId)
                : visiRepository.sequenceForVisiInPeriode(request.id(), periodeId);
        final String kode;
        if (request.id() == null) {
            kode = RenstraKodeStandar.normalizeVisi(null, fallback);
        } else {
            String existing = request.kode();
            if (VisiMisiTujuanCodeHelper.isBlank(existing)) {
                existing = visiRepository.find(request.id()).stream()
                        .findFirst()
                        .map(Visi::kode)
                        .filter(k -> !VisiMisiTujuanCodeHelper.isBlank(k))
                        .orElse(VisiMisiTujuanCodeHelper.visiCode(fallback));
            }
            kode = RenstraKodeStandar.normalizeVisi(existing, fallback);
        }
        return new VisiRequest(request.id(), periodeId, request.visiText().trim(), kode);
    }

    private MisiRequest normalizeMisiRequest(MisiRequest request) {
        String kode = request.kode();
        if (!VisiMisiTujuanCodeHelper.isBlank(kode) && request.id() == null) {
            int visiSeq = resolveVisiSequence(request.visiId());
            int misiSeq = misiRepository.nextMisiSequenceForVisi(request.visiId(), visiSeq, null);
            kode = RenstraKodeStandar.normalizeMisi(kode.trim(), visiSeq, misiSeq);
            return new MisiRequest(null, request.visiId(), kode, request.misiText().trim());
        }

        Misi existing = null;
        if (request.id() != null) {
            existing = misiRepository.find(request.id()).stream().findFirst().orElse(null);
        }
        if (existing != null
                && existing.visiId() != null
                && existing.visiId().equals(request.visiId())
                && !VisiMisiTujuanCodeHelper.isBlank(existing.kode())) {
            return new MisiRequest(request.id(), request.visiId(), existing.kode(), request.misiText().trim());
        }

        int visiSeq = resolveVisiSequence(request.visiId());
        Long excludeId = request.id();
        int misiSeq = misiRepository.nextMisiSequenceForVisi(request.visiId(), visiSeq, excludeId);
        kode = VisiMisiTujuanCodeHelper.misiCode(visiSeq, misiSeq);
        return new MisiRequest(request.id(), request.visiId(), kode, request.misiText().trim());
    }

    private int resolveVisiSequence(int visiId) {
        return visiRepository.find((long) visiId).stream()
                .findFirst()
                .map(v -> {
                    var sequence = VisiMisiTujuanCodeHelper.parseVisiSequence(v.kode());
                    if (sequence.isPresent()) {
                        return sequence.getAsInt();
                    }
                    return visiRepository.sequenceForVisiInPeriode(v.id(), v.periodeId());
                })
                .orElse(1);
    }

    private TujuanRequest normalizeTujuanRequest(TujuanRequest request) {
        int fallback;
        if (request.id() == null) {
            fallback = request.misiId() != null
                    ? tujuanRepository.nextTujuanSequenceForMisi(request.misiId())
                    : tujuanRepository.countAll() + 1;
        } else {
            fallback = tujuanRepository.sequenceForTujuanId(request.id().intValue());
        }
        String kode = request.kode();
        if (VisiMisiTujuanCodeHelper.isBlank(kode)) {
            kode = request.id() == null
                    ? VisiMisiTujuanCodeHelper.tujuanCode(fallback)
                    : tujuanRepository.find(request.id()).stream()
                            .findFirst()
                            .map(Tujuan::kode)
                            .filter(k -> !VisiMisiTujuanCodeHelper.isBlank(k))
                            .orElse(VisiMisiTujuanCodeHelper.tujuanCode(fallback));
        }
        kode = RenstraKodeStandar.normalizeTujuan(kode, fallback);
        return new TujuanRequest(request.id(), request.misiId(), kode, request.tujuanText().trim());
    }

    private Visi withNormalizedVisiKode(Visi v) {
        int fb = RenstraKodeStandar.parseVisiSequence(v.kode()).orElse(1);
        return new Visi(v.id(), v.periodeId(), RenstraKodeStandar.normalizeVisi(v.kode(), fb), v.visiText(),
                v.createdAt());
    }

    private Misi withNormalizedMisiKode(Misi m) {
        if (VisiMisiTujuanCodeHelper.isBlank(m.kode())) {
            return m;
        }
        int visiSeq = m.visiId() != null ? resolveVisiSequence(m.visiId()) : 1;
        var suffix = RenstraKodeStandar.parseMisiSuffix(m.kode(), visiSeq);
        int misiSeq = suffix.orElse(1);
        String k = RenstraKodeStandar.normalizeMisi(m.kode(), visiSeq, misiSeq);
        return new Misi(m.id(), m.visiId(), k, m.misiText());
    }

    private Tujuan withNormalizedTujuanKode(Tujuan t) {
        int fb = RenstraKodeStandar.parseTujuanSequence(t.kode()).orElse(1);
        return new Tujuan(t.id(), t.misiId(), RenstraKodeStandar.normalizeTujuan(t.kode(), fb), t.tujuanText());
    }

    public record VisiResponse(List<Visi> data) {}
}