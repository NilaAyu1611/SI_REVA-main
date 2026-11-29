/** Renstra multi-periode (masing-masing 5 tahun) — sumber tahun dinamis UI. */

import { currentCalendarYear } from '@/utils/appTime'

export const RENSTRA_YEARS_PER_PERIODE = 5

export const LS_ACTIVE_PERIODE_ID = 'sireva_active_periode_id_v1'

export type RenstraPeriodeRow = {
  id: number
  nama: string
  tahunMulai: number
  tahunSelesai: number
  isActive?: boolean
  /** Tahun filter default (admin); null = kalender berjalan dalam rentang. */
  defaultTahunFilter?: number | null
}

/** Fallback bila API periode belum siap. */
export const FALLBACK_PERIODE: RenstraPeriodeRow = {
  id: 1,
  nama: 'Renstra I',
  tahunMulai: 2025,
  tahunSelesai: 2029,
  isActive: true,
}

export function yearsInPeriode(p: RenstraPeriodeRow): number[] {
  const start = p.tahunMulai
  const end = p.tahunSelesai
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return []
  const out: number[] = []
  for (let y = start; y <= end; y++) out.push(y)
  return out
}

export function yearStringsInPeriode(p: RenstraPeriodeRow): string[] {
  return yearsInPeriode(p).map(String)
}

function yearSpanPretty(tahunMulai: number, tahunSelesai: number): string {
  return `${tahunMulai}–${tahunSelesai}`
}

function compactYearRangeText(s: string): string {
  return s.replace(/\s/g, '').replace(/[–—]/g, '-').toLowerCase()
}

/** Bersihkan `nama` dari DB yang sudah berisi rentang tahun ganda (mis. "2025-2029 - 2025-2029"). */
export function cleanPeriodeNama(
  rawName: string,
  tahunMulai: number,
  tahunSelesai: number,
): string {
  let name = String(rawName ?? '').trim()
  if (!name) return ''

  const spanKey = `${tahunMulai}-${tahunSelesai}`
  const spanCompact = compactYearRangeText(spanKey)

  const dupFull = new RegExp(
    `^(\\d{4})\\s*[-–—]\\s*(\\d{4})\\s*[-–—·|]\\s*\\1\\s*[-–—]\\s*\\2\\s*$`,
    'i',
  )
  if (dupFull.test(name)) return ''

  const trailingDup = new RegExp(
    `[\\s·|]*[-–—]?\\s*${tahunMulai}\\s*[-–—]\\s*${tahunSelesai}\\s*$`,
    'i',
  )
  name = name.replace(trailingDup, '').trim()

  if (compactYearRangeText(name) === spanCompact) return ''
  return name
}

/** Nama tampilan dropdown/header — rentang tahun hanya sekali. */
export function periodeDisplayName(p: RenstraPeriodeRow): string {
  const span = yearSpanPretty(p.tahunMulai, p.tahunSelesai)
  const title = cleanPeriodeNama(p.nama, p.tahunMulai, p.tahunSelesai)
  if (!title) return span
  const titleCompact = compactYearRangeText(title)
  const spanCompact = compactYearRangeText(`${p.tahunMulai}-${p.tahunSelesai}`)
  if (titleCompact === spanCompact) return span
  return `${title} · ${span}`
}

export function periodeLabel(p: RenstraPeriodeRow): string {
  return periodeDisplayName(p)
}

export function clampYearToPeriode(year: number, p: RenstraPeriodeRow): number {
  const ys = yearsInPeriode(p)
  if (!ys.length) return year
  if (year < ys[0]) return ys[0]
  if (year > ys[ys.length - 1]) return ys[ys.length - 1]
  return year
}

/** Tahun filter default: aturan admin bila ada, else kalender berjalan (dibatasi rentang). */
export function defaultYearForPeriode(p: RenstraPeriodeRow): string {
  const admin = p.defaultTahunFilter
  if (admin != null && Number.isFinite(admin)) {
    return String(clampYearToPeriode(admin, p))
  }
  return String(clampYearToPeriode(currentCalendarYear(), p))
}

export function defaultTahunFilterLabel(p: RenstraPeriodeRow): string {
  const admin = p.defaultTahunFilter
  if (admin != null && Number.isFinite(admin)) return String(admin)
  return `Otomatis (${defaultYearForPeriode({ ...p, defaultTahunFilter: null })})`
}

export function isValidFiveYearPeriode(tahunMulai: number, tahunSelesai: number): boolean {
  return tahunSelesai - tahunMulai === RENSTRA_YEARS_PER_PERIODE - 1
}

export function mapApiPeriodeRow(raw: Record<string, unknown>): RenstraPeriodeRow | null {
  const id = Number(raw.id ?? 0)
  const tahunMulai = Number(raw.tahunMulai ?? raw.tahun_mulai ?? 0)
  const tahunSelesai = Number(raw.tahunSelesai ?? raw.tahun_selesai ?? 0)
  if (!Number.isFinite(id) || id <= 0) return null
  if (!Number.isFinite(tahunMulai) || !Number.isFinite(tahunSelesai)) return null
  const defaultRaw = raw.defaultTahunFilter ?? raw.default_tahun_filter
  const defaultTahunFilter =
    defaultRaw == null || defaultRaw === ''
      ? null
      : Number.isFinite(Number(defaultRaw))
        ? Number(defaultRaw)
        : null
  return {
    id,
    nama: String(raw.nama ?? `Periode ${id}`),
    tahunMulai,
    tahunSelesai,
    isActive: raw.isActive === true || raw.is_active === true,
    defaultTahunFilter,
  }
}