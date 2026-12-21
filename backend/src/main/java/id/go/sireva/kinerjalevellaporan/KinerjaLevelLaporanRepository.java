package id.go.sireva.kinerjalevellaporan;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import com.fasterxml.jackson.databind.ObjectMapper;
import id.go.sireva.common.JdbcRows;
import id.go.sireva.dashboard.DashboardRepository;
import id.go.sireva.laporankinerjatriwulan.LaporanKinerjaTriwulan;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class KinerjaLevelLaporanRepository {
    private static final ObjectMapper JSON = new ObjectMapper();

    private final JdbcTemplate jdbcTemplate;
    private final DashboardRepository dashboardRepository;

    public KinerjaLevelLaporanRepository(JdbcTemplate jdbcTemplate, DashboardRepository dashboardRepository) {
        this.jdbcTemplate = jdbcTemplate;
        this.dashboardRepository = dashboardRepository;
    }

    public List<Map<String, Object>> list(
            Integer tahun,
            String level,
            String triwulan,
            Long unitKerjaId,
            String status,
            String unitKerjaNama) {
        StringBuilder sql = new StringBuilder("""
                SELECT id, level, record_id, unit_kerja_id, unit_kerja_nama, tahun, triwulan,
                       target_pk_disetujui::text AS target_pk_disetujui, realisasi::text AS realisasi,
                       link_referensi, analisa, status, catatan_verifikator,
                       updated_at::text AS updated_at, payload::text AS payload
                FROM sireva.kinerja_level_laporan WHERE 1=1
                """);
        var args = new ArrayList<Object>();
        if (tahun != null) {
            sql.append(" AND tahun = ?");
            args.add(tahun);
        }
        if (level != null && !level.isBlank()) {
            sql.append(" AND level = ?");
            args.add(level.trim().toLowerCase());
        }
        if (triwulan != null && !triwulan.isBlank()) {
            sql.append(" AND triwulan = ?");
            args.add(normalizeTriwulan(triwulan));
        }
        appendUnitKerjaScope(sql, args, unitKerjaId, unitKerjaNama);
        if (status != null && !status.isBlank()) {
            sql.append(" AND LOWER(TRIM(status)) = LOWER(TRIM(?))");
            args.add(status.trim());
        }
        sql.append(" ORDER BY unit_kerja_nama, record_id, triwulan");
        return jdbcTemplate.query(sql.toString(), JdbcRows.CAMEL_MAP, args.toArray());
    }

    public String findStatus(String level, String recordId, int tahun, String triwulan) {
        var rows = jdbcTemplate.queryForList(
                """
                        SELECT status FROM sireva.kinerja_level_laporan
                        WHERE level = ? AND record_id = ? AND tahun = ? AND triwulan = ?
                        """,
                level.trim().toLowerCase(),
                recordId.trim(),
                tahun,
                normalizeTriwulan(triwulan));
        if (rows.isEmpty() || rows.get(0).get("status") == null) {
            return null;
        }
        return String.valueOf(rows.get(0).get("status")).trim().toLowerCase();
    }

    public int upsertFromSync(LaporanKinerjaTriwulan.LevelLaporanSync lap) {
        String level = lap.level() == null ? "" : lap.level().trim().toLowerCase();
        String recordId = lap.recordId() == null ? "" : String.valueOf(lap.recordId()).trim();
        int tahun = Integer.parseInt(lap.tahun().trim());
        String tw = normalizeTriwulan(lap.triwulan());
        String unitNama = lap.unitKerja() == null ? "" : lap.unitKerja().trim();
        String status = lap.status() == null ? "draft" : lap.status().trim().toLowerCase();
        BigDecimal targetPk = lap.targetPkDisetujui() != null ? new BigDecimal(lap.targetPkDisetujui().toString()) : null;
        BigDecimal realisasi = lap.realisasi() != null ? new BigDecimal(lap.realisasi().toString()) : null;
        String analisa = firstNonBlank(lap.analisa(), lap.analisaPencapaian());
        String catatan = lap.catatanVerifikator();
        String linkRef = lap.linkReferensi() == null ? "" : lap.linkReferensi().trim();

        String existingPayload = findPayload(level, recordId, tahun, tw);
        var mergedLap = KinerjaLevelLaporanPayloadMerge.merge(existingPayload, lap);

        String payload;
        try {
            payload = JSON.writeValueAsString(mergedLap);
        } catch (Exception e) {
            payload = "{}";
        }
        analisa = firstNonBlank(mergedLap.analisa(), mergedLap.analisaPencapaian());
        status = mergedLap.status() == null ? status : mergedLap.status().trim().toLowerCase();
        catatan = mergedLap.catatanVerifikator();
        linkRef = mergedLap.linkReferensi() == null ? linkRef : mergedLap.linkReferensi().trim();
        if (mergedLap.realisasi() != null) {
            realisasi = new BigDecimal(mergedLap.realisasi().toString());
        }

        Long unitKerjaId = dashboardRepository.resolveUnitKerjaId(unitNama);
        Integer unitKerjaIdParam = unitKerjaId != null ? unitKerjaId.intValue() : null;

        return jdbcTemplate.update("""
                INSERT INTO sireva.kinerja_level_laporan
                    (level, record_id, unit_kerja_id, unit_kerja_nama, tahun, triwulan, target_pk_disetujui, realisasi,
                     link_referensi, analisa, status, catatan_verifikator, payload, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?::jsonb, CURRENT_TIMESTAMP)
                ON CONFLICT (level, record_id, tahun, triwulan) DO UPDATE SET
                    unit_kerja_id = COALESCE(EXCLUDED.unit_kerja_id, sireva.kinerja_level_laporan.unit_kerja_id),
                    unit_kerja_nama = EXCLUDED.unit_kerja_nama,
                    target_pk_disetujui = COALESCE(EXCLUDED.target_pk_disetujui, sireva.kinerja_level_laporan.target_pk_disetujui),
                    realisasi = COALESCE(EXCLUDED.realisasi, sireva.kinerja_level_laporan.realisasi),
                    link_referensi = COALESCE(NULLIF(EXCLUDED.link_referensi, ''), sireva.kinerja_level_laporan.link_referensi),
                    analisa = COALESCE(NULLIF(EXCLUDED.analisa, ''), sireva.kinerja_level_laporan.analisa),
                    status = EXCLUDED.status,
                    catatan_verifikator = EXCLUDED.catatan_verifikator,
                    payload = EXCLUDED.payload,
                    updated_at = CURRENT_TIMESTAMP
                """,
                level, recordId, unitKerjaIdParam, unitNama, tahun, tw, targetPk, realisasi,
                linkRef,
                analisa != null ? analisa : "",
                status,
                catatan,
                payload);
    }

    /**
     * Unit user: baris dengan unit_kerja_id terisi ATAU data lama (id null) dengan nama unit yang sama.
     */
    private static void appendUnitKerjaScope(
            StringBuilder sql,
            ArrayList<Object> args,
            Long unitKerjaId,
            String unitKerjaNama) {
        boolean hasId = unitKerjaId != null;
        boolean hasNama = unitKerjaNama != null && !unitKerjaNama.isBlank();
        if (hasId && hasNama) {
            sql.append("""
                     AND (
                       unit_kerja_id = ?
                       OR (unit_kerja_id IS NULL AND LOWER(TRIM(unit_kerja_nama)) = LOWER(TRIM(?)))
                     )
                    """);
            args.add(unitKerjaId);
            args.add(unitKerjaNama.trim());
        } else if (hasId) {
            sql.append(" AND unit_kerja_id = ?");
            args.add(unitKerjaId);
        } else if (hasNama) {
            sql.append(" AND LOWER(TRIM(unit_kerja_nama)) = LOWER(TRIM(?))");
            args.add(unitKerjaNama.trim());
        }
    }

    private String findPayload(String level, String recordId, int tahun, String triwulan) {
        var rows = jdbcTemplate.queryForList(
                """
                SELECT payload::text AS payload FROM sireva.kinerja_level_laporan
                WHERE level = ? AND record_id = ? AND tahun = ? AND triwulan = ?
                """,
                level,
                recordId,
                tahun,
                triwulan);
        if (rows.isEmpty() || rows.get(0).get("payload") == null) {
            return "";
        }
        return String.valueOf(rows.get(0).get("payload"));
    }

    public int deleteByKey(String level, String recordId, int tahun, String triwulan) {
        return jdbcTemplate.update(
                """
                DELETE FROM sireva.kinerja_level_laporan
                WHERE level = ? AND record_id = ? AND tahun = ? AND triwulan = ?
                """,
                level.trim().toLowerCase(),
                recordId.trim(),
                tahun,
                normalizeTriwulan(triwulan));
    }

    private static String normalizeTriwulan(String raw) {
        if (raw == null) return "I";
        String s = raw.trim().toUpperCase();
        if (s.equals("1") || s.equals("I")) return "I";
        if (s.equals("2") || s.equals("II")) return "II";
        if (s.equals("3") || s.equals("III")) return "III";
        if (s.equals("4") || s.equals("IV")) return "IV";
        return s.length() <= 4 ? s : "I";
    }

    private static String firstNonBlank(String... values) {
        if (values == null) return "";
        for (String v : values) {
            if (v != null && !v.isBlank()) return v.trim();
        }
        return "";
    }
}