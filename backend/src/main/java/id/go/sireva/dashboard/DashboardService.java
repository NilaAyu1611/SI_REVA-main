package id.go.sireva.dashboard;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import id.go.sireva.pemantauan.RenstraYears;
import id.go.sireva.planning.IkuPelaksanaanTahunanRepository;
import id.go.sireva.sasarankegiatan.SasaranKegiatanRepository;
import id.go.sireva.sasaranprogram.SasaranProgramRepository;
import id.go.sireva.sasaranstrategis.SasaranStrategisRepository;

@Service
public class DashboardService {
    private static final Logger LOGGER = LoggerFactory.getLogger(DashboardService.class);

    private final DashboardRepository repository;
    private final IkuPelaksanaanTahunanRepository pelaksanaanRepository;
    private final SasaranStrategisRepository sasaranStrategisRepository;
    private final SasaranProgramRepository sasaranProgramRepository;
    private final SasaranKegiatanRepository sasaranKegiatanRepository;

    public DashboardService(
            DashboardRepository repository,
            IkuPelaksanaanTahunanRepository pelaksanaanRepository,
            SasaranStrategisRepository sasaranStrategisRepository,
            SasaranProgramRepository sasaranProgramRepository,
            SasaranKegiatanRepository sasaranKegiatanRepository) {
        this.repository = repository;
        this.pelaksanaanRepository = pelaksanaanRepository;
        this.sasaranStrategisRepository = sasaranStrategisRepository;
        this.sasaranProgramRepository = sasaranProgramRepository;
        this.sasaranKegiatanRepository = sasaranKegiatanRepository;
    }

    private static final class Average {
        double total;
        int count;

        void add(double value) {
            total += value;
            count++;
        }

        double mean() {
            return count == 0 ? 0 : round2(total / count);
        }
    }

    public Map<String, Object> stats(Integer tahun) {
        return stats(tahun, null);
    }

    public Map<String, Object> stats(Integer tahun, String unitKerja) {
        return stats(tahun, unitKerja, null, true);
    }

    public Map<String, Object> stats(
            Integer tahun,
            String unitKerja,
            Long kelompokUnitKerjaId,
            boolean rollupEselon2) {
        try {
            String unit = normalizeUnitFilter(unitKerja);
            if (kelompokUnitKerjaId != null && kelompokUnitKerjaId > 0) {
                // Jika ada kelompok unit, resolve nama unitnya
                if (unit == null) {
                    unit = repository.unitKerjaNameById(kelompokUnitKerjaId).orElse(null);
                }
            }
            return compute(RenstraYears.clamp(tahun), unit,
                    rollupEselon2 ? kelompokUnitKerjaId : null);
        } catch (RuntimeException exception) {
            LOGGER.error("Dashboard stats failed", exception);
            if (rollupEselon2 && kelompokUnitKerjaId != null) {
                throw exception;
            }
            return emptyStats(RenstraYears.clamp(tahun));
        }
    }

    public String resolveUnitKerjaName(Long unitKerjaId) {
        if (unitKerjaId == null || unitKerjaId <= 0) {
            return null;
        }
        return repository.unitKerjaNameById(unitKerjaId).orElse(null);
    }

    /**
     * Deret waktu unit: nilai asli target Renstra (master), target PK, realisasi — sama sumber master/pemantauan.
     */
    public Map<String, Object> unitCapaianSeries(String unitKerja, String mode, Integer tahun) {
        String unit = normalizeUnitFilter(unitKerja);
        Map<String, Object> result = new LinkedHashMap<>();
        if (unit == null) {
            result.put("error", "unitKerja wajib");
            return result;
        }
        try {
            Long unitKerjaId = repository.resolveUnitKerjaId(unit);
            String m = mode == null ? "tahun" : mode.trim().toLowerCase(Locale.ROOT);
            List<String> labels = new ArrayList<>();
            List<Double> lineRenstra = new ArrayList<>();
            List<Double> linePk = new ArrayList<>();
            List<Double> lineRealisasi = new ArrayList<>();
            List<double[]> rawPoints = new ArrayList<>();
            if ("triwulan".equals(m)) {
                int y = RenstraYears.clamp(tahun);
                for (String tw : List.of("I", "II", "III", "IV")) {
                    labels.add("TW " + tw);
                    rawPoints.add(unitSeriesPointRaw(unit, unitKerjaId, y, tw));
                }
                result.put("tahun", y);
            } else {
                for (int y = RenstraYears.getMin(); y <= RenstraYears.getMax(); y++) {
                    labels.add(String.valueOf(y));
                    // Capaian tahunan Renstra: hanya TW IV pemantauan disetujui (selaras akhir tahun).
                    rawPoints.add(unitSeriesPointRaw(unit, unitKerjaId, y, "IV"));
                }
                result.put("periodeRenstra", RenstraYears.getMin() + "–" + RenstraYears.getMax());
            }
            appendRawSeries(rawPoints, lineRenstra, linePk, lineRealisasi);
            result.put("unit", unit);
            result.put("mode", m);
            result.put("labels", labels);
            result.put("targetRenstra", lineRenstra);
            result.put("targetPk", linePk);
            result.put("realisasi", lineRealisasi);
            result.put("sumber", "master_renstra_pk_dan_pemantauan_disetujui");
            result.put("keterangan",
                    "Mode tahun: target Renstra = master · PK & realisasi = laporan TW IV disetujui per tahun (2025–2029)");
            return result;
        } catch (RuntimeException exception) {
            LOGGER.error("Dashboard unit series failed for {}", unit, exception);
            result.put("unit", unit);
            result.put("labels", List.of());
            result.put("targetRenstra", List.of());
            result.put("targetPk", List.of());
            result.put("realisasi", List.of());
            result.put("error", "gagal_memuat");
            return result;
        }
    }

    private static final List<String> TW_KEYS = List.of("I", "II", "III", "IV");
    private static final List<String> TW_LABELS = List.of("TW I", "TW II", "TW III", "TW IV");

    /**
     * Drill-down unit: sasaran → indikator, tiap indikator bawa deret Renstra / PK / realisasi.
     */
    public Map<String, Object> unitIndicatorDrilldown(String unitKerja, String mode, Integer tahun) {
        String unit = normalizeUnitFilter(unitKerja);
        Map<String, Object> result = new LinkedHashMap<>();
        if (unit == null) {
            result.put("error", "unitKerja wajib");
            return result;
        }
        try {
            Long unitKerjaId = repository.resolveUnitKerjaId(unit);
            String m = mode == null ? "triwulan" : mode.trim().toLowerCase(Locale.ROOT);
            int y = RenstraYears.clamp(tahun);
            List<DashboardRepository.UnitIndicatorMeta> catalog = repository.listUnitIndicators(unit, unitKerjaId, y);
            List<String> labels;
            if ("tahun".equals(m)) {
                labels = new ArrayList<>();
                for (int yr = RenstraYears.getMin(); yr <= RenstraYears.getMax(); yr++) {
                    labels.add(String.valueOf(yr));
                }
            } else {
                labels = TW_LABELS;
            }

            Map<String, List<DashboardRepository.LaporanTwPoint>> laporanByLevel = new HashMap<>();
            Map<Integer, Map<String, List<DashboardRepository.LaporanTwPoint>>> laporanByYearLevel =
                    new HashMap<>();
            Map<String, Set<Long>> catalogIdsByLevel = new HashMap<>();
            for (String level : List.of("strategis", "program", "kegiatan")) {
                List<Long> ids = catalog.stream()
                        .filter(c -> level.equals(c.level()))
                        .map(DashboardRepository.UnitIndicatorMeta::indikatorId)
                        .distinct()
                        .toList();
                catalogIdsByLevel.put(level, new HashSet<>(ids));
                laporanByLevel.put(level, repository.laporanTwApprovedForUnit(y, level, unitKerjaId));
                if ("tahun".equals(m)) {
                    for (int yr = RenstraYears.getMin(); yr <= RenstraYears.getMax(); yr++) {
                        laporanByYearLevel
                                .computeIfAbsent(yr, k -> new HashMap<>())
                                .put(level, repository.laporanTwApprovedForUnit(yr, level, unitKerjaId));
                    }
                }
            }

            Map<String, Set<Long>> approvedIdsByLevel = new HashMap<>();
            Map<String, Map<Long, Double>> pkEngagedByLevel = new HashMap<>();
            Map<String, Map<Long, Double>> renstraYearByLevel = new HashMap<>();
            Map<String, Map<Long, Map<Integer, Double>>> renstraYearsByLevel = new HashMap<>();
            for (String level : List.of("strategis", "program", "kegiatan")) {
                List<Long> ids = catalogIdsByLevel.getOrDefault(level, Set.of()).stream().toList();
                approvedIdsByLevel.put(level, repository.approvedLaporanIndikatorIds(y, level, unitKerjaId));
                pkEngagedByLevel.put(level, repository.pkEngagedBatch(level, y, ids, unitKerjaId));
                renstraYearByLevel.put(level, repository.renstraBatch(level, y, ids));
                if ("tahun".equals(m)) {
                    renstraYearsByLevel.put(level, repository.renstraBatchYears(level, ids, RenstraYears.getMin(),
                            RenstraYears.getMax()));
                }
            }
            Set<Long> catalogIdSet = new HashSet<>();
            catalog.forEach(c -> catalogIdSet.add(c.indikatorId()));

            LinkedHashMap<String, Map<String, Object>> sasaranMap = new LinkedHashMap<>();
            int laporDisetujui = 0;
            Average avgVsPk = new Average();
            Average avgVsRenstra = new Average();

            for (var meta : catalog) {
                List<Double> renstra = new ArrayList<>();
                List<Double> pk = new ArrayList<>();
                List<Double> realisasi = new ArrayList<>();
                String lvl = meta.level();
                long indId = meta.indikatorId();
                boolean disetujui = approvedIdsByLevel.getOrDefault(lvl, Set.of()).contains(indId);
                double renstraCached = renstraYearByLevel.getOrDefault(lvl, Map.of()).getOrDefault(indId, 0.0);
                double pkFlatDiajukan = disetujui ? 0
                        : pkEngagedByLevel.getOrDefault(lvl, Map.of()).getOrDefault(indId, 0.0);

                if ("tahun".equals(m)) {
                    var renstraByYear = renstraYearsByLevel.getOrDefault(lvl, Map.of())
                            .getOrDefault(indId, Map.of());
                    for (int yr = RenstraYears.getMin(); yr <= RenstraYears.getMax(); yr++) {
                        renstra.add(renstraByYear.getOrDefault(yr, 0.0));
                        var yrLap = laporanByYearLevel.getOrDefault(yr, Map.of()).get(lvl);
                        Map<String, DashboardRepository.LaporanTwPoint> twMap =
                                laporanTwMapFiltered(meta, yrLap, catalogIdSet);
                        DashboardRepository.LaporanTwPoint twIv = twMap.get("IV");
                        double pkY = twIv == null ? 0 : twIv.targetPk();
                        double realY = twIv == null ? 0 : twIv.realisasi();
                        pk.add(pkY);
                        realisasi.add(realY);
                    }
                } else {
                    double renstraTahun = renstraCached;
                    Map<String, DashboardRepository.LaporanTwPoint> twMap =
                            laporanTwMapFiltered(meta, laporanByLevel.get(lvl), catalogIdSet);
                    for (String tw : TW_KEYS) {
                        renstra.add(renstraTahun);
                        DashboardRepository.LaporanTwPoint row = twMap.get(tw);
                        double pkTw = 0;
                        double realTw = 0;
                        if (row != null) {
                            pkTw = row.targetPk();
                            realTw = row.realisasi();
                        } else if (pkFlatDiajukan > 0) {
                            pkTw = pkFlatDiajukan;
                        }
                        pk.add(pkTw);
                        realisasi.add(realTw);
                    }
                }
                if (disetujui) {
                    laporDisetujui++;
                }
                double capPk = capaianPctFromLists(pk, realisasi);
                double capRenstra = capaianPctFromLists(renstra, realisasi);
                if (disetujui) {
                    if (capPk > 0) {
                        avgVsPk.add(capPk);
                    }
                    if (capRenstra > 0) {
                        avgVsRenstra.add(capRenstra);
                    }
                }

                Map<String, Object> ind = new LinkedHashMap<>();
                ind.put("id", meta.indikatorId());
                ind.put("level", meta.level());
                ind.put("kode", meta.kodeIku());
                ind.put("nama", meta.namaIku());
                ind.put("statusLaporan", disetujui ? "disetujui" : "diajukan");
                ind.put("targetRenstra", renstra);
                ind.put("targetPk", pk);
                ind.put("realisasi", realisasi);
                ind.put("capaianPkPct", capPk);
                ind.put("capaianRenstraPct", capRenstra);

                String sasKey = meta.level() + "|" + meta.kodeSasaran();
                Map<String, Object> sas = sasaranMap.computeIfAbsent(sasKey, k -> {
                    Map<String, Object> s = new LinkedHashMap<>();
                    s.put("level", meta.level());
                    s.put("kode", meta.kodeSasaran());
                    s.put("nama", meta.namaSasaran());
                    s.put("urut", meta.sasaranUrut());
                    s.put("indikator", new ArrayList<Map<String, Object>>());
                    return s;
                });
                @SuppressWarnings("unchecked")
                List<Map<String, Object>> inds = (List<Map<String, Object>>) sas.get("indikator");
                inds.add(ind);
            }

            List<Map<String, Object>> sasaran = sasaranMap.values().stream()
                    .sorted(Comparator.comparingInt(s -> (Integer) s.get("urut")))
                    .toList();

            Map<String, Object> ringkasan = new LinkedHashMap<>();
            ringkasan.put("rataCapaianPkPct", avgVsPk.mean());
            ringkasan.put("rataCapaianRenstraPct", avgVsRenstra.mean());
            ringkasan.put("laporDisetujui", laporDisetujui);
            ringkasan.put("totalIndikator", catalog.size());

            result.put("unit", unit);
            result.put("mode", m);
            result.put("tahun", y);
            result.put("labels", labels);
            result.put("ringkasan", ringkasan);
            result.put("sasaran", sasaran);
            result.put("sumber", "pk_dan_pemantauan_diajukan_atau_disetujui");
            if ("tahun".equals(m)) {
                result.put("keterangan",
                        "Renstra = master per tahun · PK & realisasi tiap tahun hanya dari laporan TW IV disetujui");
            }
            return result;
        } catch (RuntimeException exception) {
            LOGGER.error("Dashboard unit indicators failed for {}", unit, exception);
            result.put("unit", unit);
            result.put("sasaran", List.of());
            result.put("error", "gagal_memuat");
            return result;
        }
    }

    private record PairValues(double target, double realisasi) {
    }

    private static double capaianPctFromLists(List<Double> targets, List<Double> realisasi) {
        PairValues p = lastPair(targets, realisasi);
        if (p.target <= 0 || p.realisasi <= 0) {
            return 0;
        }
        return capaianPct(p.target, p.realisasi);
    }

    private static PairValues lastPair(List<Double> targets, List<Double> realisasi) {
        for (int i = targets.size() - 1; i >= 0; i--) {
            double t = targets.get(i);
            double r = i < realisasi.size() ? realisasi.get(i) : 0;
            if (t > 0 && r > 0) {
                return new PairValues(t, r);
            }
        }
        return new PairValues(0, 0);
    }

    private Map<String, DashboardRepository.LaporanTwPoint> laporanTwMapFiltered(
            DashboardRepository.UnitIndicatorMeta meta, List<DashboardRepository.LaporanTwPoint> rows,
            Set<Long> catalogIds) {
        Map<String, DashboardRepository.LaporanTwPoint> out = new HashMap<>();
        if (rows == null) {
            return out;
        }
        for (var row : rows) {
            if (!recordMatches(meta.indikatorId(), row.recordId())) {
                continue;
            }
            if (catalogIds != null && !catalogIds.isEmpty()) {
                Long parsed = DashboardRepository.parseRecordIndikatorIdStatic(row.recordId());
                if (parsed == null || !catalogIds.contains(parsed)) {
                    continue;
                }
            }
            String tw = normalizeTw(row.triwulan());
            if (tw != null) {
                out.put(tw, row);
            }
        }
        return out;
    }

    private static boolean recordMatches(long indikatorId, String recordId) {
        if (recordId == null) {
            return false;
        }
        String base = String.valueOf(indikatorId);
        return recordId.equals(base) || recordId.startsWith(base + "@");
    }

    private static String normalizeTw(String triwulan) {
        if (triwulan == null) {
            return null;
        }
        String t = triwulan.trim().toUpperCase(Locale.ROOT).replace("TW", "").trim();
        return switch (t) {
            case "1", "I" -> "I";
            case "2", "II" -> "II";
            case "3", "III" -> "III";
            case "4", "IV" -> "IV";
            default -> null;
        };
    }

    private double renstraMaster(DashboardRepository.UnitIndicatorMeta meta, int tahun) {
        return switch (meta.level()) {
            case "strategis" -> repository.renstraStrategis(meta.indikatorId(), tahun);
            case "program" -> repository.renstraProgram(meta.indikatorId(), tahun);
            case "kegiatan" -> repository.renstraKegiatan(meta.indikatorId(), tahun);
            default -> 0;
        };
    }

    private double pkApproved(DashboardRepository.UnitIndicatorMeta meta, int tahun, Long unitKerjaId) {
        return switch (meta.level()) {
            case "strategis" -> repository.pkApprovedStrategis(meta.indikatorId(), tahun);
            case "program" -> repository.pkApprovedProgram(meta.indikatorId(), tahun, unitKerjaId);
            case "kegiatan" -> repository.pkApprovedKegiatan(meta.indikatorId(), tahun, unitKerjaId);
            default -> 0;
        };
    }

    private static void appendRawSeries(List<double[]> rawPoints, List<Double> lineRenstra, List<Double> linePk,
            List<Double> lineRealisasi) {
        for (double[] p : rawPoints) {
            lineRenstra.add(round2(Math.max(0, p[0])));
            linePk.add(round2(Math.max(0, p[1])));
            lineRealisasi.add(round2(Math.max(0, p[2])));
        }
    }

    /**
     * [0] rerata target Renstra (master) · [1] rerata target PK · [2] rerata realisasi (pemantauan).
     * Renstra/PK tidak lagi ditimpa hanya oleh baris laporan tanpa target.
     */
    private double[] unitSeriesPointRaw(String unitFilter, Long unitKerjaId, int tahun, String triwulan) {
        List<DashboardRepository.IkuPeriodRow> master = new ArrayList<>(
                repository.masterFromPemantauanUniverse(tahun, unitFilter));
        // IKU strategis tidak terikat `unit_kerja_id` — wajib agar LAN punya target Renstra 2025–2029.
        master.addAll(filterIkuPeriodRows(repository.masterStrategisRenstraPkRows(tahun), unitFilter));
        if (master.isEmpty()) {
            if (unitKerjaId != null) {
                master = new ArrayList<>(repository.masterRenstraPkRows(tahun, unitKerjaId));
                master.addAll(filterIkuPeriodRows(repository.masterStrategisRenstraPkRows(tahun), unitFilter));
            } else {
                master = new ArrayList<>(filterIkuPeriodRows(repository.masterRenstraPkRows(tahun, null), unitFilter));
            }
        }
        List<DashboardRepository.IkuPeriodRow> laporan = filterIkuPeriodRows(
                repository.ikuPeriodMetrics(tahun, triwulan), unitFilter);

        double sumRenstra = 0;
        int nRenstra = 0;
        for (var row : master) {
            double renstra = row.targetRenstra();
            if (renstra <= 0) {
                continue;
            }
            sumRenstra += renstra;
            nRenstra++;
        }
        if (nRenstra == 0) {
            for (var row : laporan) {
                double renstra = row.targetRenstra();
                if (renstra <= 0) {
                    continue;
                }
                sumRenstra += renstra;
                nRenstra++;
            }
        }

        double sumPkMaster = 0;
        int nPkMaster = 0;
        for (var row : master) {
            double pk = row.targetPk();
            if (pk <= 0) {
                continue;
            }
            sumPkMaster += pk;
            nPkMaster++;
        }

        double sumPkLaporan = 0;
        int nPkLaporan = 0;
        for (var row : laporan) {
            double pk = row.targetPk();
            if (pk <= 0) {
                continue;
            }
            sumPkLaporan += pk;
            nPkLaporan++;
        }

        double sumRealisasi = 0;
        int nRealisasi = 0;
        for (var row : laporan) {
            sumRealisasi += row.realisasi();
            nRealisasi++;
        }

        if (nRenstra == 0 && nPkMaster == 0 && nPkLaporan == 0 && nRealisasi == 0) {
            return new double[] { 0, 0, 0 };
        }

        double avgRenstra = nRenstra > 0 ? sumRenstra / nRenstra : 0;
        double avgPk;
        if (nPkLaporan > 0) {
            avgPk = sumPkLaporan / nPkLaporan;
        } else if (nPkMaster > 0) {
            avgPk = sumPkMaster / nPkMaster;
        } else {
            avgPk = 0;
        }
        double avgRealisasi = nRealisasi > 0 ? sumRealisasi / nRealisasi : 0;
        return new double[] { avgRenstra, avgPk, avgRealisasi };
    }

    private static List<DashboardRepository.IkuPeriodRow> filterIkuPeriodRows(
            List<DashboardRepository.IkuPeriodRow> rows, String unitFilter) {
        if (unitFilter == null) {
            return rows;
        }
        return rows.stream().filter(r -> unitMatches(r.unit(), unitFilter)).toList();
    }

    private static String normalizeUnitFilter(String unitKerja) {
        if (unitKerja == null) {
            return null;
        }
        String trimmed = unitKerja.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private static boolean unitMatches(String reportUnit, String filter) {
        if (filter == null) {
            return true;
        }
        if (reportUnit == null || reportUnit.isBlank()) {
            return false;
        }
        String a = reportUnit.trim().toLowerCase(Locale.ROOT);
        String b = filter.toLowerCase(Locale.ROOT);
        return a.equals(b) || a.contains(b) || b.contains(a);
    }

    private static List<DashboardRepository.Report> filterReports(List<DashboardRepository.Report> rows,
            String unitFilter) {
        if (unitFilter == null) {
            return rows;
        }
        return rows.stream().filter(r -> unitMatches(r.unit(), unitFilter)).toList();
    }

    private static List<DashboardRepository.IkuRow> filterIkuRows(List<DashboardRepository.IkuRow> rows,
            String unitFilter) {
        if (unitFilter == null) {
            return rows;
        }
        return rows.stream().filter(r -> unitMatches(r.unit(), unitFilter)).toList();
    }

    private Map<String, Object> compute(int tahun, String unitFilter, Long kelompokUnitKerjaId) {
        long totalIkuStrategis = repository.countIndikatorStrategis();
        long totalIkuProgram = repository.countIndikatorProgramEselon1();
        long totalIkuKegiatan = repository.countIndikatorKegiatanEselon2();
        long totalIku = totalIkuStrategis + totalIkuProgram + totalIkuKegiatan;
        long pkSs = repository.countPkAktifStrategis(tahun, unitFilter);
        long pkSp = repository.countPkAktifProgramEselon1(tahun, unitFilter);
        long pkSk = repository.countPkAktifKegiatanEselon2(tahun, unitFilter);
        long tidakSs = pelaksanaanRepository.countDistinctTidakDilaksanakanStrategis(tahun, unitFilter);
        long tidakSp = pelaksanaanRepository.countDistinctTidakDilaksanakanProgramEselon1(tahun, unitFilter);
        long tidakSk = pelaksanaanRepository.countDistinctTidakDilaksanakanKegiatanEselon2(tahun, unitFilter);

        Average overall = new Average();
        Average program = new Average();
        Average kegiatan = new Average();
        Average strategis = new Average();
        int belumTercapai = 0;
        Map<String, Average> byUnit = new LinkedHashMap<>();
        int reportedSs = 0;
        int reportedSp = 0;
        int reportedSk = 0;

        boolean pemantauanAktif = repository.hasLevelLaporan(tahun, "strategis")
                || repository.hasLevelLaporan(tahun, "program")
                || repository.hasLevelLaporan(tahun, "kegiatan");

        if (pemantauanAktif) {
            List<DashboardRepository.IkuRow> ssRows = filterIkuRows(
                    repository.strategisIkusForDashboard(tahun), unitFilter);
            List<DashboardRepository.IkuRow> spRows = filterIkuRows(
                    repository.programIkusForDashboard(tahun), unitFilter);
            List<DashboardRepository.IkuRow> skRows = filterIkuRows(
                    repository.kegiatanIkusForDashboard(tahun), unitFilter);
            belumTercapai += ingestApprovedIkuRows(ssRows, strategis, null, byUnit);
            belumTercapai += ingestApprovedIkuRows(spRows, program, overall, byUnit);
            belumTercapai += ingestApprovedIkuRows(skRows, kegiatan, overall, byUnit);
            reportedSs = countReportable(ssRows);
            reportedSp = countReportable(spRows);
            reportedSk = countReportable(skRows);
        } else {
            for (var report : filterReports(repository.programReportsForDashboard(tahun), unitFilter)) {
                belumTercapai += collect(report, overall, program, byUnit);
                reportedSp++;
            }
            for (var report : filterReports(repository.kegiatanReportsForDashboard(tahun), unitFilter)) {
                belumTercapai += collect(report, overall, kegiatan, byUnit);
                reportedSk++;
            }
            if (unitFilter == null) {
                List<Double> ssCap = repository.strategisCapaianForDashboard(tahun);
                ssCap.forEach(strategis::add);
                reportedSs = ssCap.size();
            }
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("tahun", tahun);
        result.put("ss", repository.countSasaranStrategis());
        result.put("sp", repository.countSasaranProgram());
        result.put("sk", repository.countSasaranKegiatan());
        result.put("totalIku", totalIku);
        result.put("totalIkuStrategis", totalIkuStrategis);
        result.put("totalIkuProgram", totalIkuProgram);
        result.put("totalIkuKegiatan", totalIkuKegiatan);
        result.put("totalIkuSumber", "master_level_scope");
        result.put("ikuPkAktifSs", pkSs);
        result.put("ikuPkAktifSp", pkSp);
        result.put("ikuPkAktifSk", pkSk);
        result.put("ikuPkAktifTotal", pkSs + pkSp + pkSk);
        result.put("ikuPkAktifSumber", "pk_disetujui");
        result.put("ikuTidakDilaksanakanSs", tidakSs);
        result.put("ikuTidakDilaksanakanSp", tidakSp);
        result.put("ikuTidakDilaksanakanSk", tidakSk);
        result.put("ikuTidakDilaksanakanTotal", tidakSs + tidakSp + tidakSk);
        result.put("ikuDitundaTotal", pelaksanaanRepository.countDistinctDitundaTotal(tahun, unitFilter));
        result.put("ikuPelaksanaanTabelSiap", pelaksanaanRepository.tableExists());
        result.put("capaian", overall.mean());
        result.put("capaianSs", strategis.mean());
        result.put("capaianSp", program.mean());
        result.put("capaianSk", kegiatan.mean());
        result.put("capaianSsN", pemantauanAktif ? reportedSs : strategis.count);
        result.put("capaianSpN", pemantauanAktif ? reportedSp : program.count);
        result.put("capaianSkN", pemantauanAktif ? reportedSk : kegiatan.count);
        result.put("capaianSsSumber", capaianLevelSumber(tahun, "strategis"));
        result.put("capaianSpSumber", capaianLevelSumber(tahun, "program"));
        result.put("capaianSkSumber", capaianLevelSumber(tahun, "kegiatan"));
        result.put("capaianReportedTotal",
                pemantauanAktif ? reportedSs + reportedSp + reportedSk
                        : strategis.count + program.count + kegiatan.count);
        result.put("capaianReportedSumber", "pemantauan_disetujui");
        result.put("belumTercapai", overall.count > 0 ? belumTercapai : countUnderTargetIku(tahun));
        if (kelompokUnitKerjaId != null && kelompokUnitKerjaId > 0) {
            DashboardRepository.KelompokUnitsInclusive kelompok = repository.kelompokUnitsForDashboard(kelompokUnitKerjaId);
            if (kelompok.rootName() == null || kelompok.rootName().isBlank()) {
                throw new IllegalStateException("Unit kelompok dashboard tidak ditemukan: " + kelompokUnitKerjaId);
            }
            result.put("capaianUnit", capaianUnitKelompok(tahun, pemantauanAktif, kelompok.unitNames()));
            result.put("kelompokUnitKerjaNama", kelompok.rootName());
        } else {
            result.put("capaianUnit", capaianUnit(byUnit, unitFilter));
        }
        int[] ikuStatus = ikuStatusCounts(tahun, unitFilter);
        result.put("ikuStatusTercapai", ikuStatus[0]);
        result.put("ikuStatusPerluPerhatian", ikuStatus[1]);
        result.put("ikuStatusBelumTercapai", ikuStatus[2]);
        result.put("ikuStatusTotal", ikuStatus[0] + ikuStatus[1] + ikuStatus[2]);
        result.put("ikuStatusSumber", "laporan_pemantauan_ss_sp_sk_disetujui");
        result.put("ikuPrioritas", ikuPrioritas(tahun, unitFilter));
        result.put("ikuTercapai", ikuTercapai(tahun, unitFilter));
        return result;
    }

    private static int countReportable(List<DashboardRepository.IkuRow> rows) {
        int n = 0;
        for (var row : rows) {
            if (row.target() > 0) {
                n++;
            }
        }
        return n;
    }

    private static double capaianPct(DashboardRepository.IkuRow row) {
        return capaianPct(row.target(), row.realisasi());
    }

    private static double capaianPct(double target, double realisasi) {
        if (target <= 0) {
            return 0;
        }
        return realisasi / target * 100;
    }

    /** Masukkan IKU laporan disetujui ke rerata level, rerata nasional (SP/SK), dan bar per unit. */
    private int ingestApprovedIkuRows(List<DashboardRepository.IkuRow> rows, Average level, Average overall,
            Map<String, Average> byUnit) {
        int under = 0;
        for (var row : rows) {
            if (row.target() <= 0) {
                continue;
            }
            double capaian = capaianPct(row);
            level.add(capaian);
            if (overall != null) {
                overall.add(capaian);
            }
            String unit = row.unit() == null || row.unit().isBlank() ? "Lainnya" : row.unit();
            byUnit.computeIfAbsent(unit, key -> new Average()).add(capaian);
            if (capaian < 100) {
                under++;
            }
        }
        return under;
    }

    private List<Map<String, Object>> ikuTercapai(int tahun, String unitFilter) {
        List<Map<String, Object>> items = new ArrayList<>();
        List<DashboardRepository.IkuRow> rows = new ArrayList<>(
                filterIkuRows(repository.strategisIkusForDashboard(tahun), unitFilter));
        rows.addAll(filterIkuRows(repository.programIkusForDashboard(tahun), unitFilter));
        rows.addAll(filterIkuRows(repository.kegiatanIkusForDashboard(tahun), unitFilter));
        for (var row : rows) {
            if (row.target() <= 0) {
                continue;
            }
            double capaian = capaianPct(row);
            if (capaian < 100) {
                continue;
            }
            String lvl = row.level() == null ? "" : row.level().toUpperCase(Locale.ROOT);
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("level", lvl);
            item.put("iku", row.iku());
            item.put("unit", row.unit());
            item.put("capaian", String.format(Locale.ROOT, "%.1f%%", capaian));
            items.add(item);
        }
        return items;
    }

    /** {@code pemantauan} = kinerja_level_laporan; {@code laporan_legacy} = tabel laporan_sasaran_*. */
    private String capaianLevelSumber(int tahun, String level) {
        return repository.hasLevelLaporan(tahun, level) ? "pemantauan" : "laporan_legacy";
    }

    /** IKU dengan target tahun ini yang belum 100% (selaras daftar prioritas). */
    private int countUnderTargetIku(int tahun) {
        return ikuPrioritas(tahun, null).size();
    }

    /** Returns 1 when the report has a target and is below 100%, otherwise 0. */
    private int collect(DashboardRepository.Report report, Average overall, Average level,
            Map<String, Average> byUnit) {
        if (report.target() <= 0) {
            return 0;
        }
        double capaian = capaianPct(report.target(), report.realisasi());
        overall.add(capaian);
        level.add(capaian);
        String unit = report.unit() == null || report.unit().isEmpty() ? "Lainnya" : report.unit();
        byUnit.computeIfAbsent(unit, key -> new Average()).add(capaian);
        return capaian < 100 ? 1 : 0;
    }

    private List<Map<String, Object>> capaianUnit(Map<String, Average> byUnit, String unitFilter) {
        List<Map<String, Object>> rows = new ArrayList<>();
        if (unitFilter != null) {
            String matched = byUnit.keySet().stream().filter(k -> unitMatches(k, unitFilter)).findFirst()
                    .orElse(unitFilter);
            Average stats = byUnit.get(matched);
            if (stats == null) {
                for (var entry : byUnit.entrySet()) {
                    if (unitMatches(entry.getKey(), unitFilter)) {
                        stats = entry.getValue();
                        matched = entry.getKey();
                        break;
                    }
                }
            }
            rows.add(unitRow(matched, stats == null ? 0 : stats.mean()));
            return rows;
        }

        try {
            for (String name : repository.unitNames()) {
                Average stats = byUnit.get(name);
                rows.add(unitRow(name, stats == null ? 0 : stats.mean()));
            }
        } catch (RuntimeException exception) {
            LOGGER.error("Failed to load unit_kerja for dashboard stats", exception);
            rows.clear();
            byUnit.forEach((name, stats) -> rows.add(unitRow(name, stats.mean())));
        }
        rows.sort(Comparator.comparingDouble((Map<String, Object> row) -> (double) row.get("value")).reversed());
        return rows;
    }

    private List<Map<String, Object>> capaianUnitKelompok(int tahun, boolean pemantauanAktif, List<String> names) {
        List<DashboardRepository.Report> reports = new ArrayList<>();
        if (pemantauanAktif) {
            List<DashboardRepository.IkuRow> indicators = new ArrayList<>(repository.strategisIkusForDashboard(tahun));
            indicators.addAll(repository.programIkusForDashboard(tahun));
            indicators.addAll(repository.kegiatanIkusForDashboard(tahun));
            for (var indicator : indicators) {
                reports.add(new DashboardRepository.Report(indicator.unit(), indicator.realisasi(), indicator.target()));
            }
        } else {
            reports.addAll(repository.programReportsForDashboard(tahun));
            reports.addAll(repository.kegiatanReportsForDashboard(tahun));
        }
        List<Map<String, Object>> rows = new ArrayList<>();
        for (String name : names) {
            if (name == null || name.isBlank()) continue;
            Average average = new Average();
            for (var report : reports) {
                if (report.target() > 0 && unitNameContainsMember(report.unit(), name)) {
                    average.add(capaianPct(report.target(), report.realisasi()));
                }
            }
            rows.add(unitRow(name, average.mean()));
        }
        rows.sort(Comparator.comparingDouble((Map<String, Object> row) -> (double) row.get("value")).reversed());
        return rows;
    }

    private static boolean unitNameContainsMember(String reportUnit, String name) {
        if (reportUnit == null) return false;
        if (reportUnit.trim().equalsIgnoreCase(name.trim())) return true;
        for (String segment : reportUnit.split(",")) {
            if (segment.trim().equalsIgnoreCase(name.trim())) return true;
        }
        return false;
    }

    private Map<String, Object> unitRow(String name, double value) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("name", name);
        row.put("value", value);
        return row;
    }

    private List<DashboardRepository.IkuRow> ikuRowsProgramKegiatan(int tahun, String unitFilter) {
        List<DashboardRepository.IkuRow> rows = new ArrayList<>(
                filterIkuRows(repository.strategisIkusForDashboard(tahun), unitFilter));
        rows.addAll(filterIkuRows(repository.programIkusForDashboard(tahun), unitFilter));
        rows.addAll(filterIkuRows(repository.kegiatanIkusForDashboard(tahun), unitFilter));
        return rows;
    }

    /** Status IKU SS/SP/SK: laporan pemantauan disetujui (sumber sama daftar prioritas program/kegiatan + strategis). */
    private int[] ikuStatusCounts(int tahun, String unitFilter) {
        int tercapai = 0;
        int perlu = 0;
        int belum = 0;
        for (var row : ikuRowsProgramKegiatan(tahun, unitFilter)) {
            if (row.target() <= 0) {
                continue;
            }
            double capaian = capaianPct(row);
            if (capaian >= 100) {
                tercapai++;
            } else if (capaian < 70) {
                belum++;
            } else {
                perlu++;
            }
        }
        return new int[] { tercapai, perlu, belum };
    }

    private List<Map<String, Object>> ikuPrioritas(int tahun, String unitFilter) {
        List<Map<String, Object>> items = new ArrayList<>();
        for (var row : ikuRowsProgramKegiatan(tahun, unitFilter)) {
            if (row.target() <= 0) {
                continue;
            }
            double capaian = capaianPct(row);
            if (capaian >= 100) {
                continue;
            }
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("iku", row.iku());
            item.put("unit", row.unit() == null || row.unit().isEmpty() ? "Lainnya" : row.unit());
            item.put("target", plain(row.target()));
            item.put("realisasi", plain(row.realisasi()));
            item.put("capaian", String.format(Locale.ROOT, "%.1f%%", capaian));
            item.put("deviasi", String.format(Locale.ROOT, "%.1f%%", round2(capaian - 100)));
            item.put("capNum", capaian);
            item.put("status", capaian < 70 ? "Belum Tercapai" : "Perlu Perhatian");
            items.add(item);
        }
        items.sort(Comparator.comparingDouble(item -> (double) item.get("capNum")));
        for (int i = 0; i < items.size(); i++) {
            Map<String, Object> numbered = new LinkedHashMap<>();
            numbered.put("no", i + 1);
            numbered.putAll(items.get(i));
            items.set(i, numbered);
        }
        return items;
    }

    private Map<String, Object> emptyStats(int tahun) {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("tahun", tahun);
        for (String key : List.of("ss", "sp", "sk", "totalIku", "totalIkuStrategis", "totalIkuProgram",
                "totalIkuKegiatan", "ikuPkAktifSs", "ikuPkAktifSp", "ikuPkAktifSk", "ikuPkAktifTotal",
                "ikuTidakDilaksanakanSs", "ikuTidakDilaksanakanSp", "ikuTidakDilaksanakanSk",
                "ikuTidakDilaksanakanTotal", "ikuDitundaTotal", "capaian", "capaianSs", "capaianSp", "capaianSk",
                "belumTercapai", "ikuStatusTercapai", "ikuStatusPerluPerhatian", "ikuStatusBelumTercapai",
                "ikuStatusTotal")) {
            result.put(key, 0);
        }
        result.put("capaianUnit", List.of());
        result.put("ikuPrioritas", List.of());
        result.put("ikuTercapai", List.of());
        result.put("ikuStatusSumber", "");
        return result;
    }

    private static double round2(double value) {
        return BigDecimal.valueOf(value).setScale(2, RoundingMode.HALF_UP).doubleValue();
    }

    private static String plain(double value) {
        return BigDecimal.valueOf(value).stripTrailingZeros().toPlainString();
    }
}
