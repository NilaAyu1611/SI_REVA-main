import type { KinerjaIntegrationLevel, LaporanTriwulan } from '@/utils/kinerjaIntegrationStore'
import { loadPemantauanTwAccess, type PemantauanTwAccessState } from '@/utils/pemantauanTwAccessStore'
import { loadPemantauanTwCalendar } from '@/utils/pemantauanTwCalendarStore'
import {
  PEMANTAUAN_TW_LABEL,
  PEMANTAUAN_TW_ORDER,
  resolvePemantauanTwUnitAccess,
} from '@/utils/unitPemantauanTriwulan'
import { triwulanLabelToRoman, triwulanRomanToFormLabel } from '@/utils/laporanTriwulanCompile'

export type LaporanTriwulanHeaderRecord = {
  id?: number | string
  tahun?: number
  triwulan?: string
  unitKerja?: string
  unit_kerja?: string
  status?: string
}

export type LaporanTriwulanIndexSlot = {
  tw: LaporanTriwulan
  formLabel: string
  title: string
  periodeHint: string
  periodePhase: 'dibuka' | 'belum' | 'ditutup'
  periodLocked: boolean
  laporanId: number | string | null
  laporanStatusLabel: string
  canBuat: boolean
  canLihat: boolean
  canHapus: boolean
}

export function mapLaporanHeaderStatusLabel(raw: string | null | undefined): string {
  if (!raw?.trim()) return 'Belum dibuat'
  const s = raw.trim().toLowerCase()
  if (s === 'draft') return 'Draft'
  if (s === 'submitted') return 'Menunggu persetujuan'
  if (s === 'approved' || s === 'disetujui') return 'Disetujui'
  if (s === 'rejected' || s === 'ditolak') return 'Ditolak'
  return raw.trim()
}

function normalizeUnitName(v: string): string {
  return String(v ?? '').trim().toLowerCase()
}

function findLaporanForTw(
  records: LaporanTriwulanHeaderRecord[],
  tahun: number,
  tw: LaporanTriwulan,
  unitKerja: string,
): LaporanTriwulanHeaderRecord | undefined {
  const unitKey = normalizeUnitName(unitKerja)
  return records.find((r) => {
    if (Number(r.tahun) !== tahun) return false
    if (triwulanLabelToRoman(String(r.triwulan ?? '')) !== tw) return false
    const u = normalizeUnitName(String(r.unitKerja ?? r.unit_kerja ?? ''))
    return !unitKey || !u || u === unitKey
  })
}

export function slotStatusBadgeClass(label: string): string {
  const s = label.toLowerCase()
  if (s.includes('belum')) return 'bg-slate-100 text-slate-600 border-slate-200'
  if (s.includes('draft')) return 'bg-amber-50 text-amber-700 border-amber-200'
  if (s.includes('menunggu')) return 'bg-blue-50 text-blue-700 border-blue-200'
  if (s.includes('disetujui')) return 'bg-emerald-50 text-emerald-700 border-emerald-200'
  if (s.includes('ditolak')) return 'bg-red-50 text-red-700 border-red-200'
  return 'bg-slate-100 text-slate-600 border-slate-200'
}

export function slotPeriodeBadgeClass(phase: LaporanTriwulanIndexSlot['periodePhase'], locked: boolean): string {
  if (locked) return 'bg-slate-100 text-slate-500 border-slate-200'
  if (phase === 'dibuka') return 'bg-emerald-50 text-emerald-700 border-emerald-200'
  if (phase === 'belum') return 'bg-violet-50 text-violet-700 border-violet-200'
  return 'bg-slate-100 text-slate-600 border-slate-200'
}

export function slotPeriodeBadgeLabel(phase: LaporanTriwulanIndexSlot['periodePhase'], locked: boolean): string {
  if (locked && phase !== 'dibuka') return 'Terkunci'
  if (phase === 'dibuka') return 'Periode dibuka'
  if (phase === 'belum') return 'Belum dibuka'
  return 'Periode ditutup'
}

function canCreateNewLaporan(
  tw: LaporanTriwulan,
  accessRes: ReturnType<typeof resolvePemantauanTwUnitAccess>,
  access: PemantauanTwAccessState,
): boolean {
  if (access.twPaksaKunci[tw]) return false
  if (access.twPaksaBuka[tw]) return true
  if (accessRes.phase === 'belum') return false
  if (accessRes.phase === 'ditutup') return false
  return accessRes.canOpen
}

export async function buildLaporanTriwulanIndexSlots(opts: {
  tahun: number
  unitKerja: string
  level: KinerjaIntegrationLevel
  laporanRecords: LaporanTriwulanHeaderRecord[]
}): Promise<LaporanTriwulanIndexSlot[]> {
  await loadPemantauanTwCalendar(opts.tahun)
  const access = await loadPemantauanTwAccess(opts.level, opts.tahun)

  return PEMANTAUAN_TW_ORDER.map((tw) => {
    const formLabel = triwulanRomanToFormLabel(tw)
    const hit = findLaporanForTw(opts.laporanRecords, opts.tahun, tw, opts.unitKerja)
    const hasLaporan = hit?.id != null && String(hit.id).trim() !== ''
    const accessRes = resolvePemantauanTwUnitAccess({
      tw,
      tahun: opts.tahun,
      level: opts.level,
      access,
    })

    const periodLocked = !hasLaporan && !canCreateNewLaporan(tw, accessRes, access)
    const laporanStatusLabel = hasLaporan
      ? mapLaporanHeaderStatusLabel(hit?.status)
      : 'Belum dibuat'

    const rawStatus = hit?.status?.trim().toLowerCase() ?? ''
    const canHapus = hasLaporan && (rawStatus === 'draft' || rawStatus === 'submitted')
    const canBuat = !hasLaporan && canCreateNewLaporan(tw, accessRes, access)
    const canLihat = hasLaporan

    let periodeHint = accessRes.hint?.trim() || ''
    if (!periodeHint) {
      if (accessRes.phase === 'dibuka') periodeHint = 'Masa pelaporan triwulan sedang berjalan.'
      else if (accessRes.phase === 'belum') periodeHint = 'Triwulan mendatang — belum dapat membuat laporan.'
      else periodeHint = 'Masa pelaporan ditutup. Laporan yang sudah ada tetap dapat dilihat.'
    }

    return {
      tw,
      formLabel,
      title: PEMANTAUAN_TW_LABEL[tw],
      periodeHint,
      periodePhase: accessRes.phase,
      periodLocked,
      laporanId: hasLaporan ? hit!.id! : null,
      laporanStatusLabel,
      canBuat,
      canLihat,
      canHapus,
    }
  })
}