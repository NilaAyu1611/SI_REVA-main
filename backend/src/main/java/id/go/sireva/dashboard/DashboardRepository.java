package id.go.sireva.dashboard;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

import id.go.sireva.pemantauan.RenstraYears;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class DashboardRepository {
    public record Report(String unit, double realisasi, double target) {
    }

    public record IkuRow(String iku, String unit, double target, double realisasi, String level) {
    }

    /** Satu baris IKU per triwulan — target PK, target Renstra tahunan, realisasi. */
    public record IkuPeriodRow(String unit, double realisasi, double targetPk, double targetRenstra) {
    }

    /**
     * Triwulan terbaru per indikator — selaras pemantauan (kinerja_level_laporan), bukan tabel
     * laporan_sasaran_* legacy.
     */
    private static final String TW_ORD = """
            CASE UPPER(TRIM(triwulan))
              WHEN 'IV' THEN 4 WHEN 'III' THEN 3 WHEN 'II' THEN 2 WHEN 'I' THEN 1 ELSE 0
            END""";

    /** Selaras UI Pemantauan: hanya laporan triwulan berstatus disetujui (approved). */
    private static final String LAPORAN_PEANTAUAN_DISETUJUI = "LOWER(TRIM(status)) = 'approved'";

    /** Ikut dashboard drill-down: sudah diajukan atau disetujui (PK / pemantauan). */
    private static final String ENGAGED_WORKFLOW = "LOWER(TRIM(status)) IN ('proposed', 'approved')";

    private static final String PARSE_RECORD_IND_ID = """
            CASE
              WHEN position('@' IN record_id) > 0
                THEN NULLIF(split_part(record_id, '@', 1), '')::bigint
              ELSE NULLIF(record_id, '')::bigint
            END""";

       private static final String SASARAN_PROGRAM_OWNED_BY_UNIT = """
            (
              sp.unit_kerja_id = ?
              OR EXISTS (
                SELECT 1 FROM sireva.sasaran_program_unit_kerja spuk
                WHERE spuk.sasaran_program_id = sp.id AND spuk.unit_kerja_id = ?
              )
            )""";

    private static final String KINERJA_LAPORAN_UNIT_MATCH = """
            (
              unit_kerja_id = ?
              OR record_id LIKE '%%@' || ?::text
              OR (
                unit_kerja_id IS NULL
                AND LOWER(TRIM(unit_kerja_nama)) = (
                  SELECT LOWER(TRIM(nama)) FROM sireva.unit_kerja WHERE id = ? LIMIT 1
                )
              )
            )""";

    private static final String KINERJA_LAPORAN_UNIT_MATCH_KL = """
            (
              kl.unit_kerja_id = ?
              OR kl.record_id LIKE '%%@' || ?::text
              OR (
                kl.unit_kerja_id IS NULL
                AND LOWER(TRIM(kl.unit_kerja_nama)) = (
                  SELECT LOWER(TRIM(nama)) FROM sireva.unit_kerja WHERE id = ? LIMIT 1
                )
              )
            )""";

    private static void bindKinerjaLaporanUnit(java.util.List<Object> args, Long unitKerjaId) {
        if (unitKerjaId == null) {
            return;
        }
        args.add(unitKerjaId);
        args.add(unitKerjaId);
        args.add(unitKerjaId);
    }

    private final JdbcTemplate jdbcTemplate;

    public DashboardRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public long countSasaranStrategis() {
        return count("SELECT COUNT(*) FROM sireva.sasaran_strategis WHERE deleted_at IS NULL");
    }

    public long countSasaranProgram() {
        return count("SELECT COUNT(*) FROM sireva.sasaran_program WHERE deleted_at IS NULL");
    }

    public long countSasaranKegiatan() {
        return count("SELECT COUNT(*) FROM sireva.sasaran_kegiatan WHERE deleted_at IS NULL");
    }

    /** Indikator SS pada sasaran strategis yang tidak dihapus. */
    public long countIndikatorStrategis() {
        return count("""
                SELECT COUNT(*)
                FROM sireva.indikator_strategis iss
                JOIN sireva.sasaran_strategis ss ON ss.id = iss.sasaran_strategis_id
                WHERE ss.deleted_at IS NULL
                """);
    }

    /** Indikator SP pada sasaran program yang tidak dihapus. */
    public long countIndikatorProgram() {
        return count("""
                SELECT COUNT(*)
                FROM sireva.indikator_program ip
                JOIN sireva.sasaran_program sp ON sp.id = ip.sasaran_program_id
                WHERE sp.deleted_at IS NULL
                """);
    }

    /** Indikator SP unit Eselon I — selaras kartu Master Sasaran Program (bukan Politeknik/Eselon II). */
    public long countIndikatorProgramEselon1() {
        return count("""
                SELECT COUNT(*)
                FROM sireva.indikator_program ip
                JOIN sireva.sasaran_program sp ON sp.id = ip.sasaran_program_id
                JOIN sireva.unit_kerja uk ON uk.id = sp.unit_kerja_id
                WHERE sp.deleted_at IS NULL
                  AND uk.level = 1
                """);
    }

    /**
     * Indikator SK pada sasaran kegiatan yang tidak dihapus — selaras daftar master
     * ({@code indikator_kinerja} tanpa filter {@code is_active}).
     */
    public long countIndikatorKegiatan() {
        return count("""
                SELECT COUNT(*)
                FROM sireva.indikator_kinerja ik
                JOIN sireva.sasaran_kegiatan sk ON sk.id = ik.sk_id
                WHERE ik.deleted_at IS NULL
                  AND sk.deleted_at IS NULL
                """);
    }

    /** Indikator SK unit Eselon II — selaras kartu Master Sasaran Kegiatan. */
    public long countIndikatorKegiatanEselon2() {
        return count("""
                SELECT COUNT(*)
                FROM sireva.indikator_kinerja ik
                JOIN sireva.sasaran_kegiatan sk ON sk.id = ik.sk_id
                JOIN sireva.unit_kerja uk ON uk.id = sk.unit_kerja_id
                WHERE ik.deleted_at IS NULL
                  AND sk.deleted_at IS NULL
                  AND uk.level = 2
                """);
    }

    /**
     * IKU operasional tahun {@code tahun}: PK disetujui dengan target &gt; 0 (bukan seluruh master Renstra).
     */
    public long countPkAktifStrategis(int tahun, String unitFilter) {
        return countPkAktifStrategis(tahun, toScope(unitFilter));
    }

    public long countPkAktifStrategis(int tahun, DashboardUnitScope scope) {
        int y = RenstraYears.clamp(tahun);
        StringBuilder sql = new StringBuilder("""
                SELECT COUNT(DISTINCT u.indikator_strategis_id)
                FROM sireva.pk_usulan_indikator_strategis u
                JOIN sireva.sasaran_strategis sp ON sp.id = u.ss_id
                JOIN sireva.unit_kerja uk ON uk.id = u.unit_kerja_id
                WHERE u.tahun = ?
                  AND LOWER(TRIM(u.status)) = 'approved'
                  AND u.indikator_strategis_id IS NOT NULL
                  AND COALESCE(u.target_disetujui, 0) > 0
                  AND sp.deleted_at IS NULL
                """);
        List<Object> args = new ArrayList<>();
        args.add(y);
        scope.appendSqlUkFilter(sql, args);
        return count(sql.toString(), args.toArray());
    }

    public long countPkAktifProgramEselon1(int tahun, String unitFilter) {
        return countPkAktifProgramEselon1(tahun, toScope(unitFilter));
    }

    public long countPkAktifProgramEselon1(int tahun, DashboardUnitScope scope) {
        int y = RenstraYears.clamp(tahun);
        StringBuilder sql = new StringBuilder("""
                SELECT COUNT(DISTINCT u.indikator_program_id)
                FROM sireva.pk_usulan_indikator_program u
                JOIN sireva.sasaran_program sp ON sp.id = u.sp_id
                JOIN sireva.unit_kerja uk ON uk.id = u.unit_kerja_id
                WHERE u.tahun = ?
                  AND LOWER(TRIM(u.status)) = 'approved'
                  AND u.indikator_program_id IS NOT NULL
                  AND COALESCE(u.target_disetujui, 0) > 0
                  AND sp.deleted_at IS NULL
                  AND uk.level = 1
                """);
        List<Object> args = new ArrayList<>();
        args.add(y);
        scope.appendSqlUkFilter(sql, args);
        return count(sql.toString(), args.toArray());
    }

    public long countPkAktifKegiatanEselon2(int tahun, String unitFilter) {
        return countPkAktifKegiatanEselon2(tahun, toScope(unitFilter));
    }

    public long countPkAktifKegiatanEselon2(int tahun, DashboardUnitScope scope) {
        int y = RenstraYears.clamp(tahun);
        StringBuilder sql = new StringBuilder("""
                SELECT COUNT(DISTINCT u.indikator_kinerja_id)
                FROM sireva.pk_usulan_indikator_kegiatan u
                JOIN sireva.sasaran_kegiatan sk ON sk.id = u.sk_id
                JOIN sireva.unit_kerja uk ON uk.id = u.unit_kerja_id
                JOIN sireva.indikator_kinerja ik ON ik.id = u.indikator_kinerja_id
                WHERE u.tahun = ?
                  AND LOWER(TRIM(u.status)) = 'approved'
                  AND u.indikator_kinerja_id IS NOT NULL
                  AND COALESCE(u.target_disetujui, 0) > 0
                  AND sk.deleted_at IS NULL
                  AND ik.deleted_at IS NULL
                  AND uk.level = 2
                """);
        List<Object> args = new ArrayList<>();
        args.add(y);
        scope.appendSqlUkFilter(sql, args);
        return count(sql.toString(), args.toArray());
    }

    private static DashboardUnitScope toScope(String unitFilter) {
        if (unitFilter == null || unitFilter.isBlank()) {
            return DashboardUnitScope.all();
        }
        return DashboardUnitScope.single(unitFilter.trim());
    }

    public List<Double> strategisCapaian() {
        return jdbcTemplate.query("""
                SELECT lss.capaian
                FROM sireva.laporan_sasaran_strategis lss
                JOIN sireva.sasaran_strategis ss ON ss.id = lss.sasaran_id
                WHERE ss.deleted_at IS NULL
                """, (result, rowNumber) -> result.getDouble("capaian"));
    }

    public List<Double> strategisCapaianForDashboard(int tahun) {
        int y = RenstraYears.clamp(tahun);
        List<Double> fromTw = strategisCapaianFromLevelLaporan(y);
        return fromTw.isEmpty() ? strategisCapaian() : fromTw;
    }

    private List<Double> strategisCapaianFromLevelLaporan(int tahun) {
        return jdbcTemplate.query("""
                WITH ranked AS (
                  SELECT COALESCE(target_pk_disetujui, 0) AS target,
                         COALESCE(realisasi, 0) AS realisasi,
                         ROW_NUMBER() OVER (
                           PARTITION BY record_id
                           ORDER BY %s DESC
                         ) AS rn
                  FROM sireva.kinerja_level_laporan
                  WHERE tahun = ? AND level = 'strategis'
                    AND %s
                )
                SELECT realisasi, target FROM ranked WHERE rn = 1
                """.formatted(TW_ORD, LAPORAN_PEANTAUAN_DISETUJUI), (rs, rowNum) -> {
            double target = rs.getDouble("target");
            double realisasi = rs.getDouble("realisasi");
            if (target <= 0) {
                return realisasi > 0 ? 100.0 : 0.0;
            }
            return CapaianPct.pctAgainstTarget(target, realisasi);
        }, tahun);
    }

    public List<Report> programReportsForDashboard(int tahun) {
        int y = RenstraYears.clamp(tahun);
        List<Report> tw = programReportsFromLevelLaporan(y);
        return tw.isEmpty() ? programReports(y) : tw;
    }

    public List<Report> kegiatanReportsForDashboard(int tahun) {
        int y = RenstraYears.clamp(tahun);
        List<Report> tw = kegiatanReportsFromLevelLaporan(y);
        return tw.isEmpty() ? kegiatanReports(y) : tw;
    }

    private List<Report> programReportsFromLevelLaporan(int tahun) {
        return jdbcTemplate.query("""
                WITH ranked AS (
                  SELECT record_id,
                         COALESCE(NULLIF(TRIM(unit_kerja_nama), ''), 'Lainnya') AS unit_name,
                         COALESCE(realisasi, 0) AS realisasi,
                         COALESCE(target_pk_disetujui, 0) AS target_pk,
                         ROW_NUMBER() OVER (
                           PARTITION BY record_id
                           ORDER BY %s DESC
                         ) AS rn
                  FROM sireva.kinerja_level_laporan
                  WHERE tahun = ? AND level = 'program'
                    AND %s
                )
                SELECT unit_name,
                       realisasi,
                       COALESCE(
                         NULLIF(target_pk, 0),
                         COALESCE((
                           SELECT tip.target FROM sireva.target_indikator_program tip
                           WHERE tip.indikator_id = %s AND tip.tahun = ?
                           LIMIT 1
                         ), 0)
                       ) AS target
                FROM ranked
                WHERE rn = 1
                """.formatted(TW_ORD, LAPORAN_PEANTAUAN_DISETUJUI, PARSE_RECORD_IND_ID), (result, rowNumber) -> new Report(
                result.getString("unit_name"),
                result.getDouble("realisasi"),
                result.getDouble("target")), tahun, tahun);
    }

    private List<Report> kegiatanReportsFromLevelLaporan(int tahun) {
        return jdbcTemplate.query("""
                WITH ranked AS (
                  SELECT record_id,
                         COALESCE(NULLIF(TRIM(unit_kerja_nama), ''), 'Lainnya') AS unit_name,
                         COALESCE(realisasi, 0) AS realisasi,
                         COALESCE(target_pk_disetujui, 0) AS target_pk,
                         ROW_NUMBER() OVER (
                           PARTITION BY record_id
                           ORDER BY %s DESC
                         ) AS rn
                  FROM sireva.kinerja_level_laporan
                  WHERE tahun = ? AND level = 'kegiatan'
                    AND %s
                )
                SELECT unit_name,
                       realisasi,
                       COALESCE(
                         NULLIF(target_pk, 0),
                         COALESCE((
                           SELECT tik.target_nilai FROM sireva.target_indikator_kegiatan tik
                           WHERE tik.id_iku = %s AND tik.tahun = ?
                           LIMIT 1
                         ), 0)
                       ) AS target
                FROM ranked
                WHERE rn = 1
                """.formatted(TW_ORD, LAPORAN_PEANTAUAN_DISETUJUI, PARSE_RECORD_IND_ID), (result, rowNumber) -> new Report(
                result.getString("unit_name"),
                result.getDouble("realisasi"),
                result.getDouble("target")), tahun, tahun);
    }

    public List<Report> programReports(int tahun) {
        int y = RenstraYears.clamp(tahun);
        return jdbcTemplate.query("""
                SELECT lsp.realisasi,
                       COALESCE((SELECT tip.target FROM sireva.target_indikator_program tip
                                 WHERE tip.indikator_id = lsp.indikator_id AND tip.tahun = ? LIMIT 1), 0) AS target,
                       COALESCE(
                         NULLIF(TRIM((SELECT string_agg(DISTINCT uk.nama, ', ' ORDER BY uk.nama)
                                      FROM sireva.sasaran_program_unit_kerja spuk
                                      JOIN sireva.unit_kerja uk ON spuk.unit_kerja_id = uk.id
                                      WHERE spuk.sasaran_program_id = sp.id)), ''),
                         NULLIF(TRIM(sp.pengampu), ''),
                         'Lainnya') AS unit_name
                FROM sireva.laporan_sasaran_program lsp
                JOIN sireva.sasaran_program sp ON sp.id = lsp.sasaran_id
                WHERE sp.deleted_at IS NULL
                """, (result, rowNumber) -> new Report(result.getString("unit_name"),
                result.getDouble("realisasi"), result.getDouble("target")), y);
    }

    public List<Report> kegiatanReports(int tahun) {
        int y = RenstraYears.clamp(tahun);
        return jdbcTemplate.query("""
                SELECT lsk.realisasi,
                       COALESCE((SELECT tik.target_nilai FROM sireva.target_indikator_kegiatan tik
                                 WHERE tik.id_iku = lsk.indikator_id AND tik.tahun = ? LIMIT 1), 0) AS target,
                       COALESCE(
                         NULLIF(TRIM(uk.nama), ''),
                         NULLIF(TRIM(sk.pengampu), ''),
                         'Lainnya') AS unit_name
                FROM sireva.laporan_sasaran_kegiatan lsk
                JOIN sireva.sasaran_kegiatan sk ON sk.id = lsk.sasaran_id
                LEFT JOIN sireva.unit_kerja uk ON uk.id = sk.unit_kerja_id
                WHERE sk.deleted_at IS NULL
                """, (result, rowNumber) -> new Report(result.getString("unit_name"),
                result.getDouble("realisasi"), result.getDouble("target")), y);
    }

    public List<String> unitNames() {
        return jdbcTemplate.query("""
                SELECT DISTINCT nama FROM sireva.unit_kerja
                WHERE nama IS NOT NULL AND TRIM(nama) <> ''
                ORDER BY nama
                """, (result, rowNumber) -> result.getString("nama"));
    }

    /** Semua unit di bawah induk (tidak termasuk baris induk). */
    public List<Long> descendantUnitKerjaIds(long rootUnitId) {
        if (rootUnitId <= 0) {
            return List.of();
        }
        return jdbcTemplate.query("""
                WITH RECURSIVE subtree AS (
                  SELECT id FROM sireva.unit_kerja WHERE id = ?
                  UNION ALL
                  SELECT u.id
                  FROM sireva.unit_kerja u
                  INNER JOIN subtree s ON u.parent_id = s.id
                )
                SELECT id FROM subtree WHERE id <> ?
                ORDER BY id
                """, (result, rowNumber) -> result.getLong("id"), rootUnitId, rootUnitId);
    }

    public List<String> descendantUnitKerjaNames(long rootUnitId) {
        if (rootUnitId <= 0) {
            return List.of();
        }
        return jdbcTemplate.query("""
                WITH RECURSIVE subtree AS (
                  SELECT id, nama FROM sireva.unit_kerja WHERE id = ?
                  UNION ALL
                  SELECT u.id, u.nama
                  FROM sireva.unit_kerja u
                  INNER JOIN subtree s ON u.parent_id = s.id
                )
                SELECT nama FROM subtree
                WHERE id <> ?
                  AND nama IS NOT NULL
                  AND TRIM(nama) <> ''
                ORDER BY nama
                """, (result, rowNumber) -> result.getString("nama"), rootUnitId, rootUnitId);
    }

    public Optional<String> unitKerjaNameById(long id) {
        List<String> names = jdbcTemplate.query(
                "SELECT nama FROM sireva.unit_kerja WHERE id = ?",
                (result, rowNumber) -> result.getString("nama"),
                id);
        return names.isEmpty() ? Optional.empty() : Optional.ofNullable(names.get(0));
    }

    /**
     * Induk kelompok dashboard: Eselon II (level 2) memakai induk Eselon I agar satu kelas
     * (mis. semua biro Setama), bukan hanya unit penugasan user.
     */
    public long resolveKelompokRootId(long assignedUnitId) {
        if (assignedUnitId <= 0) {
            return assignedUnitId;
        }
        record UnitAnchor(Integer level, Integer parentId, Integer parentLevel) {
        }
        List<UnitAnchor> rows = jdbcTemplate.query("""
                SELECT u.level, u.parent_id, parent.level AS parent_level
                FROM sireva.unit_kerja u
                LEFT JOIN sireva.unit_kerja parent ON parent.id = u.parent_id
                WHERE u.id = ?
                """, (result, rowNumber) -> {
            int levelRaw = result.getInt("level");
            Integer level = result.wasNull() ? null : levelRaw;
            int parentRaw = result.getInt("parent_id");
            Integer parentId = result.wasNull() ? null : parentRaw;
            int parentLevelRaw = result.getInt("parent_level");
            Integer parentLevel = result.wasNull() ? null : parentLevelRaw;
            return new UnitAnchor(level, parentId, parentLevel);
        }, assignedUnitId);
        if (rows.isEmpty()) {
            return assignedUnitId;
        }
        UnitAnchor unit = rows.get(0);
        if (unit.level() != null && unit.level() == 2 && unit.parentLevel() != null
                && unit.parentLevel() == 1 && unit.parentId() != null && unit.parentId() > 0) {
            return unit.parentId();
        }
        return assignedUnitId;
    }

    /** Induk kelompok + seluruh anak (satu rumah, mis. Setama + biro-biro). */
    public KelompokUnitsInclusive kelompokUnitsInclusive(long rootUnitId) {
        String rootName = unitKerjaNameById(rootUnitId).orElse("");
        List<Long> childIds = descendantUnitKerjaIds(rootUnitId);
        List<String> childNames = descendantUnitKerjaNames(rootUnitId);
        List<Long> ids = new ArrayList<>(childIds.size() + 1);
        List<String> names = new ArrayList<>(childNames.size() + 1);
        if (!rootName.isBlank()) {
            ids.add(rootUnitId);
            names.add(rootName);
        }
        ids.addAll(childIds);
        names.addAll(childNames);
        if (names.isEmpty()) {
            return new KelompokUnitsInclusive(rootUnitId, rootName, List.of(rootUnitId), List.of(rootName));
        }
        return new KelompokUnitsInclusive(rootUnitId, rootName, ids, names);
    }

    public KelompokUnitsInclusive kelompokUnitsForDashboard(long assignedUnitId) {
        record Assignment(String kode, Integer parentId, Integer parentLevel) {}
        List<Assignment> assignments = jdbcTemplate.query("""
                SELECT u.kode, u.parent_id, parent.level AS parent_level
                FROM sireva.unit_kerja u
                LEFT JOIN sireva.unit_kerja parent ON parent.id = u.parent_id
                WHERE u.id = ?
                """, (result, rowNumber) -> {
            String kode = result.getString("kode");
            int parentId = result.getInt("parent_id");
            Integer id = result.wasNull() ? null : parentId;
            int parentLevel = result.getInt("parent_level");
            Integer level = result.wasNull() ? null : parentLevel;
            return new Assignment(kode, id, level);
        }, assignedUnitId);
        if (assignments.isEmpty()) {
            throw new IllegalStateException("Unit penugasan dashboard tidak ditemukan: " + assignedUnitId);
        }
        Assignment assignment = assignments.get(0);
        String kode = assignment.kode() == null ? "" : assignment.kode().trim().toUpperCase(Locale.ROOT);
        String prefix = kode.startsWith("PUSPEM_") ? "PUSPEM_"
                : kode.startsWith("POLTEK_STIA_") ? "POLTEK_STIA_" : null;
        if (assignment.parentLevel() != null && assignment.parentLevel() == 0
                && assignment.parentId() != null && prefix != null) {
            record Member(long id, String name) {}
            List<Member> members = jdbcTemplate.query("""
                    SELECT id, nama FROM sireva.unit_kerja
                    WHERE parent_id = ? AND level = 2 AND nama IS NOT NULL AND TRIM(nama) <> ''
                      AND LEFT(UPPER(TRIM(kode)), LENGTH(?)) = ?
                    ORDER BY nama
                    """, (result, rowNumber) -> new Member(result.getLong("id"), result.getString("nama")),
                    assignment.parentId(), prefix, prefix);
            if (members.stream().noneMatch(member -> member.id() == assignedUnitId)) {
                throw new IllegalStateException("Unit penugasan tidak ditemukan dalam kelompok dashboard: " + assignedUnitId);
            }
            String label = prefix.equals("PUSPEM_") ? "Pusat Pembelajaran" : "Politeknik STIA LAN";
            return new KelompokUnitsInclusive(assignedUnitId, label,
                    members.stream().map(Member::id).toList(), members.stream().map(Member::name).toList());
        }
        return kelompokUnitsInclusive(resolveKelompokRootId(assignedUnitId));
    }

    public record KelompokUnitsInclusive(
            long rootId,
            String rootName,
            List<Long> unitIds,
            List<String> unitNames) {
    }

    public List<String> unitNamesForCapaian(DashboardUnitScope scope) {
        if (scope.isAll()) {
            return unitNames();
        }
        if (scope.isSingle()) {
            return List.of(scope.singleName());
        }
        return scope.unitKerjaNames();
    }

    /** Cocokkan nama unit (fuzzy, sama logika dashboard) ke baris master `unit_kerja`. */
    public Long resolveUnitKerjaId(String unitFilter) {
        if (unitFilter == null || unitFilter.isBlank()) {
            return null;
        }
        String f = unitFilter.trim().toLowerCase(Locale.ROOT);
        var rows = jdbcTemplate.queryForList("""
                SELECT id, nama FROM sireva.unit_kerja
                WHERE nama IS NOT NULL AND TRIM(nama) <> ''
                """);
        Long exact = null;
        Long partial = null;
        for (var row : rows) {
            String nama = String.valueOf(row.get("nama"));
            String n = nama.trim().toLowerCase(Locale.ROOT);
            if (n.equals(f)) {
                exact = ((Number) row.get("id")).longValue();
                break;
            }
            if (partial == null && (n.contains(f) || f.contains(n))) {
                partial = ((Number) row.get("id")).longValue();
            }
        }
        return exact != null ? exact : partial;
    }

    public List<IkuRow> strategisIkusForDashboard(int tahun) {
        int y = RenstraYears.clamp(tahun);
        if (hasLevelLaporan(y, "strategis")) {
            return strategisIkusWithLevelLaporan(y);
        }
        return List.of();
    }

    public List<IkuRow> programIkusForDashboard(int tahun) {
        int y = RenstraYears.clamp(tahun);
        if (hasLevelLaporan(y, "program")) {
            return programIkusWithLevelLaporan(y);
        }
        return programIkus(y);
    }

    public List<IkuRow> kegiatanIkusForDashboard(int tahun) {
        int y = RenstraYears.clamp(tahun);
        if (hasLevelLaporan(y, "kegiatan")) {
            return kegiatanIkusWithLevelLaporan(y);
        }
        return kegiatanIkus(y);
    }

  /** Apakah tahun ini punya baris pemantauan triwulan di {@code kinerja_level_laporan}. */
    public boolean hasLevelLaporan(int tahun, String level) {
        Integer n = jdbcTemplate.queryForObject("""
                SELECT COUNT(*) FROM sireva.kinerja_level_laporan
                WHERE tahun = ? AND level = ?
                """, Integer.class, tahun, level);
        return n != null && n > 0;
    }

    private List<IkuRow> strategisIkusWithLevelLaporan(int tahun) {
        return jdbcTemplate.query("""
                WITH ranked AS (
                  SELECT record_id,
                         COALESCE(NULLIF(TRIM(unit_kerja_nama), ''), 'Lembaga Administrasi Negara') AS unit_tw,
                         COALESCE(realisasi, 0) AS realisasi_tw,
                         COALESCE(target_pk_disetujui, 0) AS target_pk,
                         ROW_NUMBER() OVER (
                           PARTITION BY record_id
                           ORDER BY %s DESC
                         ) AS rn
                  FROM sireva.kinerja_level_laporan
                  WHERE tahun = ? AND level = 'strategis'
                    AND %s
                ),
                latest AS (
                  SELECT * FROM ranked WHERE rn = 1
                )
                SELECT COALESCE(iss.nama_indikator, ik.nama, 'Indikator strategis') AS iku,
                       COALESCE(
                         NULLIF(TRIM(latest.unit_tw), ''),
                         NULLIF(TRIM(ss.pengampu), ''),
                         'Lembaga Administrasi Negara') AS unit,
                       COALESCE(
                         NULLIF(latest.target_pk, 0),
                         COALESCE((SELECT t.target FROM sireva.target_indikator_strategis t
                                   WHERE t.indikator_id = COALESCE(ik.id, iss.id) AND t.tahun = ? LIMIT 1), 0)
                       ) AS target,
                       COALESCE(latest.realisasi_tw, 0) AS realisasi
                FROM latest
                LEFT JOIN sireva.indikator_sasaran_strategis iss
                       ON latest.record_id = iss.id::varchar
                       OR latest.record_id LIKE iss.id::varchar || '@%%'
                LEFT JOIN sireva.indikator_strategis ik
                       ON latest.record_id = ik.id::varchar
                       OR latest.record_id LIKE ik.id::varchar || '@%%'
                LEFT JOIN sireva.sasaran_strategis ss
                       ON ss.id = COALESCE(iss.ss_id, ik.sasaran_strategis_id)
                """.formatted(TW_ORD, LAPORAN_PEANTAUAN_DISETUJUI),
                (result, rowNumber) -> new IkuRow(result.getString("iku"), result.getString("unit"),
                        result.getDouble("target"), result.getDouble("realisasi"), "strategis"),
                tahun, tahun);
    }

    private List<IkuRow> programIkusWithLevelLaporan(int tahun) {
        return jdbcTemplate.query("""
                WITH ranked AS (
                  SELECT record_id,
                         COALESCE(NULLIF(TRIM(unit_kerja_nama), ''), 'Lainnya') AS unit_tw,
                         COALESCE(realisasi, 0) AS realisasi_tw,
                         COALESCE(target_pk_disetujui, 0) AS target_pk,
                         ROW_NUMBER() OVER (
                           PARTITION BY record_id
                           ORDER BY %s DESC
                         ) AS rn
                  FROM sireva.kinerja_level_laporan
                  WHERE tahun = ? AND level = 'program'
                    AND %s
                ),
                latest AS (
                  SELECT * FROM ranked WHERE rn = 1
                )
                SELECT COALESCE(ip.nama, 'Indikator program') AS iku,
                       COALESCE(
                         NULLIF(TRIM(latest.unit_tw), ''),
                         NULLIF(TRIM((SELECT string_agg(DISTINCT uk.nama, ', ' ORDER BY uk.nama)
                                    FROM sireva.sasaran_program_unit_kerja spuk
                                    JOIN sireva.unit_kerja uk ON spuk.unit_kerja_id = uk.id
                                    WHERE spuk.sasaran_program_id = sp.id)), ''),
                         NULLIF(TRIM(sp.pengampu), ''),
                         'Lainnya') AS unit,
                       COALESCE(
                         NULLIF(latest.target_pk, 0),
                         COALESCE((SELECT tip.target FROM sireva.target_indikator_program tip
                                   WHERE tip.indikator_id = ip.id AND tip.tahun = ? LIMIT 1), 0)
                       ) AS target,
                       COALESCE(latest.realisasi_tw, 0) AS realisasi
                FROM sireva.indikator_program ip
                JOIN sireva.sasaran_program sp ON sp.id = ip.sasaran_program_id
                INNER JOIN latest ON latest.record_id = ip.id::varchar
                                OR latest.record_id LIKE ip.id::varchar || '@%%'
                WHERE sp.deleted_at IS NULL
                """.formatted(TW_ORD, LAPORAN_PEANTAUAN_DISETUJUI), (result, rowNumber) -> new IkuRow(result.getString("iku"),
                result.getString("unit"), result.getDouble("target"), result.getDouble("realisasi"), "program"),
                tahun, tahun);
    }

    private List<IkuRow> kegiatanIkusWithLevelLaporan(int tahun) {
        return jdbcTemplate.query("""
                WITH ranked AS (
                  SELECT record_id,
                         COALESCE(NULLIF(TRIM(unit_kerja_nama), ''), 'Lainnya') AS unit_tw,
                         COALESCE(realisasi, 0) AS realisasi_tw,
                         COALESCE(target_pk_disetujui, 0) AS target_pk,
                         ROW_NUMBER() OVER (
                           PARTITION BY record_id
                           ORDER BY %s DESC
                         ) AS rn
                  FROM sireva.kinerja_level_laporan
                  WHERE tahun = ? AND level = 'kegiatan'
                    AND %s
                ),
                latest AS (
                  SELECT * FROM ranked WHERE rn = 1
                )
                SELECT COALESCE(ik.nama_iku, 'Indikator kegiatan') AS iku,
                       COALESCE(
                         NULLIF(TRIM(latest.unit_tw), ''),
                         NULLIF(TRIM(uk.nama), ''),
                         NULLIF(TRIM(sk.pengampu), ''),
                         'Lainnya') AS unit,
                       COALESCE(
                         NULLIF(latest.target_pk, 0),
                         COALESCE((SELECT tik.target_nilai FROM sireva.target_indikator_kegiatan tik
                                   WHERE tik.id_iku = ik.id AND tik.tahun = ? LIMIT 1), 0)
                       ) AS target,
                       COALESCE(latest.realisasi_tw, 0) AS realisasi
                FROM sireva.indikator_kinerja ik
                JOIN sireva.sasaran_kegiatan sk ON sk.id = ik.sk_id
                LEFT JOIN sireva.unit_kerja uk ON uk.id = sk.unit_kerja_id
                INNER JOIN latest ON latest.record_id = ik.id::varchar
                                OR latest.record_id LIKE ik.id::varchar || '@%%'
                WHERE ik.is_active = true AND ik.deleted_at IS NULL AND sk.deleted_at IS NULL
                """.formatted(TW_ORD, LAPORAN_PEANTAUAN_DISETUJUI), (result, rowNumber) -> new IkuRow(result.getString("iku"),
                result.getString("unit"), result.getDouble("target"), result.getDouble("realisasi"), "kegiatan"),
                tahun, tahun);
    }

    public List<IkuRow> programIkus(int tahun) {
        int y = RenstraYears.clamp(tahun);
        return jdbcTemplate.query("""
                SELECT ip.nama AS iku,
                       COALESCE(
                         NULLIF(TRIM((SELECT string_agg(DISTINCT uk.nama, ', ' ORDER BY uk.nama)
                                      FROM sireva.sasaran_program_unit_kerja spuk
                                      JOIN sireva.unit_kerja uk ON spuk.unit_kerja_id = uk.id
                                      WHERE spuk.sasaran_program_id = sp.id)), ''),
                         NULLIF(TRIM(sp.pengampu), ''),
                         'Lainnya') AS unit,
                       COALESCE((SELECT tip.target FROM sireva.target_indikator_program tip
                                 WHERE tip.indikator_id = ip.id AND tip.tahun = ? LIMIT 1), 0) AS target,
                       COALESCE(lsp.realisasi, 0) AS realisasi
                FROM sireva.indikator_program ip
                JOIN sireva.sasaran_program sp ON sp.id = ip.sasaran_program_id
                LEFT JOIN sireva.laporan_sasaran_program lsp
                       ON lsp.indikator_id = ip.id AND lsp.sasaran_id = sp.id
                WHERE sp.deleted_at IS NULL
                """, (result, rowNumber) -> new IkuRow(result.getString("iku"), result.getString("unit"),
                result.getDouble("target"), result.getDouble("realisasi"), "program"), y);
    }

    public List<IkuRow> kegiatanIkus(int tahun) {
        int y = RenstraYears.clamp(tahun);
        return jdbcTemplate.query("""
                SELECT ik.nama_iku AS iku,
                       COALESCE(
                         NULLIF(TRIM(uk.nama), ''),
                         NULLIF(TRIM(sk.pengampu), ''),
                         'Lainnya') AS unit,
                       COALESCE((SELECT tik.target_nilai FROM sireva.target_indikator_kegiatan tik
                                 WHERE tik.id_iku = ik.id AND tik.tahun = ? LIMIT 1), 0) AS target,
                       COALESCE(lsk.realisasi, 0) AS realisasi
                FROM sireva.indikator_kinerja ik
                JOIN sireva.sasaran_kegiatan sk ON sk.id = ik.sk_id
                LEFT JOIN sireva.unit_kerja uk ON uk.id = sk.unit_kerja_id
                LEFT JOIN sireva.laporan_sasaran_kegiatan lsk
                       ON lsk.indikator_id = ik.id AND lsk.sasaran_id = sk.id
                WHERE ik.is_active = true AND ik.deleted_at IS NULL AND sk.deleted_at IS NULL
                """, (result, rowNumber) -> new IkuRow(result.getString("iku"), result.getString("unit"),
                result.getDouble("target"), result.getDouble("realisasi"), "kegiatan"), y);
    }

    private static void appendUnitKerjaFilter(StringBuilder sql, List<Object> args, String unitFilter) {
        if (unitFilter == null || unitFilter.isBlank()) {
            return;
        }
        String f = unitFilter.trim();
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
    }

    private long count(String sql) {
        return count(sql, new Object[0]);
    }

    private long count(String sql, Object... args) {
        Long value = jdbcTemplate.queryForObject(sql, Long.class, args);
        return value == null ? 0 : value;
    }

    /**
     * Master Renstra + PK (PK disetujui bila ada) per IKU — tanpa syarat laporan pemantauan.
     * Sumber target Renstra: {@code target_indikator_* .tahun}.
     */
    public List<IkuPeriodRow> masterRenstraPkRows(int tahun, Long unitKerjaId) {
        int y = RenstraYears.clamp(tahun);
        List<IkuPeriodRow> out = new ArrayList<>();
        if (unitKerjaId == null) {
            out.addAll(masterStrategisRenstraPkRows(y));
            out.addAll(masterProgramRenstraPkRows(y, null));
            out.addAll(masterKegiatanRenstraPkRows(y, null));
            return out;
        }
        out.addAll(masterProgramRenstraPkRows(y, unitKerjaId));
        out.addAll(masterKegiatanRenstraPkRows(y, unitKerjaId));
        return out;
    }

  /**
   * Target Renstra/PK tahun {@code tahun} untuk IKU yang pernah dilaporkan unit ini (pemantauan),
   * lalu angka master per tahun — agar 2025–2029 terisi meski laporan hanya ada di satu tahun.
   */
    public List<IkuPeriodRow> masterFromPemantauanUniverse(int tahun, String unitFilter) {
        if (unitFilter == null || unitFilter.isBlank()) {
            return List.of();
        }
        int y = RenstraYears.clamp(tahun);
        String like = "%" + unitFilter.trim().toLowerCase(Locale.ROOT) + "%";
        List<IkuPeriodRow> out = new ArrayList<>();
        out.addAll(masterProgramFromPemantauanUniverse(y, like, unitFilter));
        out.addAll(masterKegiatanFromPemantauanUniverse(y, like, unitFilter));
        return out;
    }

    private List<IkuPeriodRow> masterProgramFromPemantauanUniverse(int tahun, String like, String unitFilter) {
        return jdbcTemplate.query("""
                WITH universe AS (
                  SELECT DISTINCT TRIM(record_id) AS record_id
                  FROM sireva.kinerja_level_laporan
                  WHERE level = 'program'
                    AND LOWER(TRIM(unit_kerja_nama)) LIKE ?
                )
                SELECT ? AS unit,
                       0 AS realisasi,
                       COALESCE((
                         SELECT MAX(pu.target_disetujui)
                         FROM sireva.pk_usulan_indikator_program pu
                         JOIN sireva.unit_kerja ukp ON ukp.id = pu.unit_kerja_id
                         WHERE pu.indikator_program_id = ip.id
                           AND pu.tahun = ?
                           AND LOWER(TRIM(ukp.nama)) LIKE ?
                           AND LOWER(TRIM(pu.status)) = 'approved'
                           AND COALESCE(pu.target_disetujui, 0) > 0
                       ), 0) AS target_pk,
                       COALESCE(tip.target, 0) AS target_renstra
                FROM universe u
                JOIN sireva.indikator_program ip
                     ON u.record_id = ip.id::varchar OR u.record_id LIKE ip.id::varchar || '@%%'
                JOIN sireva.target_indikator_program tip
                     ON tip.indikator_id = ip.id AND tip.tahun = ?
                WHERE COALESCE(tip.target, 0) > 0
                """,
                (rs, rowNum) -> new IkuPeriodRow(rs.getString("unit"), rs.getDouble("realisasi"),
                        rs.getDouble("target_pk"), rs.getDouble("target_renstra")),
                like, unitFilter, tahun, like, tahun);
    }

    private List<IkuPeriodRow> masterKegiatanFromPemantauanUniverse(int tahun, String like, String unitFilter) {
        return jdbcTemplate.query("""
                WITH universe AS (
                  SELECT DISTINCT TRIM(record_id) AS record_id
                  FROM sireva.kinerja_level_laporan
                  WHERE level = 'kegiatan'
                    AND LOWER(TRIM(unit_kerja_nama)) LIKE ?
                )
                SELECT ? AS unit,
                       0 AS realisasi,
                       COALESCE((
                         SELECT MAX(pu.target_disetujui)
                         FROM sireva.pk_usulan_indikator_kegiatan pu
                         JOIN sireva.unit_kerja ukp ON ukp.id = pu.unit_kerja_id
                         WHERE pu.indikator_kinerja_id = ik.id
                           AND pu.tahun = ?
                           AND LOWER(TRIM(ukp.nama)) LIKE ?
                           AND LOWER(TRIM(pu.status)) = 'approved'
                           AND COALESCE(pu.target_disetujui, 0) > 0
                       ), 0) AS target_pk,
                       COALESCE(tik.target_nilai, 0) AS target_renstra
                FROM universe u
                JOIN sireva.indikator_kinerja ik
                     ON u.record_id = ik.id::varchar OR u.record_id LIKE ik.id::varchar || '@%%'
                JOIN sireva.target_indikator_kegiatan tik
                     ON tik.id_iku = ik.id AND tik.tahun = ?
                WHERE ik.deleted_at IS NULL AND ik.is_active = true
                  AND COALESCE(tik.target_nilai, 0) > 0
                """,
                (rs, rowNum) -> new IkuPeriodRow(rs.getString("unit"), rs.getDouble("realisasi"),
                        rs.getDouble("target_pk"), rs.getDouble("target_renstra")),
                like, unitFilter, tahun, like, tahun);
    }

    /** Master Renstra/PK level strategis (unit = pengampu sasaran atau LAN). */
    public List<IkuPeriodRow> masterStrategisRenstraPkRows(int tahun) {
        return jdbcTemplate.query("""
                SELECT COALESCE(NULLIF(TRIM(ss.pengampu), ''), 'Lembaga Administrasi Negara') AS unit,
                       0 AS realisasi,
                       COALESCE((
                         SELECT MAX(pu.target_disetujui)
                         FROM sireva.pk_usulan_indikator_strategis pu
                         WHERE pu.indikator_strategis_id = ik.id
                           AND pu.tahun = ?
                           AND LOWER(TRIM(pu.status)) = 'approved'
                           AND COALESCE(pu.target_disetujui, 0) > 0
                       ), 0) AS target_pk,
                       COALESCE(tis.target, 0) AS target_renstra
                FROM sireva.indikator_strategis ik
                JOIN sireva.sasaran_strategis ss ON ss.id = ik.sasaran_strategis_id
                JOIN sireva.target_indikator_strategis tis
                       ON tis.indikator_id = ik.id AND tis.tahun = ?
                WHERE ss.deleted_at IS NULL
                  AND COALESCE(tis.target, 0) > 0
                """,
                (rs, rowNum) -> new IkuPeriodRow(rs.getString("unit"), rs.getDouble("realisasi"),
                        rs.getDouble("target_pk"), rs.getDouble("target_renstra")),
                tahun, tahun);
    }

    private List<IkuPeriodRow> masterProgramRenstraPkRows(int tahun, Long unitKerjaId) {
        StringBuilder sql = new StringBuilder("""
                SELECT COALESCE(NULLIF(TRIM(uk.nama), ''), 'Lainnya') AS unit,
                       0 AS realisasi,
                       COALESCE((
                         SELECT MAX(pu.target_disetujui)
                         FROM sireva.pk_usulan_indikator_program pu
                         WHERE pu.indikator_program_id = ip.id
                           AND pu.tahun = ?
                           AND pu.unit_kerja_id = uk.id
                           AND LOWER(TRIM(pu.status)) = 'approved'
                           AND COALESCE(pu.target_disetujui, 0) > 0
                       ), 0) AS target_pk,
                       COALESCE(tip.target, 0) AS target_renstra
                FROM sireva.indikator_program ip
                JOIN sireva.sasaran_program sp ON sp.id = ip.sasaran_program_id
                JOIN sireva.target_indikator_program tip
                       ON tip.indikator_id = ip.id AND tip.tahun = ?
                JOIN sireva.unit_kerja uk ON uk.id = sp.unit_kerja_id
                WHERE sp.deleted_at IS NULL
                  AND COALESCE(tip.target, 0) > 0
                """);
        List<Object> args = new ArrayList<>();
        args.add(tahun);
        args.add(tahun);
        if (unitKerjaId != null) {
            sql.append(" AND ").append(SASARAN_PROGRAM_OWNED_BY_UNIT);
            args.add(unitKerjaId);
            args.add(unitKerjaId);
        }
        return jdbcTemplate.query(sql.toString(),
                (rs, rowNum) -> new IkuPeriodRow(rs.getString("unit"), rs.getDouble("realisasi"),
                        rs.getDouble("target_pk"), rs.getDouble("target_renstra")),
                args.toArray());
    }

    private List<IkuPeriodRow> masterKegiatanRenstraPkRows(int tahun, Long unitKerjaId) {
        StringBuilder sql = new StringBuilder("""
                SELECT COALESCE(NULLIF(TRIM(uk.nama), ''), 'Lainnya') AS unit,
                       0 AS realisasi,
                       COALESCE((
                         SELECT MAX(pu.target_disetujui)
                         FROM sireva.pk_usulan_indikator_kegiatan pu
                         WHERE pu.indikator_kinerja_id = ik.id
                           AND pu.tahun = ?
                           AND pu.unit_kerja_id = uk.id
                           AND LOWER(TRIM(pu.status)) = 'approved'
                           AND COALESCE(pu.target_disetujui, 0) > 0
                       ), 0) AS target_pk,
                       COALESCE(tik.target_nilai, 0) AS target_renstra
                FROM sireva.indikator_kinerja ik
                JOIN sireva.sasaran_kegiatan sk ON sk.id = ik.sk_id
                JOIN sireva.unit_kerja uk ON uk.id = sk.unit_kerja_id
                JOIN sireva.target_indikator_kegiatan tik
                       ON tik.id_iku = ik.id AND tik.tahun = ?
                WHERE ik.deleted_at IS NULL AND sk.deleted_at IS NULL AND ik.is_active = true
                  AND COALESCE(tik.target_nilai, 0) > 0
                """);
        List<Object> args = new ArrayList<>();
        args.add(tahun);
        args.add(tahun);
        if (unitKerjaId != null) {
            sql.append(" AND uk.id = ?");
            args.add(unitKerjaId);
        }
        return jdbcTemplate.query(sql.toString(),
                (rs, rowNum) -> new IkuPeriodRow(rs.getString("unit"), rs.getDouble("realisasi"),
                        rs.getDouble("target_pk"), rs.getDouble("target_renstra")),
                args.toArray());
    }

    /** Metric SS/SP/SK per periode untuk grafik unit (triwulan null = TW terakhir disetujui per IKU). */
    public List<IkuPeriodRow> ikuPeriodMetrics(int tahun, String triwulan) {
        int y = RenstraYears.clamp(tahun);
        String tw = normalizeTriwulanFilter(triwulan);
        List<IkuPeriodRow> out = new ArrayList<>();
        if (hasLevelLaporan(y, "program")) {
            out.addAll(programIkuPeriodRows(y, tw));
        }
        if (hasLevelLaporan(y, "kegiatan")) {
            out.addAll(kegiatanIkuPeriodRows(y, tw));
        }
        if (hasLevelLaporan(y, "strategis")) {
            out.addAll(strategisIkuPeriodRows(y, tw));
        }
        return out;
    }

    private static String normalizeTriwulanFilter(String triwulan) {
        if (triwulan == null || triwulan.isBlank()) {
            return null;
        }
        String t = triwulan.trim().toUpperCase();
        if (t.startsWith("TW")) {
            t = t.replace("TW", "").trim();
        }
        return switch (t) {
            case "1", "I" -> "I";
            case "2", "II" -> "II";
            case "3", "III" -> "III";
            case "4", "IV" -> "IV";
            default -> triwulan.trim();
        };
    }

    private List<IkuPeriodRow> programIkuPeriodRows(int tahun, String triwulan) {
        if (triwulan == null) {
            return jdbcTemplate.query("""
                    WITH ranked AS (
                      SELECT record_id,
                             COALESCE(NULLIF(TRIM(unit_kerja_nama), ''), 'Lainnya') AS unit_tw,
                             COALESCE(realisasi, 0) AS realisasi_tw,
                             COALESCE(target_pk_disetujui, 0) AS target_pk,
                             ROW_NUMBER() OVER (
                               PARTITION BY record_id
                               ORDER BY %s DESC
                             ) AS rn
                      FROM sireva.kinerja_level_laporan
                      WHERE tahun = ? AND level = 'program'
                        AND %s
                    ),
                    latest AS (SELECT * FROM ranked WHERE rn = 1)
                    SELECT COALESCE(
                             NULLIF(TRIM(latest.unit_tw), ''),
                             NULLIF(TRIM((SELECT string_agg(DISTINCT uk.nama, ', ' ORDER BY uk.nama)
                                        FROM sireva.sasaran_program_unit_kerja spuk
                                        JOIN sireva.unit_kerja uk ON spuk.unit_kerja_id = uk.id
                                        WHERE spuk.sasaran_program_id = sp.id)), ''),
                             NULLIF(TRIM(sp.pengampu), ''),
                             'Lainnya') AS unit,
                           COALESCE(latest.realisasi_tw, 0) AS realisasi,
                           COALESCE(NULLIF(latest.target_pk, 0), 0) AS target_pk,
                           COALESCE((SELECT tip.target FROM sireva.target_indikator_program tip
                                     WHERE tip.indikator_id = ip.id AND tip.tahun = ? LIMIT 1), 0) AS target_renstra
                    FROM sireva.indikator_program ip
                    JOIN sireva.sasaran_program sp ON sp.id = ip.sasaran_program_id
                    INNER JOIN latest ON latest.record_id = ip.id::varchar
                                    OR latest.record_id LIKE ip.id::varchar || '@%%'
                    WHERE sp.deleted_at IS NULL
                    """.formatted(TW_ORD, LAPORAN_PEANTAUAN_DISETUJUI),
                    (rs, rowNum) -> new IkuPeriodRow(rs.getString("unit"), rs.getDouble("realisasi"),
                            rs.getDouble("target_pk"), rs.getDouble("target_renstra")),
                    tahun, tahun);
        }
        return jdbcTemplate.query("""
                SELECT COALESCE(
                         NULLIF(TRIM(kl.unit_kerja_nama), ''),
                         NULLIF(TRIM(uk.nama), ''),
                         NULLIF(TRIM(sp.pengampu), ''),
                         'Lainnya') AS unit,
                       COALESCE(kl.realisasi, 0) AS realisasi,
                       COALESCE(NULLIF(kl.target_pk_disetujui, 0), 0) AS target_pk,
                       COALESCE((SELECT tip.target FROM sireva.target_indikator_program tip
                                 WHERE tip.indikator_id = ip.id AND tip.tahun = ? LIMIT 1), 0) AS target_renstra
                FROM sireva.kinerja_level_laporan kl
                JOIN sireva.indikator_program ip
                     ON kl.record_id = ip.id::varchar OR kl.record_id LIKE ip.id::varchar || '@%%'
                JOIN sireva.sasaran_program sp ON sp.id = ip.sasaran_program_id
                LEFT JOIN sireva.sasaran_program_unit_kerja spuk ON spuk.sasaran_program_id = sp.id
                LEFT JOIN sireva.unit_kerja uk ON uk.id = spuk.unit_kerja_id
                WHERE kl.tahun = ? AND kl.level = 'program' AND kl.triwulan = ?
                  AND %s AND sp.deleted_at IS NULL
                """.formatted(LAPORAN_PEANTAUAN_DISETUJUI),
                (rs, rowNum) -> new IkuPeriodRow(rs.getString("unit"), rs.getDouble("realisasi"),
                        rs.getDouble("target_pk"), rs.getDouble("target_renstra")),
                tahun, tahun, triwulan);
    }

    private List<IkuPeriodRow> kegiatanIkuPeriodRows(int tahun, String triwulan) {
        if (triwulan == null) {
            return jdbcTemplate.query("""
                    WITH ranked AS (
                      SELECT record_id,
                             COALESCE(NULLIF(TRIM(unit_kerja_nama), ''), 'Lainnya') AS unit_tw,
                             COALESCE(realisasi, 0) AS realisasi_tw,
                             COALESCE(target_pk_disetujui, 0) AS target_pk,
                             ROW_NUMBER() OVER (
                               PARTITION BY record_id
                               ORDER BY %s DESC
                             ) AS rn
                      FROM sireva.kinerja_level_laporan
                      WHERE tahun = ? AND level = 'kegiatan'
                        AND %s
                    ),
                    latest AS (SELECT * FROM ranked WHERE rn = 1)
                    SELECT COALESCE(
                             NULLIF(TRIM(latest.unit_tw), ''),
                             NULLIF(TRIM(uk.nama), ''),
                             NULLIF(TRIM(sk.pengampu), ''),
                             'Lainnya') AS unit,
                           COALESCE(latest.realisasi_tw, 0) AS realisasi,
                           COALESCE(NULLIF(latest.target_pk, 0), 0) AS target_pk,
                           COALESCE((SELECT tik.target_nilai FROM sireva.target_indikator_kegiatan tik
                                     WHERE tik.id_iku = ik.id AND tik.tahun = ? LIMIT 1), 0) AS target_renstra
                    FROM sireva.indikator_kinerja ik
                    JOIN sireva.sasaran_kegiatan sk ON sk.id = ik.sk_id
                    LEFT JOIN sireva.unit_kerja uk ON uk.id = sk.unit_kerja_id
                    INNER JOIN latest ON latest.record_id = ik.id::varchar
                                    OR latest.record_id LIKE ik.id::varchar || '@%%'
                    WHERE ik.is_active = true AND ik.deleted_at IS NULL AND sk.deleted_at IS NULL
                    """.formatted(TW_ORD, LAPORAN_PEANTAUAN_DISETUJUI),
                    (rs, rowNum) -> new IkuPeriodRow(rs.getString("unit"), rs.getDouble("realisasi"),
                            rs.getDouble("target_pk"), rs.getDouble("target_renstra")),
                    tahun, tahun);
        }
        return jdbcTemplate.query("""
                SELECT COALESCE(
                         NULLIF(TRIM(kl.unit_kerja_nama), ''),
                         NULLIF(TRIM(uk.nama), ''),
                         NULLIF(TRIM(sk.pengampu), ''),
                         'Lainnya') AS unit,
                       COALESCE(kl.realisasi, 0) AS realisasi,
                       COALESCE(NULLIF(kl.target_pk_disetujui, 0), 0) AS target_pk,
                       COALESCE((SELECT tik.target_nilai FROM sireva.target_indikator_kegiatan tik
                                 WHERE tik.id_iku = ik.id AND tik.tahun = ? LIMIT 1), 0) AS target_renstra
                FROM sireva.kinerja_level_laporan kl
                JOIN sireva.indikator_kinerja ik
                     ON kl.record_id = ik.id::varchar OR kl.record_id LIKE ik.id::varchar || '@%%'
                JOIN sireva.sasaran_kegiatan sk ON sk.id = ik.sk_id
                LEFT JOIN sireva.unit_kerja uk ON uk.id = sk.unit_kerja_id
                WHERE kl.tahun = ? AND kl.level = 'kegiatan' AND kl.triwulan = ?
                  AND %s AND ik.is_active = true AND ik.deleted_at IS NULL AND sk.deleted_at IS NULL
                """.formatted(LAPORAN_PEANTAUAN_DISETUJUI),
                (rs, rowNum) -> new IkuPeriodRow(rs.getString("unit"), rs.getDouble("realisasi"),
                        rs.getDouble("target_pk"), rs.getDouble("target_renstra")),
                tahun, tahun, triwulan);
    }

    private List<IkuPeriodRow> strategisIkuPeriodRows(int tahun, String triwulan) {
        if (triwulan == null) {
            return jdbcTemplate.query("""
                    WITH ranked AS (
                      SELECT record_id,
                             COALESCE(NULLIF(TRIM(unit_kerja_nama), ''), 'Lembaga Administrasi Negara') AS unit_tw,
                             COALESCE(realisasi, 0) AS realisasi_tw,
                             COALESCE(target_pk_disetujui, 0) AS target_pk,
                             ROW_NUMBER() OVER (
                               PARTITION BY record_id
                               ORDER BY %s DESC
                             ) AS rn
                      FROM sireva.kinerja_level_laporan
                      WHERE tahun = ? AND level = 'strategis'
                        AND %s
                    ),
                    latest AS (SELECT * FROM ranked WHERE rn = 1)
                    SELECT COALESCE(
                             NULLIF(TRIM(latest.unit_tw), ''),
                             NULLIF(TRIM(ss.pengampu), ''),
                             'Lembaga Administrasi Negara') AS unit,
                           COALESCE(latest.realisasi_tw, 0) AS realisasi,
                           COALESCE(NULLIF(latest.target_pk, 0), 0) AS target_pk,
                           COALESCE((SELECT t.target FROM sireva.target_indikator_strategis t
                                     WHERE t.indikator_id = COALESCE(ik.id, iss.id) AND t.tahun = ? LIMIT 1), 0) AS target_renstra
                    FROM latest
                    LEFT JOIN sireva.indikator_sasaran_strategis iss
                           ON latest.record_id = iss.id::varchar
                           OR latest.record_id LIKE iss.id::varchar || '@%%'
                    LEFT JOIN sireva.indikator_strategis ik
                           ON latest.record_id = ik.id::varchar
                           OR latest.record_id LIKE ik.id::varchar || '@%%'
                    LEFT JOIN sireva.sasaran_strategis ss
                           ON ss.id = COALESCE(iss.ss_id, ik.sasaran_strategis_id)
                    """.formatted(TW_ORD, LAPORAN_PEANTAUAN_DISETUJUI),
                    (rs, rowNum) -> new IkuPeriodRow(rs.getString("unit"), rs.getDouble("realisasi"),
                            rs.getDouble("target_pk"), rs.getDouble("target_renstra")),
                    tahun, tahun);
        }
        return jdbcTemplate.query("""
                SELECT COALESCE(
                         NULLIF(TRIM(kl.unit_kerja_nama), ''),
                         NULLIF(TRIM(ss.pengampu), ''),
                         'Lembaga Administrasi Negara') AS unit,
                       COALESCE(kl.realisasi, 0) AS realisasi,
                       COALESCE(NULLIF(kl.target_pk_disetujui, 0), 0) AS target_pk,
                       COALESCE((SELECT t.target FROM sireva.target_indikator_strategis t
                                 WHERE t.indikator_id = COALESCE(ik.id, iss.id) AND t.tahun = ? LIMIT 1), 0) AS target_renstra
                FROM sireva.kinerja_level_laporan kl
                LEFT JOIN sireva.indikator_sasaran_strategis iss
                       ON kl.record_id = iss.id::varchar OR kl.record_id LIKE iss.id::varchar || '@%%'
                LEFT JOIN sireva.indikator_strategis ik
                       ON kl.record_id = ik.id::varchar OR kl.record_id LIKE ik.id::varchar || '@%%'
                LEFT JOIN sireva.sasaran_strategis ss
                       ON ss.id = COALESCE(iss.ss_id, ik.sasaran_strategis_id)
                WHERE kl.tahun = ? AND kl.level = 'strategis' AND kl.triwulan = ?
                  AND %s
                """.formatted(LAPORAN_PEANTAUAN_DISETUJUI),
                (rs, rowNum) -> new IkuPeriodRow(rs.getString("unit"), rs.getDouble("realisasi"),
                        rs.getDouble("target_pk"), rs.getDouble("target_renstra")),
                tahun, tahun, triwulan);
    }

    /** Meta IKU per unit untuk drill-down dashboard (dikelompokkan per sasaran di service). */
    public record UnitIndicatorMeta(
            String level,
            long indikatorId,
            String kodeIku,
            String namaIku,
            String kodeSasaran,
            String namaSasaran,
            int sasaranUrut) {
        String recordId() {
            return String.valueOf(indikatorId);
        }
    }

    public record LaporanTwPoint(String level, String recordId, String triwulan, double realisasi, double targetPk) {
    }

  /** Hanya IKU yang sudah ada usulan PK (proposed/approved) atau laporan pemantauan tahun ini. */
    public List<UnitIndicatorMeta> listUnitIndicators(String unitFilter, Long unitKerjaId, int tahun) {
        List<UnitIndicatorMeta> out = new ArrayList<>();
        if (unitKerjaId != null) {
            out.addAll(listProgramIndicatorsEngaged(unitKerjaId, tahun));
            out.addAll(listKegiatanIndicatorsEngaged(unitKerjaId, tahun));
        }
        if (unitFilter != null && isLembagaInstitutionName(unitFilter)) {
            out.addAll(listStrategisIndicatorsEngaged(tahun));
        }
        return out;
    }

    private static boolean isLembagaInstitutionName(String unitFilter) {
        String u = unitFilter.trim().toLowerCase(Locale.ROOT);
        return u.contains("lembaga administrasi negara") || u.equals("lan");
    }

    private List<UnitIndicatorMeta> listStrategisIndicatorsEngaged(int tahun) {
        return jdbcTemplate.query("""
                SELECT level, indikator_id, kode_iku, nama_iku, kode_sasaran, nama_sasaran, sasaran_urut
                FROM (
                  SELECT 'strategis' AS level,
                         ik.id AS indikator_id,
                         COALESCE(NULLIF(TRIM(ik.kode), ''), 'SS.' || ik.id) AS kode_iku,
                         COALESCE(NULLIF(TRIM(ik.nama), ''), 'Indikator strategis') AS nama_iku,
                         ss.kode_ss AS kode_sasaran,
                         ss.nama_ss AS nama_sasaran,
                         COALESCE(ss.nomor_urut, 0) AS sasaran_urut
                  FROM sireva.indikator_strategis ik
                  JOIN sireva.sasaran_strategis ss ON ss.id = ik.sasaran_strategis_id
                  WHERE ss.deleted_at IS NULL
                    AND (
                      EXISTS (
                        SELECT 1 FROM sireva.pk_usulan_indikator_strategis pu
                        WHERE pu.indikator_strategis_id = ik.id AND pu.tahun = ?
                          AND %s
                      )
                      OR EXISTS (
                        SELECT 1 FROM sireva.kinerja_level_laporan kl
                        WHERE kl.tahun = ? AND kl.level = 'strategis'
                          AND %s
                          AND (kl.record_id = ik.id::varchar OR kl.record_id LIKE ik.id::varchar || '@%%')
                      )
                    )
                  UNION ALL
                  SELECT 'strategis',
                         iss.id,
                         COALESCE(NULLIF(TRIM(iss.kode_indikator), ''), 'SS.' || iss.id),
                         COALESCE(NULLIF(TRIM(iss.nama_indikator), ''), 'Indikator strategis'),
                         ss.kode_ss,
                         ss.nama_ss,
                         COALESCE(ss.nomor_urut, 0)
                  FROM sireva.indikator_sasaran_strategis iss
                  JOIN sireva.sasaran_strategis ss ON ss.id = iss.ss_id
                  WHERE ss.deleted_at IS NULL
                    AND EXISTS (
                      SELECT 1 FROM sireva.kinerja_level_laporan kl
                      WHERE kl.tahun = ? AND kl.level = 'strategis'
                        AND %s
                        AND (kl.record_id = iss.id::varchar OR kl.record_id LIKE iss.id::varchar || '@%%')
                    )
                ) q
                ORDER BY sasaran_urut, kode_iku, indikator_id
                """.formatted(ENGAGED_WORKFLOW, ENGAGED_WORKFLOW, ENGAGED_WORKFLOW),
                (rs, rowNum) -> new UnitIndicatorMeta(
                rs.getString("level"),
                rs.getLong("indikator_id"),
                rs.getString("kode_iku"),
                rs.getString("nama_iku"),
                rs.getString("kode_sasaran"),
                rs.getString("nama_sasaran"),
                rs.getInt("sasaran_urut")),
                tahun, tahun, tahun);
    }

    private List<UnitIndicatorMeta> listProgramIndicatorsEngaged(long unitKerjaId, int tahun) {
        return jdbcTemplate.query("""
                SELECT 'program' AS level,
                       ip.id AS indikator_id,
                       COALESCE(NULLIF(TRIM(ip.kode), ''), 'SP.' || ip.id) AS kode_iku,
                       COALESCE(NULLIF(TRIM(ip.nama), ''), 'Indikator program') AS nama_iku,
                       sp.kode_sp AS kode_sasaran,
                       sp.nama_sp AS nama_sasaran,
                       COALESCE(sp.nomor_urut, 0) AS sasaran_urut
                FROM sireva.indikator_program ip
                JOIN sireva.sasaran_program sp ON sp.id = ip.sasaran_program_id
                WHERE sp.deleted_at IS NULL
                  AND %s
                  AND (
                    EXISTS (
                      SELECT 1 FROM sireva.pk_usulan_indikator_program pu
                      WHERE pu.indikator_program_id = ip.id AND pu.tahun = ?
                        AND pu.unit_kerja_id = ?
                        AND %s
                    )
                    OR EXISTS (
                      SELECT 1 FROM sireva.kinerja_level_laporan kl
                      WHERE kl.tahun = ? AND kl.level = 'program'
                        AND %s
                        AND (kl.record_id = ip.id::varchar OR kl.record_id LIKE ip.id::varchar || '@%%')
                        AND %s
                    )
                  )
                ORDER BY sp.nomor_urut, ip.kode, ip.id
                """.formatted(SASARAN_PROGRAM_OWNED_BY_UNIT, ENGAGED_WORKFLOW, ENGAGED_WORKFLOW,
                KINERJA_LAPORAN_UNIT_MATCH_KL),
                (rs, rowNum) -> new UnitIndicatorMeta(
                rs.getString("level"),
                rs.getLong("indikator_id"),
                rs.getString("kode_iku"),
                rs.getString("nama_iku"),
                rs.getString("kode_sasaran"),
                rs.getString("nama_sasaran"),
                rs.getInt("sasaran_urut")),
                unitKerjaId, unitKerjaId, tahun, unitKerjaId, tahun, unitKerjaId, unitKerjaId, unitKerjaId);
    }

    private List<UnitIndicatorMeta> listKegiatanIndicatorsEngaged(long unitKerjaId, int tahun) {
        return jdbcTemplate.query("""
                SELECT 'kegiatan' AS level,
                       ik.id AS indikator_id,
                       COALESCE(NULLIF(TRIM(ik.kode_iku), ''), 'SK.' || ik.id) AS kode_iku,
                       COALESCE(NULLIF(TRIM(ik.nama_iku), ''), 'Indikator kegiatan') AS nama_iku,
                       sk.kode_sk AS kode_sasaran,
                       sk.nama_sk AS nama_sasaran,
                       COALESCE(sk.nomor_urut, 0) AS sasaran_urut
                FROM sireva.indikator_kinerja ik
                JOIN sireva.sasaran_kegiatan sk ON sk.id = ik.sk_id
                WHERE ik.is_active = true
                  AND ik.deleted_at IS NULL
                  AND sk.deleted_at IS NULL
                  AND sk.unit_kerja_id = ?
                  AND (
                    EXISTS (
                      SELECT 1 FROM sireva.pk_usulan_indikator_kegiatan pu
                      WHERE pu.indikator_kinerja_id = ik.id AND pu.tahun = ?
                        AND pu.unit_kerja_id = ?
                        AND %s
                    )
                    OR EXISTS (
                      SELECT 1 FROM sireva.kinerja_level_laporan kl
                      WHERE kl.tahun = ? AND kl.level = 'kegiatan'
                        AND %s
                        AND (kl.record_id = ik.id::varchar OR kl.record_id LIKE ik.id::varchar || '@%%')
                        AND %s
                    )
                  )
                ORDER BY sk.nomor_urut, ik.kode_iku, ik.id
                """.formatted(ENGAGED_WORKFLOW, ENGAGED_WORKFLOW, KINERJA_LAPORAN_UNIT_MATCH_KL),
                (rs, rowNum) -> new UnitIndicatorMeta(
                rs.getString("level"),
                rs.getLong("indikator_id"),
                rs.getString("kode_iku"),
                rs.getString("nama_iku"),
                rs.getString("kode_sasaran"),
                rs.getString("nama_sasaran"),
                rs.getInt("sasaran_urut")),
                unitKerjaId, tahun, unitKerjaId, tahun, unitKerjaId, unitKerjaId, unitKerjaId);
    }

    /** Satu kueri per level — semua laporan disetujui unit (tanpa ratusan OR per indikator). */
    public List<LaporanTwPoint> laporanTwApprovedForUnit(int tahun, String level, Long unitKerjaId) {
        if (unitKerjaId == null && !"strategis".equals(level)) {
            return List.of();
        }
        List<Object> args = new ArrayList<>();
        args.add(tahun);
        args.add(level);
        String unitSql = "";
        if (unitKerjaId != null) {
            unitSql = " AND " + KINERJA_LAPORAN_UNIT_MATCH;
            bindKinerjaLaporanUnit(args, unitKerjaId);
        }
        String sql = """
                WITH ranked AS (
                  SELECT level, record_id, triwulan,
                         COALESCE(realisasi, 0) AS realisasi,
                         COALESCE(NULLIF(target_pk_disetujui, 0), 0) AS target_pk,
                         ROW_NUMBER() OVER (
                           PARTITION BY record_id, triwulan
                           ORDER BY %s DESC, updated_at DESC NULLS LAST, id DESC
                         ) AS rn
                  FROM sireva.kinerja_level_laporan
                  WHERE tahun = ? AND level = ?
                    AND %s
                    %s
                )
                SELECT level, record_id, triwulan, realisasi, target_pk
                FROM ranked WHERE rn = 1
                """.formatted(TW_ORD, LAPORAN_PEANTAUAN_DISETUJUI, unitSql);
        return jdbcTemplate.query(sql, (rs, rowNum) -> new LaporanTwPoint(
                rs.getString("level"),
                rs.getString("record_id"),
                rs.getString("triwulan"),
                rs.getDouble("realisasi"),
                rs.getDouble("target_pk")), args.toArray());
    }

    public List<LaporanTwPoint> laporanTwApprovedForIndicators(int tahun, String level, List<Long> indikatorIds,
            Long unitKerjaId) {
        if (indikatorIds == null || indikatorIds.isEmpty()) {
            return List.of();
        }
        StringBuilder cond = new StringBuilder();
        List<Object> args = new ArrayList<>();
        args.add(tahun);
        args.add(level);
        for (int i = 0; i < indikatorIds.size(); i++) {
            if (i > 0) {
                cond.append(" OR ");
            }
            long id = indikatorIds.get(i);
            cond.append("(record_id = ? OR record_id LIKE ?)");
            args.add(String.valueOf(id));
            args.add(id + "@%");
        }
        String unitSql = "";
        if (unitKerjaId != null) {
            unitSql = " AND " + KINERJA_LAPORAN_UNIT_MATCH;
            bindKinerjaLaporanUnit(args, unitKerjaId);
        }
        String sql = """
                WITH ranked AS (
                  SELECT level, record_id, triwulan,
                         COALESCE(realisasi, 0) AS realisasi,
                         COALESCE(NULLIF(target_pk_disetujui, 0), 0) AS target_pk,
                         ROW_NUMBER() OVER (
                           PARTITION BY record_id, triwulan
                           ORDER BY %s DESC, updated_at DESC NULLS LAST, id DESC
                         ) AS rn
                  FROM sireva.kinerja_level_laporan
                  WHERE tahun = ? AND level = ?
                    AND %s
                    AND (%s)
                    %s
                )
                SELECT level, record_id, triwulan, realisasi, target_pk
                FROM ranked WHERE rn = 1
                """.formatted(TW_ORD, LAPORAN_PEANTAUAN_DISETUJUI, cond, unitSql);
        return jdbcTemplate.query(sql, (rs, rowNum) -> new LaporanTwPoint(
                rs.getString("level"),
                rs.getString("record_id"),
                rs.getString("triwulan"),
                rs.getDouble("realisasi"),
                rs.getDouble("target_pk")), args.toArray());
    }

    public double renstraStrategis(long indikatorId, int tahun) {
        Double v = jdbcTemplate.query("""
                SELECT COALESCE(t.target, 0)
                FROM sireva.target_indikator_strategis t
                WHERE t.tahun = ? AND t.indikator_id = ?
                LIMIT 1
                """, rs -> rs.next() ? rs.getDouble(1) : 0.0, tahun, indikatorId);
        if (v != null && v > 0) {
            return v;
        }
        return jdbcTemplate.query("""
                SELECT COALESCE(t.target, 0)
                FROM sireva.target_indikator_strategis t
                JOIN sireva.indikator_sasaran_strategis iss ON iss.id = t.indikator_id
                WHERE t.tahun = ? AND iss.id = ?
                LIMIT 1
                """, rs -> rs.next() ? rs.getDouble(1) : 0.0, tahun, indikatorId);
    }

    public double renstraProgram(long indikatorId, int tahun) {
        Double v = jdbcTemplate.query("""
                SELECT COALESCE(target, 0) FROM sireva.target_indikator_program
                WHERE indikator_id = ? AND tahun = ? LIMIT 1
                """, rs -> rs.next() ? rs.getDouble(1) : 0.0, indikatorId, tahun);
        return v == null ? 0 : v;
    }

    public double renstraKegiatan(long indikatorId, int tahun) {
        Double v = jdbcTemplate.query("""
                SELECT COALESCE(target_nilai, 0) FROM sireva.target_indikator_kegiatan
                WHERE id_iku = ? AND tahun = ? LIMIT 1
                """, rs -> rs.next() ? rs.getDouble(1) : 0.0, indikatorId, tahun);
        return v == null ? 0 : v;
    }

    public double pkApprovedStrategis(long indikatorId, int tahun) {
        Double v = jdbcTemplate.query("""
                SELECT COALESCE(MAX(target_disetujui), 0)
                FROM sireva.pk_usulan_indikator_strategis
                WHERE indikator_strategis_id = ? AND tahun = ?
                  AND LOWER(TRIM(status)) = 'approved'
                  AND COALESCE(target_disetujui, 0) > 0
                """, rs -> rs.next() ? rs.getDouble(1) : 0.0, indikatorId, tahun);
        return v == null ? 0 : v;
    }

    public double pkApprovedProgram(long indikatorId, int tahun, Long unitKerjaId) {
        List<Object> args = new ArrayList<>();
        StringBuilder sql = new StringBuilder("""
                SELECT COALESCE(MAX(target_disetujui), 0)
                FROM sireva.pk_usulan_indikator_program
                WHERE indikator_program_id = ? AND tahun = ?
                  AND LOWER(TRIM(status)) = 'approved'
                  AND COALESCE(target_disetujui, 0) > 0
                """);
        args.add(indikatorId);
        args.add(tahun);
        if (unitKerjaId != null) {
            sql.append(" AND unit_kerja_id = ?");
            args.add(unitKerjaId);
        }
        Double v = jdbcTemplate.query(sql.toString(), rs -> rs.next() ? rs.getDouble(1) : 0.0, args.toArray());
        return v == null ? 0 : v;
    }

    public double pkApprovedKegiatan(long indikatorId, int tahun, Long unitKerjaId) {
        List<Object> args = new ArrayList<>();
        StringBuilder sql = new StringBuilder("""
                SELECT COALESCE(MAX(target_disetujui), 0)
                FROM sireva.pk_usulan_indikator_kegiatan
                WHERE indikator_kinerja_id = ? AND tahun = ?
                  AND LOWER(TRIM(status)) = 'approved'
                  AND COALESCE(target_disetujui, 0) > 0
                """);
        args.add(indikatorId);
        args.add(tahun);
        if (unitKerjaId != null) {
            sql.append(" AND unit_kerja_id = ?");
            args.add(unitKerjaId);
        }
        Double v = jdbcTemplate.query(sql.toString(), rs -> rs.next() ? rs.getDouble(1) : 0.0, args.toArray());
        return v == null ? 0 : v;
    }

    public boolean hasApprovedLaporan(int tahun, String level, long indikatorId, Long unitKerjaId) {
        List<Object> args = new ArrayList<>();
        args.add(tahun);
        args.add(level);
        args.add(String.valueOf(indikatorId));
        args.add(indikatorId + "@%");
        StringBuilder sql = new StringBuilder("""
                SELECT COUNT(*) FROM sireva.kinerja_level_laporan
                WHERE tahun = ? AND level = ?
                  AND %s
                  AND (record_id = ? OR record_id LIKE ?)
                """.formatted(LAPORAN_PEANTAUAN_DISETUJUI));
        if (unitKerjaId != null) {
            sql.append(" AND ").append(KINERJA_LAPORAN_UNIT_MATCH);
            bindKinerjaLaporanUnit(args, unitKerjaId);
        }
        Integer n = jdbcTemplate.queryForObject(sql.toString(), Integer.class, args.toArray());
        return n != null && n > 0;
    }

    public boolean hasEngagedLaporan(int tahun, String level, long indikatorId, Long unitKerjaId) {
        List<Object> args = new ArrayList<>();
        args.add(tahun);
        args.add(level);
        args.add(String.valueOf(indikatorId));
        args.add(indikatorId + "@%");
        StringBuilder sql = new StringBuilder("""
                SELECT COUNT(*) FROM sireva.kinerja_level_laporan
                WHERE tahun = ? AND level = ?
                  AND %s
                  AND (record_id = ? OR record_id LIKE ?)
                """.formatted(ENGAGED_WORKFLOW));
        if (unitKerjaId != null) {
            sql.append(" AND ").append(KINERJA_LAPORAN_UNIT_MATCH);
            bindKinerjaLaporanUnit(args, unitKerjaId);
        }
        Integer n = jdbcTemplate.queryForObject(sql.toString(), Integer.class, args.toArray());
        return n != null && n > 0;
    }

    /** Target PK untuk chart jika belum ada laporan: disetujui dulu, lalu usulan diajukan. */
    public double pkEngagedTarget(String level, long indikatorId, int tahun, Long unitKerjaId) {
        return switch (level) {
            case "strategis" -> pkEngagedStrategis(indikatorId, tahun);
            case "program" -> pkEngagedProgram(indikatorId, tahun, unitKerjaId);
            case "kegiatan" -> pkEngagedKegiatan(indikatorId, tahun, unitKerjaId);
            default -> 0;
        };
    }

    private double pkEngagedStrategis(long indikatorId, int tahun) {
        Double v = jdbcTemplate.query("""
                SELECT COALESCE(
                  MAX(CASE WHEN LOWER(TRIM(status)) = 'approved'
                           THEN NULLIF(target_disetujui, 0) END),
                  MAX(CASE WHEN LOWER(TRIM(status)) = 'proposed'
                           THEN NULLIF(target_usulan, 0) END),
                  0)
                FROM sireva.pk_usulan_indikator_strategis
                WHERE indikator_strategis_id = ? AND tahun = ?
                  AND LOWER(TRIM(status)) IN ('proposed', 'approved')
                """, rs -> rs.next() ? rs.getDouble(1) : 0.0, indikatorId, tahun);
        return v == null ? 0 : v;
    }

    private double pkEngagedProgram(long indikatorId, int tahun, Long unitKerjaId) {
        List<Object> args = new ArrayList<>();
        args.add(indikatorId);
        args.add(tahun);
        StringBuilder sql = new StringBuilder("""
                SELECT COALESCE(
                  MAX(CASE WHEN LOWER(TRIM(status)) = 'approved'
                           THEN NULLIF(target_disetujui, 0) END),
                  MAX(CASE WHEN LOWER(TRIM(status)) = 'proposed'
                           THEN NULLIF(target_usulan, 0) END),
                  0)
                FROM sireva.pk_usulan_indikator_program
                WHERE indikator_program_id = ? AND tahun = ?
                  AND LOWER(TRIM(status)) IN ('proposed', 'approved')
                """);
        if (unitKerjaId != null) {
            sql.append(" AND unit_kerja_id = ?");
            args.add(unitKerjaId);
        }
        Double v = jdbcTemplate.query(sql.toString(), rs -> rs.next() ? rs.getDouble(1) : 0.0, args.toArray());
        return v == null ? 0 : v;
    }

    private double pkEngagedKegiatan(long indikatorId, int tahun, Long unitKerjaId) {
        List<Object> args = new ArrayList<>();
        args.add(indikatorId);
        args.add(tahun);
        StringBuilder sql = new StringBuilder("""
                SELECT COALESCE(
                  MAX(CASE WHEN LOWER(TRIM(status)) = 'approved'
                           THEN NULLIF(target_disetujui, 0) END),
                  MAX(CASE WHEN LOWER(TRIM(status)) = 'proposed'
                           THEN NULLIF(target_usulan, 0) END),
                  0)
                FROM sireva.pk_usulan_indikator_kegiatan
                WHERE indikator_kinerja_id = ? AND tahun = ?
                  AND LOWER(TRIM(status)) IN ('proposed', 'approved')
                """);
        if (unitKerjaId != null) {
            sql.append(" AND unit_kerja_id = ?");
            args.add(unitKerjaId);
        }
        Double v = jdbcTemplate.query(sql.toString(), rs -> rs.next() ? rs.getDouble(1) : 0.0, args.toArray());
        return v == null ? 0 : v;
    }

    public java.util.Set<Long> approvedLaporanIndikatorIds(int tahun, String level, Long unitKerjaId) {
        List<LaporanTwPoint> rows = laporanTwApprovedForUnit(tahun, level, unitKerjaId);
        java.util.Set<Long> out = new java.util.HashSet<>();
        for (var row : rows) {
            Long id = parseRecordIndikatorId(row.recordId());
            if (id != null) {
                out.add(id);
            }
        }
        return out;
    }

    public java.util.Map<Long, Double> pkEngagedBatch(String level, int tahun, List<Long> indikatorIds,
            Long unitKerjaId) {
        if (indikatorIds == null || indikatorIds.isEmpty()) {
            return java.util.Map.of();
        }
        String table = switch (level) {
            case "strategis" -> "pk_usulan_indikator_strategis";
            case "program" -> "pk_usulan_indikator_program";
            case "kegiatan" -> "pk_usulan_indikator_kegiatan";
            default -> null;
        };
        String col = switch (level) {
            case "strategis" -> "indikator_strategis_id";
            case "program" -> "indikator_program_id";
            case "kegiatan" -> "indikator_kinerja_id";
            default -> null;
        };
        if (table == null) {
            return java.util.Map.of();
        }
        StringBuilder sql = new StringBuilder("""
                SELECT %s AS indikator_id,
                  COALESCE(
                    MAX(CASE WHEN LOWER(TRIM(status)) = 'approved'
                             THEN NULLIF(target_disetujui, 0) END),
                    MAX(CASE WHEN LOWER(TRIM(status)) = 'proposed'
                             THEN NULLIF(target_usulan, 0) END),
                    0) AS target_pk
                FROM sireva.%s
                WHERE tahun = ?
                  AND %s = ANY(?)
                  AND LOWER(TRIM(status)) IN ('proposed', 'approved')
                """.formatted(col, table, col));
        List<Object> args = new ArrayList<>();
        args.add(tahun);
        args.add(indikatorIds.toArray(new Long[0]));
        if (unitKerjaId != null && !"strategis".equals(level)) {
            sql.append(" AND unit_kerja_id = ?");
            args.add(unitKerjaId);
        }
        sql.append(" GROUP BY ").append(col);
        java.util.Map<Long, Double> out = new java.util.HashMap<>();
        jdbcTemplate.query(sql.toString(), rs -> {
            out.put(rs.getLong("indikator_id"), rs.getDouble("target_pk"));
        }, args.toArray());
        return out;
    }

    public java.util.Map<Long, Double> renstraBatch(String level, int tahun, List<Long> indikatorIds) {
        if (indikatorIds == null || indikatorIds.isEmpty()) {
            return java.util.Map.of();
        }
        java.util.Map<Long, Double> out = new java.util.HashMap<>();
        if ("kegiatan".equals(level)) {
            jdbcTemplate.query("""
                    SELECT id_iku, COALESCE(target_nilai, 0) AS v
                    FROM sireva.target_indikator_kegiatan
                    WHERE tahun = ? AND id_iku = ANY(?)
                    """, rs -> {
                out.put(rs.getLong("id_iku"), rs.getDouble("v"));
            }, tahun, indikatorIds.toArray(new Long[0]));
        } else if ("program".equals(level)) {
            jdbcTemplate.query("""
                    SELECT indikator_id, COALESCE(target, 0) AS v
                    FROM sireva.target_indikator_program
                    WHERE tahun = ? AND indikator_id = ANY(?)
                    """, rs -> {
                out.put(rs.getLong("indikator_id"), rs.getDouble("v"));
            }, tahun, indikatorIds.toArray(new Long[0]));
        } else if ("strategis".equals(level)) {
            jdbcTemplate.query("""
                    SELECT indikator_id, COALESCE(target, 0) AS v
                    FROM sireva.target_indikator_strategis
                    WHERE tahun = ? AND indikator_id = ANY(?)
                    """, rs -> {
                out.put(rs.getLong("indikator_id"), rs.getDouble("v"));
            }, tahun, indikatorIds.toArray(new Long[0]));
            jdbcTemplate.query("""
                    SELECT iss.id AS indikator_id, COALESCE(t.target, 0) AS v
                    FROM sireva.target_indikator_strategis t
                    JOIN sireva.indikator_sasaran_strategis iss ON iss.id = t.indikator_id
                    WHERE t.tahun = ? AND iss.id = ANY(?)
                    """, rs -> {
                out.putIfAbsent(rs.getLong("indikator_id"), rs.getDouble("v"));
            }, tahun, indikatorIds.toArray(new Long[0]));
        }
        return out;
    }

    public java.util.Map<Long, java.util.Map<Integer, Double>> renstraBatchYears(String level, List<Long> indikatorIds,
            int yearMin, int yearMax) {
        if (indikatorIds == null || indikatorIds.isEmpty()) {
            return java.util.Map.of();
        }
        java.util.Map<Long, java.util.Map<Integer, Double>> out = new java.util.HashMap<>();
        if ("kegiatan".equals(level)) {
            jdbcTemplate.query("""
                    SELECT id_iku, tahun, COALESCE(target_nilai, 0) AS v
                    FROM sireva.target_indikator_kegiatan
                    WHERE tahun BETWEEN ? AND ? AND id_iku = ANY(?)
                    """, rs -> {
                out.computeIfAbsent(rs.getLong("id_iku"), k -> new java.util.HashMap<>())
                        .put(rs.getInt("tahun"), rs.getDouble("v"));
            }, yearMin, yearMax, indikatorIds.toArray(new Long[0]));
        } else if ("program".equals(level)) {
            jdbcTemplate.query("""
                    SELECT indikator_id, tahun, COALESCE(target, 0) AS v
                    FROM sireva.target_indikator_program
                    WHERE tahun BETWEEN ? AND ? AND indikator_id = ANY(?)
                    """, rs -> {
                out.computeIfAbsent(rs.getLong("indikator_id"), k -> new java.util.HashMap<>())
                        .put(rs.getInt("tahun"), rs.getDouble("v"));
            }, yearMin, yearMax, indikatorIds.toArray(new Long[0]));
        } else if ("strategis".equals(level)) {
            jdbcTemplate.query("""
                    SELECT indikator_id, tahun, COALESCE(target, 0) AS v
                    FROM sireva.target_indikator_strategis
                    WHERE tahun BETWEEN ? AND ? AND indikator_id = ANY(?)
                    """, rs -> {
                out.computeIfAbsent(rs.getLong("indikator_id"), k -> new java.util.HashMap<>())
                        .put(rs.getInt("tahun"), rs.getDouble("v"));
            }, yearMin, yearMax, indikatorIds.toArray(new Long[0]));
        }
        return out;
    }

    private static Long parseRecordIndikatorId(String recordId) {
        return parseRecordIndikatorIdStatic(recordId);
    }

    public static Long parseRecordIndikatorIdStatic(String recordId) {
        if (recordId == null || recordId.isBlank()) {
            return null;
        }
        String base = recordId.trim();
        int at = base.indexOf('@');
        if (at > 0) {
            base = base.substring(0, at);
        }
        try {
            return Long.parseLong(base);
        } catch (NumberFormatException e) {
            return null;
        }
    }

    public String resolveUnitKerjaNameById(Long unitKerjaId) {
        if (unitKerjaId == null || unitKerjaId <= 0) {
            return "";
        }
        try {
            List<String> result = jdbcTemplate.queryForList(
                    "SELECT nama FROM sireva.unit_kerja WHERE id = ?",
                    new Object[]{unitKerjaId},
                    String.class);
            return result.isEmpty() ? "" : result.get(0);
        } catch (Exception e) {
            return "";
        }
    }
}
