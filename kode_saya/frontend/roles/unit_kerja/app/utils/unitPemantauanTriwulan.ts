import type { KinerjaIntegrationLevel, LaporanTriwulan, LevelLaporanCapaianLine } from '@/utils/kinerjaIntegrationStore'
import type { PkUsulanStatus } from '@/utils/kinerjaTargetDisplay'
import { formatPemantauanNum } from '@/utils/pemantauanDisplay'
import type { PemantauanTwAccessState } from './pemantauanTwAccessStore'
import {
  activeTriwulanFromCalendar,
  isDateInPengisianWindow,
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
  const calYear = date.getFullYear()
  if (tahunRenstra > calYear) return null
  if (tahunRenstra < calYear) return 'IV'
  const calendar = getPemantauanTwCalendarCached(tahunRenstra)
  return activeTriwulanFromCalendar(date, tahunRenstra, calendar)
}

/** Triwulan capaian kalender (periode laporan), tidak tergantung jendela pengisian. */
export function capaianTriwulanForDate(date: Date): LaporanTriwulan {
  return activeTriwulanForMonth(date.getMonth() + 1)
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
  }

  const st = options.laporanStatus ?? null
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
    phase === 'ditutup' && st === 'rejected' && options.access.revBuka[options.tw] === true

  const canEdit =
    !workflowLocked &&
    (phase === 'dibuka' || revAllowed || options.access.twPaksaBuka[options.tw] === true)

  const canOpen = true
  const readOnly = canOpen && !canEdit

  let hint = ''
  if (workflowLocked) {
    hint = st === 'proposed' ? 'Menunggu verifikator.' : 'Sudah disetujui.'
  } else if (phase === 'dibuka') {
    hint = 'Triwulan berjalan — dapat mengisi.'
  } else if (revAllowed) {
    hint = 'Jendela revisi verifikator — perbaiki lalu ajukan ulang (tanpa batas hari tetap).'
  } else if (phase === 'ditutup') {
    hint = 'Di luar jendela pengisian — hanya lihat. Revisi bila verifikator aktifkan tombol Revisi.'
  }

  return { phase, canOpen, canEdit, readOnly, hint }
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