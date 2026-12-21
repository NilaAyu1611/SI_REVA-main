import type { LaporanTriwulan } from '@/utils/kinerjaIntegrationStore'
import { jakartaCalendarParts } from '@/utils/appTime'

export const PEMANTAUAN_TW_ORDER: LaporanTriwulan[] = ['I', 'II', 'III', 'IV']

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/

export type PemantauanTwCalendarWindow = {
  /** Bulan periode capaian (1–12), informatif. */
  capaianBulanMulai: number
  capaianBulanAkhir: number
  /** Jendela pengisian — tanggal penuh (boleh lintas tahun, mis. TW IV). */
  pengisianMulai: string
  pengisianAkhir: string
  /** @deprecated diabaikan — revisi hanya via verifikator (revBuka). */
  revisiAkhir?: string | null
}

export type PemantauanTwCalendarYear = Record<LaporanTriwulan, PemantauanTwCalendarWindow>

const MONTH_SHORT_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
] as const

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

export function isoDate(y: number, month1: number, day: number): string {
  return `${y}-${pad2(month1)}-${pad2(day)}`
}

function daysInMonth(year: number, month1to12: number): number {
  return new Date(year, month1to12, 0).getDate()
}

/** Pola standar LAN: capaian kuartal, pengisian setelahnya; TW IV masuk tahun berikutnya. */
export function defaultPemantauanTwCalendarYear(tahun?: number): PemantauanTwCalendarYear {
  const y = Number.isFinite(tahun) ? Number(tahun) : new Date().getFullYear()
  const ny = y + 1
  const febLast = daysInMonth(ny, 2)
  return {
    I: {
      capaianBulanMulai: 1,
      capaianBulanAkhir: 3,
      pengisianMulai: isoDate(y, 4, 1),
      pengisianAkhir: isoDate(y, 4, 30),
      revisiAkhir: null,
    },
    II: {
      capaianBulanMulai: 4,
      capaianBulanAkhir: 6,
      pengisianMulai: isoDate(y, 7, 1),
      pengisianAkhir: isoDate(y, 7, 31),
      revisiAkhir: null,
    },
    III: {
      capaianBulanMulai: 7,
      capaianBulanAkhir: 9,
      pengisianMulai: isoDate(y, 10, 1),
      pengisianAkhir: isoDate(y, 10, 31),
      revisiAkhir: null,
    },
    IV: {
      capaianBulanMulai: 10,
      capaianBulanAkhir: 12,
      pengisianMulai: isoDate(ny, 1, 2),
      pengisianAkhir: isoDate(ny, 2, febLast),
      revisiAkhir: null,
    },
  }
}

export function parseIsoDate(s: string | null | undefined): Date | null {
  if (!s || typeof s !== 'string' || !ISO_DATE_RE.test(s.trim())) return null
  const [ys, ms, ds] = s.split('-').map(Number)
  if (!Number.isFinite(ys) || !Number.isFinite(ms) || !Number.isFinite(ds)) return null
  const d = new Date(ys, ms - 1, ds)
  if (d.getFullYear() !== ys || d.getMonth() !== ms - 1 || d.getDate() !== ds) return null
  return d
}

function monthLabel(m: number): string {
  const i = Math.max(1, Math.min(12, Math.floor(m))) - 1
  return MONTH_SHORT_ID[i] ?? String(m)
}

export function formatCapaianBulanRange(w: PemantauanTwCalendarWindow, tahun?: number): string {
  const cap = `${monthLabel(w.capaianBulanMulai)}–${monthLabel(w.capaianBulanAkhir)}`
  if (tahun != null && Number.isFinite(tahun)) return `${cap} ${tahun}`
  return cap
}

export function formatIsoDateId(iso: string): string {
  const d = parseIsoDate(iso)
  if (!d) return iso
  return `${d.getDate()} ${monthLabel(d.getMonth() + 1)} ${d.getFullYear()}`
}

export function formatPengisianRange(w: PemantauanTwCalendarWindow): string {
  return `${formatIsoDateId(w.pengisianMulai)} – ${formatIsoDateId(w.pengisianAkhir)}`
}

export function formatTwCalendarPeriodLabel(
  tw: LaporanTriwulan,
  w: PemantauanTwCalendarWindow,
  tahun?: number,
): string {
  const capaian = formatCapaianBulanRange(w, tahun)
  if (tw === 'IV') return `${capaian} · laporan tahunan`
  return capaian
}

function startOfDay(d: Date): Date {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}

function endOfDay(d: Date): Date {
  const x = new Date(d)
  x.setHours(23, 59, 59, 999)
  return x
}

export function twPengisianMulaiDate(w: PemantauanTwCalendarWindow): Date | null {
  const d = parseIsoDate(w.pengisianMulai)
  return d ? startOfDay(d) : null
}

export function twPengisianAkhirDate(w: PemantauanTwCalendarWindow): Date | null {
  const d = parseIsoDate(w.pengisianAkhir)
  return d ? endOfDay(d) : null
}

export function isDateInPengisianWindow(date: Date, w: PemantauanTwCalendarWindow): boolean {
  const start = twPengisianMulaiDate(w)
  const end = twPengisianAkhirDate(w)
  if (!start || !end) return false
  return date >= start && date <= end
}

/** Sama dengan jendela pengisian (revisi hanya lewat verifikator). */
export function isDateInEditWindow(date: Date, w: PemantauanTwCalendarWindow): boolean {
  return isDateInPengisianWindow(date, w)
}

/** Migrasi baris lama (bulan/hari + tahun laporan). */
export function migrateLegacyTwWindow(
  row: Record<string, unknown>,
  tahun: number,
  fallback: PemantauanTwCalendarWindow,
): PemantauanTwCalendarWindow {
  const mulaiIso = row.pengisianMulai ?? row.pengisian_mulai
  const akhirIso = row.pengisianAkhir ?? row.pengisian_akhir
  if (typeof mulaiIso === 'string' && typeof akhirIso === 'string') {
    return {
      capaianBulanMulai: Number(row.capaianBulanMulai ?? row.capaian_bulan_mulai ?? fallback.capaianBulanMulai),
      capaianBulanAkhir: Number(row.capaianBulanAkhir ?? row.capaian_bulan_akhir ?? fallback.capaianBulanAkhir),
      pengisianMulai: mulaiIso,
      pengisianAkhir: akhirIso,
      revisiAkhir: null,
    }
  }
  const pbMulai = Number(row.pengisianBulanMulai ?? row.pengisian_bulan_mulai ?? 0)
  const phMulai = Number(row.pengisianHariMulai ?? row.pengisian_hari_mulai ?? 1)
  const pbAkhir = Number(row.pengisianBulanAkhir ?? row.pengisian_bulan_akhir ?? 0)
  const phAkhir = Number(row.pengisianHariAkhir ?? row.pengisian_hari_akhir ?? 1)
  if (pbMulai >= 1 && pbAkhir >= 1) {
    return {
      capaianBulanMulai: Number(row.capaianBulanMulai ?? row.capaian_bulan_mulai ?? fallback.capaianBulanMulai),
      capaianBulanAkhir: Number(row.capaianBulanAkhir ?? row.capaian_bulan_akhir ?? fallback.capaianBulanAkhir),
      pengisianMulai: isoDate(tahun, pbMulai, phMulai),
      pengisianAkhir: isoDate(tahun, pbAkhir, phAkhir),
      revisiAkhir: null,
    }
  }
  return { ...fallback }
}

export function normalizeTwCalendarWindow(
  w: PemantauanTwCalendarWindow,
): PemantauanTwCalendarWindow {
  const clampMonth = (m: number) => Math.max(1, Math.min(12, Math.floor(m)))
  const capaianBulanMulai = clampMonth(w.capaianBulanMulai)
  const capaianBulanAkhir = Math.max(capaianBulanMulai, clampMonth(w.capaianBulanAkhir))
  const pengisianMulai = parseIsoDate(w.pengisianMulai) ? w.pengisianMulai.trim() : w.pengisianMulai
  const pengisianAkhir = parseIsoDate(w.pengisianAkhir) ? w.pengisianAkhir.trim() : w.pengisianAkhir
  return {
    capaianBulanMulai,
    capaianBulanAkhir,
    pengisianMulai,
    pengisianAkhir,
    revisiAkhir: null,
  }
}

export function normalizeTwCalendarYear(
  windows: PemantauanTwCalendarYear,
  tahun: number,
): PemantauanTwCalendarYear {
  void tahun
  const out = {} as PemantauanTwCalendarYear
  for (const tw of PEMANTAUAN_TW_ORDER) {
    out[tw] = normalizeTwCalendarWindow(windows[tw])
  }
  return out
}

export function validateTwCalendarYear(
  windows: PemantauanTwCalendarYear,
  tahun: number,
): string | null {
  void tahun
  const norm = normalizeTwCalendarYear(windows, tahun)
  for (const tw of PEMANTAUAN_TW_ORDER) {
    const w = norm[tw]
    const mulai = twPengisianMulaiDate(w)
    const akhir = twPengisianAkhirDate(w)
    if (!mulai || !akhir) {
      return `Triwulan ${tw}: tanggal pengisian tidak valid (gunakan format YYYY-MM-DD).`
    }
    if (mulai > akhir) {
      return `Triwulan ${tw}: tanggal mulai pengisian harus sebelum tanggal akhir.`
    }
  }
  const sorted = PEMANTAUAN_TW_ORDER.map((tw) => ({
    tw,
    mulai: twPengisianMulaiDate(norm[tw])!.getTime(),
    akhir: twPengisianAkhirDate(norm[tw])!.getTime(),
  }))
  for (let i = 0; i < sorted.length - 1; i++) {
    if (sorted[i].akhir >= sorted[i + 1].mulai) {
      return `Jendela pengisian Triwulan ${sorted[i].tw} dan ${sorted[i + 1].tw} tidak boleh bertumpuk.`
    }
  }
  return null
}

/** Triwulan yang sedang dalam jendela pengisian. Jika jendela bertumpuk, ambil TW terbaru (IV > III …). */
export function activeTriwulanFromCalendar(
  date: Date,
  tahun: number,
  calendar: PemantauanTwCalendarYear,
): LaporanTriwulan | null {
  void tahun
  let hit: LaporanTriwulan | null = null
  for (const tw of PEMANTAUAN_TW_ORDER) {
    if (isDateInEditWindow(date, calendar[tw])) hit = tw
  }
  return hit
}

/** Bulan berjalan berada dalam periode capaian triwulan untuk tahun laporan (WIB). */
export function isInCapaianReportingPeriod(
  date: Date,
  tw: LaporanTriwulan,
  tahunLaporan: number,
  w: PemantauanTwCalendarWindow,
): boolean {
  const { year, month } = jakartaCalendarParts(date)
  if (year !== tahunLaporan) return false
  const from = Math.min(w.capaianBulanMulai, w.capaianBulanAkhir)
  const to = Math.max(w.capaianBulanMulai, w.capaianBulanAkhir)
  return month >= from && month <= to
}

/** Triwulan capaian menurut kalender WIB (Jan–Mar = I, …, Okt–Des = IV). */
export function capaianTriwulanForJakartaDate(date: Date): LaporanTriwulan {
  const m = jakartaCalendarParts(date).month
  if (m <= 3) return 'I'
  if (m <= 6) return 'II'
  if (m <= 9) return 'III'
  return 'IV'
}