package id.go.sireva.indikatorprogram;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.StringJoiner;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

@Repository
public class IndikatorProgramRepository {
    private static final Pattern HIER_SP_IND = Pattern.compile("^SP\\.\\d+\\.(\\d+)$", Pattern.CASE_INSENSITIVE);
    private static final Pattern LEGACY_IKSP = Pattern.compile("^IKSP-?(\\d+)$", Pattern.CASE_INSENSITIVE);

    private static final RowMapper<IndikatorProgram> ROW_MAPPER = (result, rowNumber) -> {
        int sasaranId = result.getInt("sasaran_program_id");
        Integer nullableSasaranId = result.wasNull() ? null : sasaranId;
        return new IndikatorProgram(
                result.getLong("id"), nullableSasaranId, result.getString("kode"), result.getString("nama"),
                result.getString("satuan"), result.getString("deskripsi"), result.getString("formula"),
                result.getString("instansi_terkait"),
                result.getString("target_1"), result.getString("target_2"), result.getString("target_3"),
                result.getString("target_4"), result.getString("target_5"));
    };

    private final JdbcTemplate jdbcTemplate;

    public IndikatorProgramRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public List<IndikatorProgram> find(Integer sasaranProgramId) {
        return jdbcTemplate.query("""
                SELECT ip.id, ip.sasaran_program_id, ip.kode, ip.nama, ip.satuan, ip.deskripsi, ip.formula,
                       ip.instansi_terkait,
                       MAX(CASE WHEN tip.tahun = 2025 THEN tip.target::text END) AS target_1,
                       MAX(CASE WHEN tip.tahun = 2026 THEN tip.target::text END) AS target_2,
                       MAX(CASE WHEN tip.tahun = 2027 THEN tip.target::text END) AS target_3,
                       MAX(CASE WHEN tip.tahun = 2028 THEN tip.target::text END) AS target_4,
                       MAX(CASE WHEN tip.tahun = 2029 THEN tip.target::text END) AS target_5
                FROM sireva.indikator_program ip
                LEFT JOIN sireva.target_indikator_program tip ON tip.indikator_id = ip.id
                WHERE (CAST(? AS INTEGER) IS NULL OR ip.sasaran_program_id = CAST(? AS INTEGER))
                GROUP BY ip.id, ip.sasaran_program_id, ip.kode, ip.nama, ip.satuan, ip.deskripsi, ip.formula,
                         ip.instansi_terkait
                ORDER BY ip.id
                """, ROW_MAPPER, sasaranProgramId, sasaranProgramId);
    }

    public List<IndikatorProgram> createBatch(List<IndikatorProgramRequest> requests) {
        List<IndikatorProgram> created = new ArrayList<>();
        for (IndikatorProgramRequest request : requests) {
            created.addAll(jdbcTemplate.query("""
                    INSERT INTO sireva.indikator_program (sasaran_program_id, kode, nama, satuan, deskripsi, formula, instansi_terkait)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                    RETURNING id, sasaran_program_id, kode, nama, satuan, deskripsi, formula, instansi_terkait,
                              NULL::text AS target_1, NULL::text AS target_2, NULL::text AS target_3,
                              NULL::text AS target_4, NULL::text AS target_5
                    """, ROW_MAPPER, request.sasaranProgramId(), request.kode(), request.nama(), request.satuan(),
                    request.deskripsi(), request.formula(), request.instansiTerkait()));
        }
        return created;
    }

    public List<IndikatorProgram> update(JsonNode body) {
        StringJoiner assignments = new StringJoiner(", ");
        List<Object> parameters = new ArrayList<>();
        addUpdate(body, "sasaranProgramId", "sasaran_program_id", assignments, parameters);
        addUpdate(body, "sasaran_program_id", "sasaran_program_id", assignments, parameters);
        addUpdate(body, "kode", "kode", assignments, parameters);
        addUpdate(body, "nama", "nama", assignments, parameters);
        addUpdate(body, "satuan", "satuan", assignments, parameters);
        addUpdate(body, "deskripsi", "deskripsi", assignments, parameters);
        addUpdate(body, "formula", "formula", assignments, parameters);
        addInstansiTerkaitUpdate(body, assignments, parameters);
        parameters.add(body.path("id").asLong());
        return jdbcTemplate.query("""
                UPDATE sireva.indikator_program SET %s WHERE id = ?
                RETURNING id, sasaran_program_id, kode, nama, satuan, deskripsi, formula, instansi_terkait,
                          NULL::text AS target_1, NULL::text AS target_2, NULL::text AS target_3,
                          NULL::text AS target_4, NULL::text AS target_5
                """.formatted(assignments), ROW_MAPPER, parameters.toArray());
    }

    public int nextIkspSequenceForSasaran(int sasaranProgramId) {
        return nextIndikatorSuffixForSasaran(sasaranProgramId);
    }

    public Optional<String> findKodeSpBySasaranId(int sasaranProgramId) {
        return jdbcTemplate.query("""
                SELECT kode_sp FROM sireva.sasaran_program
                WHERE id = ? AND deleted_at IS NULL
                """, (rs, rowNum) -> rs.getString("kode_sp"), sasaranProgramId).stream()
                .filter(k -> k != null && !k.isBlank())
                .findFirst();
    }

    public int nextIndikatorSuffixForSasaran(int sasaranProgramId) {
        return maxIndikatorSuffixForSasaran(sasaranProgramId) + 1;
    }

    private int maxIndikatorSuffixForSasaran(int sasaranProgramId) {
        List<String> kodes = jdbcTemplate.query("""
                SELECT kode FROM sireva.indikator_program
                WHERE sasaran_program_id = ? AND kode IS NOT NULL AND trim(kode) <> ''
                """, (rs, rowNum) -> rs.getString("kode"), sasaranProgramId);
        int max = 0;
        for (String kode : kodes) {
            if (kode == null || kode.isBlank()) {
                continue;
            }
            Matcher hierarchical = HIER_SP_IND.matcher(kode.trim());
            if (hierarchical.matches()) {
                max = Math.max(max, Integer.parseInt(hierarchical.group(1)));
                continue;
            }
            Matcher legacy = LEGACY_IKSP.matcher(kode.trim());
            if (legacy.matches()) {
                max = Math.max(max, Integer.parseInt(legacy.group(1)));
            }
        }
        return max;
    }

    public String nextIndikatorKodeForSasaran(int sasaranProgramId) {
        return nextIndikatorKodeForSasaran(sasaranProgramId, null);
    }

  /**
   * @param displaySpKode kode SP tampilan (mis. SP.01 dari master per unit), boleh null → pakai kode_sp di DB
   */
    public String nextIndikatorKodeForSasaran(int sasaranProgramId, String displaySpKode) {
        int spSeq = resolveSpSequenceForIndikator(sasaranProgramId, displaySpKode);
        int suffix = nextIndikatorSuffixForSasaran(sasaranProgramId);
        return SasaranProgramIndikatorCodeHelper.indikatorKode(spSeq, suffix);
    }

    private int resolveSpSequenceForIndikator(int sasaranProgramId, String displaySpKode) {
        if (displaySpKode != null && !displaySpKode.isBlank()) {
            var fromDisplay = SasaranProgramIndikatorCodeHelper.parseSpSasaranSequence(displaySpKode);
            if (fromDisplay.isPresent()) {
                return fromDisplay.getAsInt();
            }
        }
        Optional<String> kodeSp = findKodeSpBySasaranId(sasaranProgramId);
        if (kodeSp.isPresent()) {
            var parsed = SasaranProgramIndikatorCodeHelper.parseSpSasaranSequence(kodeSp.get());
            if (parsed.isPresent()) {
                return parsed.getAsInt();
            }
        }
        return 1;
    }

    public boolean indikatorKodeExistsOnSasaran(int sasaranProgramId, String kode) {
        if (kode == null || kode.isBlank()) {
            return false;
        }
        Integer hit = jdbcTemplate.queryForObject("""
                SELECT COUNT(*)::int FROM sireva.indikator_program
                WHERE sasaran_program_id = ? AND upper(trim(kode)) = upper(trim(?))
                """, Integer.class, sasaranProgramId, kode);
        return hit != null && hit > 0;
    }

    public List<IndikatorProgram> delete(Long id) {
        return jdbcTemplate.query("""
                DELETE FROM sireva.indikator_program WHERE id = ?
                RETURNING id, sasaran_program_id, kode, nama, satuan, deskripsi, formula,
                          NULL::text AS target_1, NULL::text AS target_2, NULL::text AS target_3,
                          NULL::text AS target_4, NULL::text AS target_5
                """, ROW_MAPPER, id);
    }

    private void addInstansiTerkaitUpdate(JsonNode body, StringJoiner assignments, List<Object> parameters) {
        if (!body.has("instansi_terkait") && !body.has("instansiTerkait")) {
            return;
        }
        assignments.add("instansi_terkait = ?");
        JsonNode value = body.has("instansi_terkait") ? body.get("instansi_terkait") : body.get("instansiTerkait");
        if (value == null || value.isNull()) {
            parameters.add(null);
            return;
        }
        String text = value.asText().trim();
        parameters.add(text.isEmpty() ? null : text);
    }

    private void addUpdate(JsonNode body, String jsonName, String column, StringJoiner assignments,
            List<Object> parameters) {
        if (body.has(jsonName)) {
            assignments.add(column + " = ?");
            JsonNode value = body.get(jsonName);
            parameters.add(value == null || value.isNull() ? null : value.isNumber() ? value.numberValue() : value.asText());
        }
    }
}