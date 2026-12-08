package id.go.sireva.dashboard;

import java.util.List;
import java.util.Locale;
import java.util.Optional;

/**
 * Filter dashboard: satu unit (operator), kelompok (induk + semua anak), atau seluruh LAN.
 */
public final class DashboardUnitScope {
    private final String singleName;
    private final List<Long> unitKerjaIds;
    private final List<String> unitKerjaNames;
    /** Nama induk kelompok (mis. Setama) — dipin di urutan atas grafik capaian unit. */
    private final String kelompokRootName;

    private DashboardUnitScope(
            String singleName,
            List<Long> unitKerjaIds,
            List<String> unitKerjaNames,
            String kelompokRootName) {
        this.singleName = singleName;
        this.unitKerjaIds = unitKerjaIds == null ? List.of() : List.copyOf(unitKerjaIds);
        this.unitKerjaNames = unitKerjaNames == null ? List.of() : List.copyOf(unitKerjaNames);
        this.kelompokRootName = kelompokRootName;
    }

    public static DashboardUnitScope all() {
        return new DashboardUnitScope(null, null, null, null);
    }

    public static DashboardUnitScope single(String unitName) {
        return new DashboardUnitScope(unitName, null, null, null);
    }

    public static DashboardUnitScope kelompok(List<Long> ids, List<String> names, String kelompokRootName) {
        return new DashboardUnitScope(null, ids, names, kelompokRootName);
    }

    public boolean isAll() {
        return singleName == null && unitKerjaIds.isEmpty() && unitKerjaNames.isEmpty();
    }

    public boolean isSingle() {
        return singleName != null && !singleName.isBlank();
    }

    public boolean isKelompok() {
        return !isAll() && !isSingle();
    }

    public String singleName() {
        return singleName;
    }

    public List<Long> unitKerjaIds() {
        return unitKerjaIds;
    }

    public List<String> unitKerjaNames() {
        return unitKerjaNames;
    }

    public String kelompokRootName() {
        return kelompokRootName;
    }

    public boolean matchesUnitName(String reportUnit) {
        if (isAll()) {
            return true;
        }
        if (reportUnit == null || reportUnit.isBlank()) {
            return false;
        }
        if (isKelompok()) {
            return matchesUnitKelompokStrict(reportUnit);
        }
        if (isSingle()) {
            return matchesUnitSingleExact(reportUnit);
        }
        return false;
    }

    /**
     * Cocokkan teks unit laporan ke anggota kelompok (nama resmi master).
     * Mengizinkan alias pendek (mis. &quot;Biro Umum&quot;) selama masih satu anggota kelompok.
     */
    public Optional<String> resolveKelompokMemberName(String reportUnit) {
        if (!isKelompok() || reportUnit == null || reportUnit.isBlank()) {
            return Optional.empty();
        }
        String whole = reportUnit.trim();
        for (String name : unitKerjaNames) {
            if (unitNameMatches(whole, name)) {
                return Optional.of(name);
            }
        }
        for (String segment : whole.split(",")) {
            String part = segment.trim();
            if (part.isEmpty()) {
                continue;
            }
            for (String name : unitKerjaNames) {
                if (unitNameMatches(part, name)) {
                    return Optional.of(name);
                }
            }
        }
        return Optional.empty();
    }

    public boolean matchesUnitKelompokStrict(String reportUnit) {
        return resolveKelompokMemberName(reportUnit).isPresent();
    }

    /** Satu unit operator: hanya nama unit penugasan (tanpa fuzzy). */
    public boolean matchesUnitSingleExact(String reportUnit) {
        if (!isSingle() || singleName == null || reportUnit == null || reportUnit.isBlank()) {
            return false;
        }
        if (unitNameMatches(reportUnit, singleName)) {
            return true;
        }
        for (String segment : reportUnit.split(",")) {
            String part = segment.trim();
            if (part.isEmpty()) {
                continue;
            }
            if (unitNameMatches(part, singleName)) {
                return true;
            }
        }
        return false;
    }

    public static boolean unitNameMatches(String reportUnit, String filter) {
        if (filter == null || filter.isBlank()) {
            return false;
        }
        if (reportUnit == null || reportUnit.isBlank()) {
            return false;
        }
        String a = reportUnit.trim().toLowerCase(Locale.ROOT);
        String b = filter.trim().toLowerCase(Locale.ROOT);
        return a.equals(b) || a.contains(b) || b.contains(a);
    }

    public void appendSqlUkFilter(StringBuilder sql, List<Object> args) {
        if (isAll()) {
            return;
        }
        if (isSingle()) {
            String f = singleName.trim();
            sql.append("""
                     AND (
                       LOWER(TRIM(uk.nama)) = LOWER(?)
                       OR LOWER(TRIM(uk.nama)) LIKE LOWER(?)
                       OR LOWER(?) LIKE '%' || LOWER(TRIM(uk.nama)) || '%'
                     )
                    """);
            args.add(f);
            args.add("%" + f + "%");
            args.add(f);
            return;
        }
        if (unitKerjaIds.isEmpty()) {
            sql.append(" AND 1 = 0");
            return;
        }
        sql.append(" AND uk.id IN (");
        for (int i = 0; i < unitKerjaIds.size(); i++) {
            if (i > 0) {
                sql.append(',');
            }
            sql.append('?');
        }
        sql.append(')');
        args.addAll(unitKerjaIds);
    }
}