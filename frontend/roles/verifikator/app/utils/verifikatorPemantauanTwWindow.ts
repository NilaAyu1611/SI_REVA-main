import type { LaporanTriwulan } from '@/utils/kinerjaIntegrationStore'
import type { PemantauanTwAccessState } from '@/utils/pemantauanTwAccessStore'
import {
  activeTriwulanForDate,
  twCalendarPhase,
  type PemantauanTwWindowPhase,
} from '@/utils/unitPemantauanTriwulan'
import { formatTwCalendarPeriodLabel } from '@/utils/pemantauanTwCalendar'
import { getPemantauanTwCalendarCached } from '@/utils/pemantauanTwCalendarStore'

export function pemantauanTwPeriodeForYear(tahun: number): Record<LaporanTriwulan, string> {
  const cal = getPemantauanTwCalendarCached(tahun)
  return {
    I: formatTwCalendarPeriodLabel('I', cal.I, tahun),
    II: formatTwCalendarPeriodLabel('II', cal.II, tahun),
    III: formatTwCalendarPeriodLabel('III', cal.III, tahun),
    IV: formatTwCalendarPeriodLabel('IV', cal.IV, tahun),
  }
}

/** @deprecated gunakan pemantauanTwPeriodeForYear(tahun) */
export const PEMANTAUAN_TW_PERIODE: Record<LaporanTriwulan, string> = pemantauanTwPeriodeForYear(new Date().getFullYear())

export type VerifikatorTwWindowMeta = {
  tw: LaporanTriwulan
  period: string
  /** Status efektif untuk unit mengisi laporan. */
  statusLabel: string
  /** Kelas badge di UI (mp-badge--*). */
  badgeClass: string
  phase: PemantauanTwWindowPhase
  /** Catatan kecil (override / revisi). */
  footnote: string | null
  isCalendarActive: boolean
}

const STATUS_BY_PHASE: Record<PemantauanTwWindowPhase, { label: string; badge: string }> = {
  dibuka: { label: 'Pengisian dibuka', badge: 'mp-badge--wait' },
  ditutup: { label: 'Periode ditutup', badge: 'mp-badge--draft' },
  belum: { label: 'Belum dibuka', badge: 'mp-badge--kosong' },
}

/** Ringkasan jendela TW untuk kartu verifikator & header. */
export function buildVerifikatorTwWindowMeta(
  tw: LaporanTriwulan,
  tahun: number,
  access: PemantauanTwAccessState,
  now: Date = new Date(),
): VerifikatorTwWindowMeta {
  const activeTw = activeTriwulanForDate(now, tahun)
  const isCalendarActive = activeTw === tw
  const periodMap = pemantauanTwPeriodeForYear(tahun)

  if (access.twPaksaKunci[tw]) {
    return {
      tw,
      period: periodMap[tw],
      statusLabel: 'Dikunci verifikator',
      badgeClass: 'mp-badge--rev',
      phase: 'belum',
      footnote: 'Unit tidak dapat mengisi',
      isCalendarActive: false,
    }
  }

  let phase = twCalendarPhase(tw, activeTw, { now, tahun })
  const footnotes: string[] = []

  if (access.twPaksaBuka[tw]) {
    phase = 'dibuka'
    if (!isCalendarActive) footnotes.push('Dibuka di luar kalender')
  }
  if (access.revBuka[tw]) {
    footnotes.push('Jendela revisi aktif')
  }

  const base = STATUS_BY_PHASE[phase]
  let statusLabel = base.label
  if (isCalendarActive && phase === 'dibuka' && !access.twPaksaBuka[tw]) {
    statusLabel = 'Triwulan berjalan · dibuka'
  }

  return {
    tw,
    period: periodMap[tw],
    statusLabel,
    badgeClass: base.badge,
    phase,
    footnote: footnotes.length ? footnotes.join(' · ') : null,
    isCalendarActive,
  }
}