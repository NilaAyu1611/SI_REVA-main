package id.go.sireva.planning;

import java.math.BigDecimal;
import java.util.Map;

import org.springframework.stereotype.Service;

@Service
public class PlanningBaselinePkService {

    private final PlanningBaselineLogRepository logRepository;

    public PlanningBaselinePkService(PlanningBaselineLogRepository logRepository) {
        this.logRepository = logRepository;
    }

    public record ApplyResult(PlanningBaselineMeta meta, String statusOverride, boolean baselineChanged) {}

    public ApplyResult apply(
            String level,
            long pkUsulanId,
            Map<String, Object> existingRow,
            PlanningBaselineBodyParser.ParseResult parse,
            boolean adminEdit,
            String priorStatus,
            Long actorUserId,
            String alasan) {
        var parsed = parse.parsed();
        PlanningBaselineMeta meta = PlanningBaselineBodyParser.toMeta(parsed, actorUserId);
        if (parse.changed() && pkUsulanId > 0) {
            logChange(level, pkUsulanId, existingRow, parse, adminEdit, actorUserId, alasan);
        }
        String statusOverride = null;
        if (adminEdit && parse.changed() && "approved".equals(priorStatus)) {
            statusOverride = "reverify";
        }
        return new ApplyResult(meta, statusOverride, parse.changed());
    }

    public void logChange(
            String level,
            long pkUsulanId,
            Map<String, Object> existingRow,
            PlanningBaselineBodyParser.ParseResult parse,
            boolean adminEdit,
            Long actorUserId,
            String alasan) {
        BigDecimal nilaiLama = existingRow == null ? null : decimalFrom(existingRow.get("baselineNilai"));
        String urlLama = urlFrom(existingRow);
        var parsed = parse.parsed();
        logRepository.insert(
                level,
                pkUsulanId,
                nilaiLama,
                parsed.nilai(),
                emptyToNull(urlLama),
                emptyToNull(parsed.referensiUrl()),
                adminEdit ? alasan : null,
                actorUserId);
    }

    public String statusAfterAdminBaselineEdit(String priorStatus, boolean baselineChanged, boolean adminEdit) {
        if (adminEdit && baselineChanged && "approved".equals(priorStatus)) {
            return "reverify";
        }
        return null;
    }

    public static void enrichRow(Map<String, Object> row) {
        if (row == null) {
            return;
        }
        BigDecimal nilai = decimalFrom(row.get("baselineNilai"));
        String url = urlFrom(row);
        PlanningBaselineBadge badge = PlanningBaselineBadge.from(nilai, url);
        row.put("baselineBadge", badge.name());
        row.put("baselineReferensiUrl", url.isEmpty() ? null : url);
        row.put("baselineLinkReferensi", url.isEmpty() ? null : url);
    }

    private static BigDecimal decimalFrom(Object raw) {
        if (raw == null) {
            return null;
        }
        if (raw instanceof BigDecimal bd) {
            return bd;
        }
        String s = String.valueOf(raw).trim();
        if (s.isEmpty()) {
            return null;
        }
        return new BigDecimal(s);
    }

    private static String urlFrom(Map<String, Object> row) {
        if (row == null) {
            return "";
        }
        if (row.get("baselineReferensiUrl") != null) {
            String u = String.valueOf(row.get("baselineReferensiUrl")).trim();
            if (!u.isEmpty()) {
                return u;
            }
        }
        if (row.get("baselineLinkReferensi") != null) {
            return String.valueOf(row.get("baselineLinkReferensi")).trim();
        }
        return "";
    }

    private static String emptyToNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }
}