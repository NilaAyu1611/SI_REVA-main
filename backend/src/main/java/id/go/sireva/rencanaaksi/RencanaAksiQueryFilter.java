package id.go.sireva.rencanaaksi;

public record RencanaAksiQueryFilter(
        String planningLevel,
        Long unitKerjaId,
        Integer tahun,
        Long indikatorStrategisId,
        Long indikatorProgramId,
        Long indikatorKinerjaId,
        Long sasaranKegiatanId) {

    public boolean isEmpty() {
        return blank(planningLevel)
                && unitKerjaId == null
                && tahun == null
                && indikatorStrategisId == null
                && indikatorProgramId == null
                && indikatorKinerjaId == null
                && sasaranKegiatanId == null;
    }

    static String normalizeLevel(String raw) {
        if (raw == null || raw.isBlank()) {
            return "";
        }
        return raw.trim().toLowerCase();
    }

    private static boolean blank(String s) {
        return s == null || s.isBlank();
    }
}