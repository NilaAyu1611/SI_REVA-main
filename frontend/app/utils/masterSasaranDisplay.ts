/** Konstanta & helper tampilan Master Sasaran (Renstra 2025–2029). */

import { currentCalendarYear } from '@/utils/appTime'
import { useRenstraPeriode } from '@/composables/useRenstraPeriode'
import { FALLBACK_PERIODE, yearStringsInPeriode, yearsInPeriode } from '@/utils/renstraPeriode'
import { formatRenstraSasaranKode } from '@/utils/renstraLanOfficial'
import { formatKodeTampilan } from '@/utils/renstraKodeStandar'

export const RENSTRA_PERIOD_START = FALLBACK_PERIODE.tahunMulai
export const RENSTRA_PERIOD_END = FALLBACK_PERIODE.tahunSelesai
/** @deprecated Pakai `listRenstraYears()` atau `useRenstraPeriodScope().yearOptions`. */
export const RENSTRA_YEARS = ['2025', '2026', '2027', '2028', '2029'] as const

/** Daftar tahun tahunan untuk periode Renstra yang sedang dipilih (header). */
export function listRenstraYears(): string[] {
  try {
    const { renstraYears } = useRenstraPeriode()
    if (renstraYears.value.length) return [...renstraYears.value]
  } catch {
    /* composable di luar setup */
  }
  return yearStringsInPeriode(FALLBACK_PERIODE)
}

function activePeriodBounds(): { start: number; end: number } {
  try {
    const { activePeriode } = useRenstraPeriode()
    return { start: activePeriode.value.tahunMulai, end: activePeriode.value.tahunSelesai }
  } catch {
    return { start: FALLBACK_PERIODE.tahunMulai, end: FALLBACK_PERIODE.tahunSelesai }
  }
}

/** Tahun Renstra yang valid untuk filter PK / pemantauan. */
export function clampRenstraYear(year: number): number {
  const { start, end } = activePeriodBounds()
  if (year < start) return start
  if (year > end) return end
  return year
}

/** Default tahun filter — aturan admin per periode Renstra, atau kalender berjalan (dibatasi rentang). */
export function getRenstraDefaultYear(): string {
  try {
    const { defaultYear } = useRenstraPeriode()
    if (defaultYear.value) return defaultYear.value
  } catch {
    /* fallback */
  }
  const ys = yearsInPeriode(FALLBACK_PERIODE)
  const y = currentCalendarYear()
  if (!ys.length) return String(clampRenstraYear(y))
  if (y < ys[0]) return String(ys[0])
  if (y > ys[ys.length - 1]) return String(ys[ys.length - 1])
  return String(y)
}

export function renstraPeriodLabelDynamic(): string {
  try {
    const { periodLabel } = useRenstraPeriode()
    return periodLabel.value
  } catch {
    return RENSTRA_PERIOD_LABEL
  }
}

/** Nilai default saat modul dimuat; untuk init komponen gunakan `getRenstraDefaultYear()`. */
export const RENSTRA_DEFAULT_YEAR = getRenstraDefaultYear()
/** Kolom `sasaran_strategis.tahun` untuk master LAN (bukan filter target 2025–2029). */
export const MASTER_SS_RECORD_TAHUN = '2026'
export const RENSTRA_PERIOD_LABEL = '2025–2029'
/** Referensi jumlah IKU acuan Renstra LAN (impor indikator kinerja). */
export const RENSTRA_IKU_REFERENCE_TOTAL = 153

/** @deprecated gunakan RENSTRA_IKU_REFERENCE_TOTAL */
export const EXCEL_IKU_ACUAN_TOTAL = RENSTRA_IKU_REFERENCE_TOTAL

export type SasaranLevel = 'SS' | 'SP' | 'SK'

const IKU_CODE_RE = /^(?:EXCEL-)?IKU-\d+$/i
const RENSTRA_INDIKATOR_LEGACY_RE = /^(?:EXCEL-)?(IKSS|IKSP|IKSK)[-]?\d+$/i
const RENSTRA_INDIKATOR_HIER_RE = /^(?:EXCEL-)?(SS|SP|SK)[.\-]\d+[.\-]\d+$/i

/** Deteksi internal (impor DB); jangan ditampilkan ke pengguna. */
export function isLegacyImportKode(kode: string | null | undefined) {
  if (!kode) return false
  return kode.toUpperCase().startsWith('EXCEL')
}

/** @deprecated */
export const isExcelImportedKode = isLegacyImportKode

export function isIndikatorKinerjaKode(kode: string | null | undefined): boolean {
  if (!kode) return false
  return IKU_CODE_RE.test(String(kode).trim())
}

/** Indikator Renstra hierarkis (SS.01.01, legacy IKSK-1, IKU impor). */
export function isRenstraIndikatorKode(kode: string | null | undefined): boolean {
  if (!kode) return false
  const t = String(kode).trim().replace(/^EXCEL-/i, '')
  if (isIndikatorKinerjaKode(t)) return true
  if (RENSTRA_INDIKATOR_LEGACY_RE.test(t)) return true
  return RENSTRA_INDIKATOR_HIER_RE.test(t)
}

/** Hanya kode sasaran (SS.01 / SK.01), bukan indikator (SK.01.01). */
export function isSasaranStructuralKode(kode: string | null | undefined): boolean {
  if (!kode) return false
  const t = String(kode).trim().replace(/^EXCEL-/i, '')
  if (isRenstraIndikatorKode(t)) return false
  if (/^(SS|SP|SK)[.\-]\d+$/i.test(t)) return true
  if (/^(SS|SP(?:-BRIDGE)?|SK)-\d+$/i.test(t)) return true
  return false
}

/**
 * Kode untuk UI: hilangkan prefix teknis impor (EXCEL-) pada kode resmi.
 * IKU dinormalisasi ke IKU-NNN (3 digit).
 */
export function displayKodeIku(kode: string | null | undefined): string {
  if (kode == null) return ''
  const trimmed = String(kode).trim()
  if (!trimmed || trimmed === '-') return ''

  const body = trimmed.replace(/^EXCEL-/i, '')
  const ikuMatch = body.match(/^IKU-(\d+)$/i)
  if (ikuMatch) {
    return `IKU-${ikuMatch[1].padStart(3, '0')}`
  }
  return formatKodeTampilan(body) || body
}

export function formatKodeIkuLabel(kode: string | null | undefined, fallback = '—'): string {
  const shown = displayKodeIku(kode)
  return shown || fallback
}

/** Kode sasaran (SS/SP/SK), bukan kode IKU — selaras konvensi mentor (SS.01, SP.01, …). */
export function formatKodeSasaranLabel(
  kode: string | null | undefined,
  fallback = '—',
  level: SasaranLevel = 'SS',
  nomorUrut?: number | null,
): string {
  const shown = formatRenstraSasaranKode(level, kode, nomorUrut ?? undefined)
  return shown || fallback
}

/**
 * Ambil kode indikator kinerja dari payload API — jangan campur kode_sp / kode_sk / kode_ss.
 */
export function resolveMasterIkuKode(item: Record<string, unknown>, level: SasaranLevel): string {
  const keys =
    level === 'SS'
      ? ['indikatorKode', 'kode_iku', 'kodeIku']
      : ['kode_iku', 'kodeIku', 'indikatorKode']

  for (const key of keys) {
    const s = String(item[key] ?? '').trim()
    if (!s || s === '-') continue
    if (isSasaranStructuralKode(s)) continue
    return s
  }

  return ''
}

export function formatMasterIkuLabel(item: Record<string, unknown>, level: SasaranLevel): string {
  return formatKodeIkuLabel(resolveMasterIkuKode(item, level))
}

export function masterIkuSearchText(item: Record<string, unknown>, level: SasaranLevel): string {
  const raw = resolveMasterIkuKode(item, level)
  if (!raw) return ''
  return `${raw} ${displayKodeIku(raw)}`.toLowerCase()
}

export function targetForYear(
  item: Record<string, unknown>,
  year: string,
  level: SasaranLevel,
): string | number {
  if (level === 'SS') {
    const targets = item.targets as { tahun?: number; target?: number }[] | undefined
    const hit = targets?.find((t) => String(t.tahun) === year)
    return hit?.target ?? 0
  }
  const idx = RENSTRA_YEARS.indexOf(year as (typeof RENSTRA_YEARS)[number])
  if (idx < 0) return 0
  const key = `target_${idx + 1}`
  const v = item[key]
  return v != null && v !== '' ? (v as string | number) : 0
}

export function summarizeIkuRows(
  rows: { indikator?: string; indikatorNama?: string; kode?: string; kodeIku?: string }[],
) {
  const withInd = rows.filter((r) => (r.indikator || r.indikatorNama || '').trim() !== '' && r.indikator !== '-')
  return {
    totalIku: withInd.length,
  }
}

export function sasaranLevelLabel(level: SasaranLevel) {
  if (level === 'SS') return 'Sasaran Strategis'
  if (level === 'SP') return 'Sasaran Program'
  return 'Sasaran Kegiatan'
}
