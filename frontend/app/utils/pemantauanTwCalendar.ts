import type { LaporanTriwulan } from '@/utils/kinerjaIntegrationStore'

export const PEMANTAUAN_TW_ORDER: LaporanTriwulan[] = ['I', 'II', 'III', 'IV']

export type PemantauanTwCalendarWindow = {
  /** Bulan periode capaian (1–12), informatif. */
  capaianBulanMulai: number
  capaianBulanAkhir: number
  /** Jendela pengisian laporan dalam tahun laporan. */
  pengisianBulanMulai: number
  pengisianHariMulai: number
  pengisianBulanAkhir: number
  pengisianHariAkhir: number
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

export function defaultPemantauanTwCalendarYear(): PemantauanTwCalendarYear {
  return {
    I: {
      capaianBulanMulai: 1,
      capaianBulanAkhir: 3,
      pengisianBulanMulai: 1,
      pengisianHariMulai: 1,
      pengisianBulanAkhir: 3,
      pengisianHariAkhir: 31,
    },
    II: {
      capaianBulanMulai: 4,
      capaianBulanAkhir: 6,
      pengisianBulanMulai: 4,
      pengisianHariMulai: 1,
      pengisianBulanAkhir: 6,
      pengisianHariAkhir: 30,
    },
    III: {
      capaianBulanMulai: 7,
      capaianBulanAkhir: 9,
      pengisianBulanMulai: 7,
      pengisianHariMulai: 1,
      pengisianBulanAkhir: 9,
      pengisianHariAkhir: 30,
    },
    IV: {
      capaianBulanMulai: 10,
      capaianBulanAkhir: 12,
      pengisianBulanMulai: 10,
      pengisianHariMulai: 1,
      pengisianBulanAkhir: 12,
      pengisianHariAkhir: 31,
    },
  }
}

function monthLabel(m: number): string {
  const i = Math.max(1, Math.min(12, Math.floor(m))) - 1
  return MONTH_SHORT_ID[i] ?? String(m)
}

export function formatCapaianBulanRange(w: PemantauanTwCalendarWindow): string {
  if (w.capaianBulanMulai === w.capaianBulanAkhir) return monthLabel(w.capaianBulanMulai)
  return `${monthLabel(w.capaianBulanMulai)}–${monthLabel(w.capaianBulanAkhir)}`
}

export function formatPengisianRange(w: PemantauanTwCalendarWindow, tahun?: number): string {
  const y = tahun != null ? ` ${tahun}` : ''
  return `${w.pengisianHariMulai} ${monthLabel(w.pengisianBulanMulai)}${y} – ${w.pengisianHariAkhir} ${monthLabel(w.pengisianBulanAkhir)}${y}`
}

export function formatTwCalendarPeriodLabel(
  tw: LaporanTriwulan,
  w: PemantauanTwCalendarWindow,
): string {
  const capaian = formatCapaianBulanRange(w)
  if (tw === 'IV') return `${capaian} · laporan tahunan`
  return capaian
}

function endOfDay(d: Date): Date {
  const x = new Date(d)
  x.setHours(23, 59, 59, 999)
  return x
}

/** Batas waktu akhir pengisian untuk TW (23:59:59 lokal). */
export function twPengisianAkhirDate(tahun: number, w: PemantauanTwCalendarWindow): Date {
  return endOfDay(new Date(tahun, w.pengisianBulanAkhir - 1, w.pengisianHariAkhir))
}

/** Awal jendela pengisian (00:00 lokal). */
export function twPengisianMulaiDate(tahun: number, w: PemantauanTwCalendarWindow): Date {
  return new Date(tahun, w.pengisianBulanMulai - 1, w.pengisianHariMulai)
}

export function isDateInPengisianWindow(
  date: Date,
  tahun: number,
  w: PemantauanTwCalendarWindow,
): boolean {
  const start = twPengisianMulaiDate(tahun, w)
  const end = twPengisianAkhirDate(tahun, w)
  return date >= start && date <= end
}

function daysInMonth(year: number, month1to12: number): number {
  return new Date(year, month1to12, 0).getDate()
}

export function normalizeTwCalendarWindow(
  w: PemantauanTwCalendarWindow,
  tahun: number,
): PemantauanTwCalendarWindow {
  const clampMonth = (m: number) => Math.max(1, Math.min(12, Math.floor(m)))
  const capaianBulanMulai = clampMonth(w.capaianBulanMulai)
  const capaianBulanAkhir = Math.max(capaianBulanMulai, clampMonth(w.capaianBulanAkhir))
  const pengisianBulanMulai = clampMonth(w.pengisianBulanMulai)
  const pengisianBulanAkhir = clampMonth(w.pengisianBulanAkhir)
  const maxMulai = daysInMonth(tahun, pengisianBulanMulai)
  const maxAkhir = daysInMonth(tahun, pengisianBulanAkhir)
  const pengisianHariMulai = Math.max(1, Math.min(maxMulai, Math.floor(w.pengisianHariMulai)))
  const pengisianHariAkhir = Math.max(pengisianHariMulai, Math.min(maxAkhir, Math.floor(w.pengisianHariAkhir)))
  return {
    capaianBulanMulai,
    capaianBulanAkhir,
    pengisianBulanMulai,
    pengisianHariMulai,
    pengisianBulanAkhir,
    pengisianHariAkhir,
  }
}

export function normalizeTwCalendarYear(
  windows: PemantauanTwCalendarYear,
  tahun: number,
): PemantauanTwCalendarYear {
  const out = {} as PemantauanTwCalendarYear
  for (const tw of PEMANTAUAN_TW_ORDER) {
    out[tw] = normalizeTwCalendarWindow(windows[tw], tahun)
  }
  return out
}

export function validateTwCalendarYear(
  windows: PemantauanTwCalendarYear,
  tahun: number,
): string | null {
  const norm = normalizeTwCalendarYear(windows, tahun)
  for (const tw of PEMANTAUAN_TW_ORDER) {
    const w = norm[tw]
    const mulai = twPengisianMulaiDate(tahun, w)
    const akhir = twPengisianAkhirDate(tahun, w)
    if (mulai > akhir) {
      return `Triwulan ${tw}: tanggal mulai pengisian harus sebelum tanggal akhir.`
    }
  }
  const sorted = PEMANTAUAN_TW_ORDER.map((tw) => ({
    tw,
    mulai: twPengisianMulaiDate(tahun, norm[tw]).getTime(),
    akhir: twPengisianAkhirDate(tahun, norm[tw]).getTime(),
  }))
  for (let i = 0; i < sorted.length - 1; i++) {
    if (sorted[i].akhir >= sorted[i + 1].mulai) {
      return `Jendela pengisian Triwulan ${sorted[i].tw} dan ${sorted[i + 1].tw} tidak boleh bertumpuk.`
    }
  }
  return null
}

/** Triwulan yang sedang dalam jendela pengisian (menurut kalender admin). */
export function activeTriwulanFromCalendar(
  date: Date,
  tahun: number,
  calendar: PemantauanTwCalendarYear,
): LaporanTriwulan | null {
  const calYear = date.getFullYear()
  if (tahun > calYear) return null
  if (tahun < calYear) return 'IV'
  for (const tw of PEMANTAUAN_TW_ORDER) {
    if (isDateInPengisianWindow(date, tahun, calendar[tw])) return tw
  }
  return null
}