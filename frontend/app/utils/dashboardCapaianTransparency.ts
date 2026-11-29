/** Teks transparansi capaian dashboard: master Renstra · operasional PK · pemantauan. */

export function numCapaian(v: unknown): number {
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}

/** Apakah backend sudah mengirim field hitungan laporan (bukan undefined). */
export function capaianCountsAvailable(stats: Record<string, unknown> | null | undefined): boolean {
  if (!stats) return false
  return (
    stats.capaianReportedTotal !== undefined ||
    stats.capaianSsN !== undefined ||
    stats.capaianSpN !== undefined ||
    stats.capaianSkN !== undefined
  )
}

/** Apakah backend mengirim IKU operasional (PK disetujui, target &gt; 0). */
export function ikuPkAktifAvailable(stats: Record<string, unknown> | null | undefined): boolean {
  return stats != null && stats.ikuPkAktifTotal !== undefined
}

/** Jumlah IKU yang masuk hitung rerata; null = backend belum expose field (jangan tampilkan "0"). */
export function capaianReportedTotal(stats: Record<string, unknown> | null | undefined): number | null {
  if (!stats) return null
  if (stats.capaianReportedTotal !== undefined && stats.capaianReportedTotal !== null) {
    return numCapaian(stats.capaianReportedTotal)
  }
  if (capaianCountsAvailable(stats)) {
    return numCapaian(stats.capaianSsN) + numCapaian(stats.capaianSpN) + numCapaian(stats.capaianSkN)
  }
  return null
}

export function masterIkuTotal(
  stats: Record<string, unknown> | null | undefined,
  fallback = 0,
): number {
  const t = numCapaian(stats?.totalIku)
  return t > 0 ? t : fallback
}

export function ikuPkAktifTotal(stats: Record<string, unknown> | null | undefined): number {
  return ikuPkAktifAvailable(stats) ? numCapaian(stats?.ikuPkAktifTotal) : 0
}

export type SasaranLevel = 'ss' | 'sp' | 'sk'

const LEVEL_REPORTED_KEY: Record<SasaranLevel, string> = {
  ss: 'capaianSsN',
  sp: 'capaianSpN',
  sk: 'capaianSkN',
}

const LEVEL_MASTER_KEY: Record<SasaranLevel, string> = {
  ss: 'totalIkuStrategis',
  sp: 'totalIkuProgram',
  sk: 'totalIkuKegiatan',
}

const LEVEL_PK_AKTIF_KEY: Record<SasaranLevel, string> = {
  ss: 'ikuPkAktifSs',
  sp: 'ikuPkAktifSp',
  sk: 'ikuPkAktifSk',
}

const LEVEL_CAPAIAN_KEY: Record<SasaranLevel, string> = {
  ss: 'capaianSs',
  sp: 'capaianSp',
  sk: 'capaianSk',
}

export function capaianLevelReported(
  stats: Record<string, unknown> | null | undefined,
  level: SasaranLevel,
): number | null {
  if (!capaianCountsAvailable(stats)) return null
  return numCapaian(stats?.[LEVEL_REPORTED_KEY[level]])
}

export function capaianLevelMaster(stats: Record<string, unknown> | null | undefined, level: SasaranLevel) {
  return numCapaian(stats?.[LEVEL_MASTER_KEY[level]])
}

export function capaianLevelPkAktif(stats: Record<string, unknown> | null | undefined, level: SasaranLevel) {
  return ikuPkAktifAvailable(stats) ? numCapaian(stats?.[LEVEL_PK_AKTIF_KEY[level]]) : 0
}

/**
 * Nilai cincin radial sasaran: rata capaian PK (hanya yang sudah lapor) dikali proporsi
 * kelengkapan laporan — 100% rata dengan 4/5 lapor tidak memenuhi penuh cincin (80%).
 */
export function capaianLevelRadialValue(
  stats: Record<string, unknown> | null | undefined,
  level: SasaranLevel,
): number {
  const pct = Math.min(100, Math.round(numCapaian(stats?.[LEVEL_CAPAIAN_KEY[level]])))
  const reported = capaianLevelReported(stats, level)
  const operasional = capaianLevelPkAktif(stats, level)
  if (reported === null || operasional <= 0 || reported >= operasional) return pct
  return Math.min(100, Math.round((pct * reported) / operasional))
}

/** Kartu ringkasan dashboard: rata capaian × proporsi laporan (6/7 tidak ≈ 100%). */
export function capaianOverallRadialValue(
  stats: Record<string, unknown> | null | undefined,
): number | null {
  const raw = stats?.capaian
  if (raw === null || raw === undefined) return null
  const cap = numCapaian(raw)
  if (!Number.isFinite(cap)) return null
  const reported = capaianReportedTotal(stats)
  const operasional = ikuPkAktifTotal(stats)
  if (reported === null || operasional <= 0 || reported >= operasional) return cap
  return Math.round((cap * reported) / operasional * 100) / 100
}

/** Legenda ringkas cincin sasaran — hanya tingkat SS/SP/SK, tanpa mengulang ringkasan global. */
export function formatLevelCapaianLegendBrief(
  stats: Record<string, unknown> | null | undefined,
  level: SasaranLevel,
): string {
  const ring = capaianLevelRadialValue(stats, level)
  const reported = capaianLevelReported(stats, level)
  const operasional = capaianLevelPkAktif(stats, level)
  if (reported !== null && operasional > 0) {
    return `${ring}% · ${reported}/${operasional} IKU`
  }
  return `${ring}%`
}

/** Untuk legenda grafik: "Rata-rata 78% · 2/12 sudah lapor" */
export function formatLevelCapaianTransparency(
  stats: Record<string, unknown> | null | undefined,
  level: SasaranLevel,
): string {
  const reported = capaianLevelReported(stats, level)
  const operasional = capaianLevelPkAktif(stats, level)
  const pct = Math.round(numCapaian(stats?.[LEVEL_CAPAIAN_KEY[level]]))
  const ring = capaianLevelRadialValue(stats, level)
  if (reported === null) {
    return pct > 0 ? `Rata-rata ${pct}%` : 'Data tidak tersedia'
  }
  if (ikuPkAktifAvailable(stats) && operasional > 0) {
    if (reported < operasional) {
      return `${ring}% · rata-rata ${pct}% · ${reported}/${operasional} terlapor`
    }
    return `${pct}% · ${reported}/${operasional} terlapor`
  }
  if (reported > 0) return `${pct}% · ${reported} terlapor`
  return `${pct}%`
}

/** Satu kalimat di bawah angka utama dashboard. */
export function formatCapaianRingkasan(stats: Record<string, unknown> | null | undefined): string {
  const reported = capaianReportedTotal(stats)
  const operasional = ikuPkAktifTotal(stats)
  if (reported === null) return ''
  if (operasional > 0) {
    return `${reported} dari ${operasional} IKU operasional telah dilaporkan dan berstatus Disetujui pada modul Pemantauan.`
  }
  if (reported > 0) {
    return `${reported} laporan pemantauan berstatus Disetujui untuk tahun berjalan.`
  }
  return 'Belum terdapat laporan pemantauan berstatus Disetujui untuk tahun berjalan.'
}

/** Untuk headline grafik tiga sasaran — tanpa angka master. */
export function formatGlobalCapaianTransparency(
  stats: Record<string, unknown> | null | undefined,
): string {
  return formatCapaianRingkasan(stats)
}