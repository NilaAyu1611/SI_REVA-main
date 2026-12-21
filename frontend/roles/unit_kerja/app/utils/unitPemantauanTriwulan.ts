import type { KinerjaIntegrationLevel, LaporanTriwulan, LevelLaporanCapaianLine } from '@/utils/kinerjaIntegrationStore'
import type { PkUsulanStatus } from '@/utils/kinerjaTargetDisplay'
import { formatPemantauanNum } from '@/utils/pemantauanDisplay'
import type { PemantauanTwAccessState } from './pemantauanTwAccessStore'
import { jakartaCalendarParts } from '@/utils/appTime'
import {
  activeTriwulanFromCalendar,
  capaianTriwulanForJakartaDate,
  formatPengisianRange,
  isDateInPengisianWindow,
  isInCapaianReportingPeriod,
  PEMANTAUAN_TW_ORDER,
  twPengisianAkhirDate,
  twPengisianMulaiDate,
} from '@/utils/pemantauanTwCalendar'
import { getPemantauanTwCalendarCached } from '@/utils/pemantauanTwCalendarStore'
import { parseRencanaAksiApiList } from '@/utils/masterRencanaAksiRows'
import { rencanaAksiLinesForIndikator } from '@/utils/rencanaAksiPaketIntegration'
import type { RaPlanningLevel } from '@/utils/raPaketUsulanApi'

export { PEMANTAUAN_TW_ORDER }

export function capaianAksiFromPerencanaan(
  raw: unknown,
  options: {
    level: RaPlanningLevel
    indikatorId: number
    unitKerjaId: number
    tahun: number
    approved: boolean
    saved?: LevelLaporanCapaianLine[]
  },
): LevelLaporanCapaianLine[] {
  if (!options.approved || !(options.indikatorId > 0) || !(options.unitKerjaId > 0)) return []
  const scoped = parseRencanaAksiApiList(raw).filter((row) => {
    const unit = Number(row.unitKerjaId ?? row.unit_kerja_id ?? 0)
    const year = row.tahun ?? row.year
    return unit === options.unitKerjaId && Number(year) === options.tahun
  })
  const saved = new Map((options.saved ?? []).map((line) => [line.id, line.capaian]))
  const seen = new Set<string>()
  return rencanaAksiLinesForIndikator(scoped, options.indikatorId, {
    planningLevel: options.level,
    unitKerjaId: options.unitKerjaId,
    tahun: options.tahun,
  }).flatMap((line) => {
    const id = `ra-${line.id}`
    if (seen.has(id)) return []
    seen.add(id)
    return [{ id, uraian: line.uraian, capaian: saved.get(id) ?? '' }]
  })
}

export type PemantauanTwWindowPhase = 'belum' | 'dibuka' | 'ditutup'

export type PemantauanTwUnitAccess = {
  phase: PemantauanTwWindowPhase
  canOpen: boolean
  canEdit: boolean
  readOnly: boolean
  hint: string
}

/** Triwulan kalender Indonesia (Jan–Mar … Okt–Des) untuk tahun berjalan. */
export function activeTriwulanForMonth(month1to12: number): LaporanTriwulan {
  if (month1to12 <= 3) return 'I'
  if (month1to12 <= 6) return 'II'
  if (month1to12 <= 9) return 'III'
  return 'IV'
}

export function activeTriwulanForDate(date: Date, tahunRenstra: number): LaporanTriwulan | null {
  const calYear = jakartaCalendarParts(date).year
  if (tahunRenstra > calYear) return null
  if (tahunRenstra < calYear) return 'IV'
  const calendar = getPemantauanTwCalendarCached(tahunRenstra)
  const fromWindow = activeTriwulanFromCalendar(date, tahunRenstra, calendar)
  if (fromWindow) return fromWindow
  return capaianTriwulanForJakartaDate(date)
}

/** Triwulan capaian kalender (periode laporan), tidak tergantung jendela pengisian. */
export function capaianTriwulanForDate(date: Date): LaporanTriwulan {
  return capaianTriwulanForJakartaDate(date)
}

/** TW yang ditonjolkan di dashboard: jendela pengisian aktif, atau TW capaian berjalan. */
export function dashboardFocusTriwulan(date: Date, tahun: number): LaporanTriwulan {
  const inWindow = activeTriwulanForDate(date, tahun)
  if (inWindow) return inWindow
  return capaianTriwulanForDate(date)
}

export function twCalendarPhase(
  tw: LaporanTriwulan,
  activeTw: LaporanTriwulan | null,
  options?: { now?: Date; tahun?: number },
): PemantauanTwWindowPhase {
  const now = options?.now ?? new Date()
  const tahun = options?.tahun
  if (tahun != null && Number.isFinite(tahun)) {
    const calendar = getPemantauanTwCalendarCached(tahun)
    const w = calendar[tw]
    const mulai = twPengisianMulaiDate(w)
    const akhir = twPengisianAkhirDate(w)
    if (!mulai || !akhir) return 'belum'
    if (isDateInPengisianWindow(now, w)) return 'dibuka'
    if (now < mulai) return 'belum'
    if (now > akhir) return 'ditutup'
    return 'ditutup'
  }

  if (!activeTw) return 'belum'
  const ti = PEMANTAUAN_TW_ORDER.indexOf(tw)
  const ai = PEMANTAUAN_TW_ORDER.indexOf(activeTw)
  if (ti > ai) return 'belum'
  if (ti < ai) return 'ditutup'
  return 'dibuka'
}

export function resolvePemantauanTwUnitAccess(options: {
  tw: LaporanTriwulan
  tahun: number
  level: KinerjaIntegrationLevel
  access: PemantauanTwAccessState
  laporanStatus?: PkUsulanStatus | null
  now?: Date
}): PemantauanTwUnitAccess {
  const now = options.now ?? new Date()
  const activeTw = activeTriwulanForDate(now, options.tahun)
  let phase = twCalendarPhase(options.tw, activeTw, { now, tahun: options.tahun })
  const st = options.laporanStatus ?? null
  const calendar = getPemantauanTwCalendarCached(options.tahun)
  const w = calendar[options.tw]
  const calParts = jakartaCalendarParts(now)
  const triwulanCapaianBerjalan =
    calParts.year === options.tahun &&
    options.tw === capaianTriwulanForJakartaDate(now) &&
    isInCapaianReportingPeriod(now, options.tw, options.tahun, w)

  if (options.access.twPaksaKunci[options.tw]) {
    return {
      phase: 'belum',
      canOpen: false,
      canEdit: false,
      readOnly: false,
      hint: 'Triwulan dikunci verifikator.',
    }
  }

  if (options.access.twPaksaBuka[options.tw]) {
    phase = 'dibuka'
  } else if (options.access.revBuka[options.tw] && st === 'rejected') {
    phase = 'dibuka'
  } else if (triwulanCapaianBerjalan && phase === 'belum') {
    /** TW capaian sedang berjalan (mis. Okt–Des = TW IV) — unit boleh isi walau jendela resmi belum lewat. */
    phase = 'dibuka'
  }

  const workflowLocked = st === 'proposed' || st === 'approved'

  if (phase === 'belum') {
    return {
      phase,
      canOpen: false,
      canEdit: false,
      readOnly: false,
      hint: 'Triwulan belum dibuka.',
    }
  }

  const revAllowed =
    st === 'rejected' &&
    options.access.revBuka[options.tw] === true &&
    (phase === 'ditutup' || phase === 'dibuka')

  const canEdit =
    !workflowLocked &&
    (phase === 'dibuka' || revAllowed || options.access.twPaksaBuka[options.tw] === true)

  const canOpen = true
  const readOnly = canOpen && !canEdit

  let hint = ''
  if (workflowLocked) {
    hint = st === 'proposed' ? 'Menunggu verifikator.' : 'Sudah disetujui.'
  } else if (phase === 'dibuka' && triwulanCapaianBerjalan && !isDateInPengisianWindow(now, w)) {
    hint = `Periode capaian ${PEMANTAUAN_TW_LABEL[options.tw]} berjalan — dapat mengisi. (Jadwal resmi pengisian: ${formatPengisianRange(w)}.)`
  } else if (phase === 'dibuka') {
    hint = 'Triwulan berjalan — dapat mengisi.'
  } else if (revAllowed) {
    hint = 'Jendela revisi verifikator — perbaiki lalu ajukan ulang (tanpa batas hari tetap).'
  } else if (phase === 'ditutup') {
    hint = 'Di luar jendela pengisian — hanya lihat. Revisi bila verifikator aktifkan tombol Revisi.'
  }

  return { phase, canOpen, canEdit, readOnly, hint }
}

/** Akses kartu laporan kinerja triwulan — buka saat periode capaian berjalan (selaras dashboard). */
export function resolveLaporanTriwulanUnitAccess(options: {
  tw: LaporanTriwulan
  tahun: number
  level: KinerjaIntegrationLevel
  access: PemantauanTwAccessState
  laporanStatus?: PkUsulanStatus | null
  now?: Date
}): PemantauanTwUnitAccess {
  const now = options.now ?? new Date()
  const base = resolvePemantauanTwUnitAccess(options)
  if (options.access.twPaksaKunci[options.tw]) return base
  if (base.phase === 'dibuka' || options.access.twPaksaBuka[options.tw]) return base

  const calendar = getPemantauanTwCalendarCached(options.tahun)
  const w = calendar[options.tw]
  if (
    base.phase === 'belum' &&
    isInCapaianReportingPeriod(now, options.tw, options.tahun, w)
  ) {
    return {
      ...base,
      phase: 'dibuka',
      canOpen: true,
      canEdit: false,
      readOnly: true,
      hint: 'Masa pelaporan triwulan sedang berjalan.',
    }
  }
  return base
}

export const PEMANTAUAN_TW_LABEL: Record<LaporanTriwulan, string> = {
  I: 'Triwulan I',
  II: 'Triwulan II',
  III: 'Triwulan III',
  IV: 'Triwulan IV',
}

export function pemantauanLaporanStatusLabel(status: PkUsulanStatus | null | undefined): string {
  switch (status) {
    case 'proposed':
      return 'Diajukan'
    case 'approved':
      return 'Disetujui'
    case 'rejected':
      return 'Perlu revisi'
    case 'draft':
      return 'Draft'
    default:
      return 'Belum diisi'
  }
}

export function pemantauanLaporanStatusTone(
  status: PkUsulanStatus | null | undefined,
  hasRealisasi: boolean,
): string {
  if (!hasRealisasi && (!status || status === 'draft')) return 'empty'
  switch (status) {
    case 'proposed':
      return 'proposed'
    case 'approved':
      return 'approved'
    case 'rejected':
      return 'rejected'
    default:
      return 'draft'
  }
}

/** Angka realisasi tanpa simbol persen. */
export function formatRealisasiDisplay(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) return '—'
  return formatPemantauanNum(value)
}

export function groupBySasaranKey<T extends { sasaranKey: string }>(
  items: T[],
): { sasaranKey: string; items: T[] }[] {
  const map = new Map<string, T[]>()
  for (const it of items) {
    const list = map.get(it.sasaranKey) ?? []
    list.push(it)
    map.set(it.sasaranKey, list)
  }
  return [...map.entries()].map(([sasaranKey, rows]) => ({ sasaranKey, items: rows }))
}