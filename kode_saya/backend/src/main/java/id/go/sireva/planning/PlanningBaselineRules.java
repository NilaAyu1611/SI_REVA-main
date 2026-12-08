package id.go.sireva.planning;

import java.math.BigDecimal;
import java.util.regex.Pattern;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

/**
 * Validasi baseline usulan PK (unit / super admin).
 */
public final class PlanningBaselineRules {

    private static final Pattern HTTPS_URL = Pattern.compile("^https://.+", Pattern.CASE_INSENSITIVE);

    private PlanningBaselineRules() {}

    public record ParsedBaseline(
            BigDecimal nilai,
            Integer tahun,
            String referensiUrl,
            String sumber) {}

  /**
     * @param rawNilai null / kosong = baseline tidak diisi (disimpan NULL)
     * @param adminEdit true untuk super admin
     */
    public static ParsedBaseline parseAndValidate(
            String rawNilai,
            Integer baselineTahun,
            String referensiUrl,
            String actorSumber,
            boolean adminEdit,
            String alasanPerubahan) {
        return parseAndValidate(rawNilai, baselineTahun, referensiUrl, actorSumber, adminEdit, alasanPerubahan, true);
    }

    /**
     * @param requireReferensi true saat ajukan PK; false untuk draf (nilai boleh disimpan dulu, link menyusul).
     */
    public static ParsedBaseline parseAndValidate(
            String rawNilai,
            Integer baselineTahun,
            String referensiUrl,
            String actorSumber,
            boolean adminEdit,
            String alasanPerubahan,
            boolean requireReferensi) {
        String trimmed = rawNilai == null ? "" : rawNilai.trim();
        if (trimmed.isEmpty()) {
            return new ParsedBaseline(null, null, null, null);
        }
        BigDecimal nilai = parseStrictDecimal(trimmed);
        String url = referensiUrl == null ? "" : referensiUrl.trim();
        if (baselineTahun == null) {
            throw badRequest("Tahun acuan baseline wajib diisi jika nilai baseline diisi.");
        }
        if (url.isEmpty() && requireReferensi) {
            throw badRequest("Link referensi baseline (https) wajib jika nilai baseline diisi.");
        }
        if (!url.isEmpty() && !HTTPS_URL.matcher(url).matches()) {
            throw badRequest("Link referensi baseline harus diawali https://");
        }
        if (url.isEmpty()) {
            return new ParsedBaseline(nilai, baselineTahun, null, normalizeSumber(actorSumber, adminEdit));
        }
        if (adminEdit) {
            String alasan = alasanPerubahan == null ? "" : alasanPerubahan.trim();
            if (alasan.length() < 10) {
                throw badRequest("Alasan perubahan baseline wajib diisi minimal 10 karakter.");
            }
        }
        String sumber = normalizeSumber(actorSumber, adminEdit);
        return new ParsedBaseline(nilai, baselineTahun, url, sumber);
    }

    public static boolean nilaiKosong(BigDecimal nilai) {
        return nilai == null;
    }

    private static BigDecimal parseStrictDecimal(String text) {
        if ("-".equals(text) || text.equalsIgnoreCase("abc")) {
            throw badRequest("Nilai baseline harus berupa angka yang valid.");
        }
        try {
            return new BigDecimal(text.replace(',', '.'));
        } catch (NumberFormatException exception) {
            throw badRequest("Nilai baseline harus berupa angka yang valid.");
        }
    }

    private static String normalizeSumber(String actorSumber, boolean adminEdit) {
        if (adminEdit) {
            return "manual_admin";
        }
        if (actorSumber != null) {
            String s = actorSumber.trim().toLowerCase();
            if (s.equals("otomatis") || s.equals("manual_unit") || s.equals("manual_admin")) {
                return s;
            }
        }
        return "manual_unit";
    }

    private static ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}