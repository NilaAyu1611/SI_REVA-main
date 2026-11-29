import type { KinerjaIntegrationLevel, LaporanTriwulan, LevelLaporanRecord, PkUsulanStatus } from '@/utils/kinerjaIntegrationStore'
import {
  dedupeLevelLaporanByIndikator,
  getLevelLaporanForUnit,
  listLevelLaporanRecordsForServerPush,
} from '@/utils/kinerjaIntegrationStore'
import type { UnitDashboardPemantauanSlot } from '@/utils/unitDashboardPemantauanSlots'
import type { PemantauanTwAccessState } from '@/utils/pemantauanTwAccessStore'
import { getPemantauanTwCalendarCached } from '@/utils/pemantauanTwCalendarStore'
import {
  formatIsoDateId,
  formatTwCalendarPeriodLabel,
  twPengisianAkhirDate,
  twPengisianMulaiDate,
} from '@/utils/pemantauanTwCalendar'
import {
  activeTriwulanForDate,
  dashboardFocusTriwulan,
  PEMANTAUAN_TW_LABEL,
  PEMANTAUAN_TW_ORDER,
  pemantauanLaporanStatusLabel,
  resolvePemantauanTwUnitAccess,
  twCalendarPhase,
} from '@/utils/unitPemantauanTriwulan'
import { SIDEBAR_MENU_ROUTES } from '@/constants/sidebarMenuRoutes'

export type UnitTwCardTone = 'live' | 'warn' | 'muted' | 'success' | 'locked'

export type UnitTwDashboardCard = {
  tw: LaporanTriwulan
  title: string
  badge: string
  capaianLabel: string
  statusLine: string
  hint: string
  tone: UnitTwCardTone
  countdownTarget: Date | null
  countdownMode: 'until_close' | 'until_open' | null
  countdownCaption: string
  primaryLevel: KinerjaIntegrationLevel
  actionLabel: string
  actionTo: string
  canAct: boolean
  showCountdown: boolean
  /** Judul dekor kartu (uppercase). */
  deckTitle: string
  /** Baris tanggal + jam (kalender admin). */
  deadlineBadge: string
  panelState: 'countdown' | 'waiting' | 'closed'
  /** Satu-satunya kartu yang menampilkan hitung mundur real-time (merah). */
  isFocusRealtime: boolean
  laporanRingkas: string
  indikatorTerisi: number
  indikatorTotal: number
  /** 0–100; 0 jika belum ada indikator laporan. */
  progressPercent: number
}

const LEVEL_ROUTE: Record<KinerjaIntegrationLevel, string> = {
  strategis: SIDEBAR_MENU_ROUTES.pemantauanSasaranStrategis,
  program: SIDEBAR_MENU_ROUTES.pemantauanSasaranProgram,
  kegiatan: SIDEBAR_MENU_ROUTES.pemantauanSasaranKegiatan,
}

const LEVEL_SHORT: Record<KinerjaIntegrationLevel, string> = {
  strategis: 'SS',
  program: 'SP',
  kegiatan: 'SK',
}

function twAllVerified(summary: ReturnType<typeof aggregateTwStatus>): boolean {
  return (
    summary.total > 0 &&
    summary.approved === summary.total &&
    summary.filled === summary.total
  )
}

/** Abaikan baris draft kosong (sering dobel di cache) yang tidak tampil di workbench. */
function isActiveLaporanRow(r: LevelLaporanRecord): boolean {
  const has =
    r.realisasi != null && String(r.realisasi).trim() !== ''
  const st = (r.status ?? 'draft') as PkUsulanStatus
  if (st === 'proposed' || st === 'rejected') return true
  if (st === 'approved') return has
  return has
}

function normalizeUnitName(s: string): string {
  return s.trim().toLowerCase()
}

function recordMatchesUnit(row: LevelLaporanRecord, unitName: string, unitKerjaId: number | null): boolean {
  const target = normalizeUnitName(unitName)
  if (!target) return false
  const u = normalizeUnitName(row.unitKerja ?? '')
  if (u && u === target) return true
  if (unitKerjaId != null) {
    const m = String(row.recordId).match(/^(\d+)@(\d+)$/)
    if (m && Number(m[2]) === unitKerjaId) return true
  }
  return false
}

function mergeTwAccess(states: PemantauanTwAccessState[]): PemantauanTwAccessState {
  const merged: PemantauanTwAccessState = {
    twPaksaBuka: {},
    revBuka: {},
    twPaksaKunci: {},
  }
  for (const st of states) {
    for (const tw of PEMANTAUAN_TW_ORDER) {
      if (st.twPaksaBuka[tw]) merged.twPaksaBuka[tw] = true
      if (st.revBuka[tw]) merged.revBuka[tw] = true
      if (st.twPaksaKunci[tw]) merged.twPaksaKunci[tw] = true
    }
  }
  return merged
}

function aggregateTwStatus(
  rows: LevelLaporanRecord[],
): { dominant: PkUsulanStatus | null; rejected: number; proposed: number; approved: number; draft: number; filled: number; total: number } {
  const st = { rejected: 0, proposed: 0, approved: 0, draft: 0, filled: 0, total: rows.length }
  let dominant: PkUsulanStatus | null = null
  for (const r of rows) {
    const has = r.realisasi != null && String(r.realisasi).trim() !== ''
    if (has) st.filled++
    const status = (r.status ?? 'draft') as PkUsulanStatus
    if (status === 'rejected') {
      st.rejected++
      dominant = 'rejected'
    } else if (status === 'proposed') {
      st.proposed++
      if (dominant !== 'rejected') dominant = 'proposed'
    } else if (status === 'approved') {
      st.approved++
      if (!dominant) dominant = 'approved'
    } else {
      st.draft++
      if (!dominant && has) dominant = 'draft'
    }
  }
  return { ...st, dominant }
}

/** Sama rekapan workbench: denominator = jumlah indikator master, lookup per recordId. */
function aggregateTwStatusFromMasterSlots(
  slots: UnitDashboardPemantauanSlot[],
  tahun: number,
  tw: LaporanTriwulan,
  unitKerjaId: number | null,
): ReturnType<typeof aggregateTwStatus> {
  const st = { rejected: 0, proposed: 0, approved: 0, draft: 0, filled: 0, total: slots.length }
  let dominant: PkUsulanStatus | null = null
  for (const slot of slots) {
    const lap = getLevelLaporanForUnit(slot.level, slot.recordId, tahun, tw, unitKerjaId)
    if (!lap) continue
    const has = lap.realisasi != null && String(lap.realisasi).trim() !== ''
    if (has) st.filled++
    const status = (lap.status ?? 'draft') as PkUsulanStatus
    if (status === 'rejected') {
      st.rejected++
      dominant = 'rejected'
    } else if (status === 'proposed') {
      st.proposed++
      if (dominant !== 'rejected') dominant = 'proposed'
    } else if (status === 'approved') {
      st.approved++
      if (!dominant) dominant = 'approved'
    } else if (has) {
      st.draft++
      if (!dominant) dominant = 'draft'
    }
  }
  return { ...st, dominant }
}

/** Level pemantauan unit (Setama → SP, Biro → SK, LAN → SS). */
function pickPrimaryLevel(levels: KinerjaIntegrationLevel[]): KinerjaIntegrationLevel {
  if (levels.length === 1) return levels[0]!
  if (levels.includes('kegiatan')) return 'kegiatan'
  if (levels.includes('program')) return 'program'
  if (levels.includes('strategis')) return 'strategis'
  return 'kegiatan'
}

function formatLaporanRingkas(
  summary: ReturnType<typeof aggregateTwStatus>,
  laporanStatus: PkUsulanStatus | null,
  level: KinerjaIntegrationLevel,
): string {
  const scope = LEVEL_SHORT[level]
  if (summary.total === 0) return `Belum ada laporan pemantauan ${scope}`
  const base = `${summary.filled}/${summary.total} indikator terisi (${scope})`
  if (twAllVerified(summary)) {
    return `${base} · sudah diverifikasi`
  }
  if (summary.approved > 0) {
    const rest = summary.total - summary.approved
    return `${base} · ${summary.approved} disetujui${rest > 0 ? `, ${rest} belum selesai` : ''}`
  }
  if (summary.rejected > 0) return `${base} · ${summary.rejected} dikembalikan`
  if (summary.proposed > 0) return `${base} · menunggu verifikasi`
  if (laporanStatus) return `${base} · ${pemantauanLaporanStatusLabel(laporanStatus)}`
  return base
}

function pickFocusRealtimeTw(
  cards: UnitTwDashboardCard[],
  focusTw: LaporanTriwulan,
  now: Date,
): LaporanTriwulan {
  const focusCard = cards.find((c) => c.tw === focusTw)
  if (focusCard?.showCountdown && focusCard.countdownTarget && focusCard.countdownTarget.getTime() > now.getTime()) {
    return focusTw
  }
  const warnFuture = cards.find(
    (c) =>
      c.tone === 'warn' &&
      c.showCountdown &&
      c.countdownTarget &&
      c.countdownTarget.getTime() > now.getTime(),
  )
  if (warnFuture) return warnFuture.tw
  const anyFuture = cards.find(
    (c) => c.showCountdown && c.countdownTarget && c.countdownTarget.getTime() > now.getTime(),
  )
  if (anyFuture) return anyFuture.tw
  return focusTw
}

function clampCountdownShow(
  show: boolean,
  mode: 'until_close' | 'until_open' | null,
  target: Date | null,
  now: Date,
): boolean {
  if (!show || !target) return false
  if (mode === 'until_close' && target.getTime() <= now.getTime()) return false
  if (mode === 'until_open' && target.getTime() <= now.getTime()) return false
  return true
}

/** Jam fokus dashboard: selalu ke tanggal akhir pengisian (kalender admin) bila belum lewat. */
function applyFocusTwPengisianDeadline(options: {
  tw: LaporanTriwulan
  focusTw: LaporanTriwulan
  now: Date
  mulai: Date | null
  akhir: Date | null
  state: {
    countdownTarget: Date | null
    countdownMode: 'until_close' | 'until_open' | null
    countdownCaption: string
    showCountdown: boolean
  }
}) {
  const { tw, focusTw, now, mulai, akhir, state } = options
  if (tw !== focusTw || !akhir || akhir.getTime() <= now.getTime()) return

  if (mulai && now.getTime() < mulai.getTime()) {
    state.countdownTarget = mulai
    state.countdownMode = 'until_open'
    state.countdownCaption = 'Hitung mundur sampai jendela pengisian dibuka'
    state.showCountdown = true
    return
  }

  state.countdownTarget = akhir
  state.countdownMode = 'until_close'
  state.countdownCaption = 'Sisa waktu sampai batas pengisian terakhir'
  state.showCountdown = true
}

export function buildUnitTwDashboardCards(options: {
  tahun: number
  unitName: string
  unitKerjaId: number | null
  pemantauanLevels: KinerjaIntegrationLevel[]
  accessByLevel: Map<KinerjaIntegrationLevel, PemantauanTwAccessState>
  laporan: LevelLaporanRecord[]
  slugBase: string
  pemantauanSlots?: UnitDashboardPemantauanSlot[]
  now?: Date
}): UnitTwDashboardCard[] {
  const now = options.now ?? new Date()
  const calendar = getPemantauanTwCalendarCached(options.tahun)
  const activeTw = activeTriwulanForDate(now, options.tahun)
  const focusTwCapaian = dashboardFocusTriwulan(now, options.tahun)
  const primaryLevel = pickPrimaryLevel(options.pemantauanLevels)
  const accessStates = options.pemantauanLevels.map(
    (lv) => options.accessByLevel.get(lv) ?? { twPaksaBuka: {}, revBuka: {}, twPaksaKunci: {} },
  )
  const access = mergeTwAccess(accessStates)

  const cards: UnitTwDashboardCard[] = []

  for (const tw of PEMANTAUAN_TW_ORDER) {
    const w = calendar[tw]
    const phase = twCalendarPhase(tw, activeTw, { now, tahun: options.tahun })
    const twRows = dedupeLevelLaporanByIndikator(
      listLevelLaporanRecordsForServerPush(options.tahun, primaryLevel).filter(
        (r) =>
          r.triwulan === tw &&
          recordMatchesUnit(r, options.unitName, options.unitKerjaId) &&
          isActiveLaporanRow(r),
      ),
    )
    const summary =
      options.pemantauanSlots?.length
        ? aggregateTwStatusFromMasterSlots(
            options.pemantauanSlots,
            options.tahun,
            tw,
            options.unitKerjaId,
          )
        : aggregateTwStatus(twRows)
    const laporanStatus = summary.dominant
    const accessRes = resolvePemantauanTwUnitAccess({
      tw,
      tahun: options.tahun,
      level: primaryLevel,
      access,
      laporanStatus,
      now,
    })

    const mulai = twPengisianMulaiDate(w)
    const akhir = twPengisianAkhirDate(w)
    const batasLabel = akhir ? formatIsoDateId(w.pengisianAkhir) : '—'

    let tone: UnitTwCardTone = 'muted'
    let statusLine = ''
    let countdownTarget: Date | null = null
    let countdownMode: 'until_close' | 'until_open' | null = null
    let countdownCaption = ''
    let actionLabel = 'Buka pemantauan'
    let canAct = accessRes.canOpen
    let showCountdown = false

    if (accessRes.phase === 'belum' && !access.twPaksaBuka[tw]) {
      tone = 'locked'
      countdownTarget = mulai
      countdownMode = 'until_open'
      countdownCaption = 'Hitung mundur sampai pengisian dibuka'
      showCountdown = !!countdownTarget
      const mulaiLabel = mulai ? formatIsoDateId(w.pengisianMulai) : '—'
      const akhirLabel = akhir ? formatIsoDateId(w.pengisianAkhir) : '—'
      statusLine = `Belum dibuka · isi ${mulaiLabel} – ${akhirLabel}`
      actionLabel = 'Belum tersedia'
      canAct = false
    } else if (summary.rejected > 0 && accessRes.canEdit && laporanStatus === 'rejected') {
      tone = 'warn'
      statusLine = `Dikembalikan verifikator · ${summary.rejected} indikator perlu perbaikan · batas ${batasLabel}`
      countdownTarget = akhir && now <= akhir ? akhir : null
      countdownMode = countdownTarget ? 'until_close' : null
      countdownCaption = countdownTarget ? 'Sisa waktu perbaikan (jendela revisi aktif)' : 'Jendela revisi aktif — segera perbaiki'
      showCountdown = !!countdownTarget
      actionLabel = 'Perbaiki laporan'
      canAct = accessRes.canEdit || accessRes.canOpen
    } else if (accessRes.phase === 'dibuka' && accessRes.canEdit) {
      tone = 'live'
      const unfilled = Math.max(0, summary.total - summary.filled)
      const inCalendarWindow = mulai && akhir && now >= mulai && now <= akhir
      statusLine =
        unfilled > 0
          ? `Pengisian dibuka · ${summary.filled} terisi, ${unfilled} belum · batas ${batasLabel}`
          : inCalendarWindow
            ? `Pengisian dibuka · batas ${batasLabel}`
            : `Pengisian dibuka admin · batas kalender ${batasLabel}`
      if (inCalendarWindow && akhir) {
        countdownTarget = akhir
        countdownMode = 'until_close'
        countdownCaption = 'Sisa waktu pengisian'
        showCountdown = true
      } else if (akhir && akhir.getTime() > now.getTime()) {
        countdownTarget = akhir
        countdownMode = 'until_close'
        countdownCaption = 'Sisa waktu (buka paksa / revisi)'
        showCountdown = true
      } else {
        countdownTarget = null
        showCountdown = false
      }
      actionLabel = summary.filled > 0 ? 'Lanjutkan pengisian' : 'Isi laporan'
      canAct = true
    } else if (twAllVerified(summary)) {
      tone = 'success'
      statusLine = `Sudah diverifikasi · ${summary.approved} indikator disetujui (${LEVEL_SHORT[primaryLevel]})`
      actionLabel = 'Lihat laporan'
      canAct = accessRes.canOpen
    } else if (summary.approved > 0 && summary.rejected === 0 && summary.proposed === 0) {
      tone = summary.filled >= summary.total ? 'live' : 'muted'
      const rest = summary.total - summary.approved
      statusLine = `${summary.approved} indikator disetujui · ${rest} belum diverifikasi (${LEVEL_SHORT[primaryLevel]})`
      actionLabel = rest > 0 ? 'Lanjutkan pengisian' : 'Lihat laporan'
      canAct = accessRes.canOpen || accessRes.canEdit
    } else if (accessRes.phase === 'ditutup') {
      tone = 'muted'
      statusLine =
        summary.filled > 0
          ? `${pemantauanLaporanStatusLabel(laporanStatus)} · di luar jendela pengisian`
          : `Tidak ada pengisian · jendela ditutup`
      actionLabel = 'Lihat laporan'
      canAct = accessRes.canOpen
    } else {
      tone = accessRes.canEdit ? 'live' : 'muted'
      statusLine = accessRes.hint || 'Pemantauan triwulan'
      if (accessRes.canEdit && akhir) {
        countdownTarget = akhir
        countdownMode = 'until_close'
        countdownCaption = 'Sisa waktu pengisian'
        showCountdown = true
      }
      actionLabel = accessRes.canEdit ? 'Isi laporan' : 'Lihat'
      canAct = accessRes.canOpen
    }

    {
      const cd = { countdownTarget, countdownMode, countdownCaption, showCountdown }
      applyFocusTwPengisianDeadline({
        tw,
        focusTw: focusTwCapaian,
        now,
        mulai,
        akhir,
        state: cd,
      })
      countdownTarget = cd.countdownTarget
      countdownMode = cd.countdownMode
      countdownCaption = cd.countdownCaption
      showCountdown = cd.showCountdown
    }

    showCountdown = clampCountdownShow(showCountdown, countdownMode, countdownTarget, now)

    if (
      !showCountdown &&
      tw === focusTwCapaian &&
      accessRes.phase === 'belum' &&
      !access.twPaksaBuka[tw] &&
      mulai &&
      mulai.getTime() > now.getTime()
    ) {
      tone = 'locked'
      countdownTarget = mulai
      countdownMode = 'until_open'
      countdownCaption = 'Hitung mundur sampai jendela pengisian dibuka'
      showCountdown = true
      const mulaiLabel = formatIsoDateId(w.pengisianMulai)
      const akhirLabel = akhir ? formatIsoDateId(w.pengisianAkhir) : '—'
      statusLine = `Sesi capaian TW ${tw} · pengisian ${mulaiLabel} – ${akhirLabel}`
      actionLabel = 'Belum tersedia'
      canAct = false
    }

    const panelState: UnitTwDashboardCard['panelState'] = showCountdown
      ? countdownMode === 'until_open'
        ? 'waiting'
        : 'countdown'
      : 'closed'

    let deadlineBadge = '—'
    if (showCountdown && countdownMode === 'until_close' && akhir) {
      deadlineBadge = `${batasLabel} · 23:59 WIB`
    } else if (showCountdown && countdownMode === 'until_open' && mulai) {
      deadlineBadge = `Dibuka ${formatIsoDateId(w.pengisianMulai)} · 00:00 WIB`
    } else if (akhir) {
      deadlineBadge = `Jendela: ${formatIsoDateId(w.pengisianMulai)} – ${batasLabel}`
    }

    cards.push({
      tw,
      title: `Pemantauan ${PEMANTAUAN_TW_LABEL[tw]}`,
      deckTitle: `Pemantauan · ${PEMANTAUAN_TW_LABEL[tw]}`.toUpperCase(),
      badge: `Laporan ${options.tahun}`,
      capaianLabel: `Capaian ${formatTwCalendarPeriodLabel(tw, w, options.tahun)}`,
      deadlineBadge,
      panelState,
      statusLine,
      hint: accessRes.hint,
      tone,
      countdownTarget,
      countdownMode,
      countdownCaption,
      primaryLevel,
      actionLabel,
      actionTo: `${options.slugBase}${LEVEL_ROUTE[primaryLevel]}?tahun=${options.tahun}&tw=${tw}`,
      canAct,
      showCountdown,
      isFocusRealtime: false,
      laporanRingkas: formatLaporanRingkas(summary, laporanStatus, primaryLevel),
      indikatorTerisi: summary.filled,
      indikatorTotal: summary.total,
      progressPercent:
        summary.total > 0 ? Math.min(100, Math.round((summary.filled / summary.total) * 100)) : 0,
    })
  }

  const focusTw = pickFocusRealtimeTw(cards, focusTwCapaian, now)
  for (const c of cards) {
    c.isFocusRealtime = c.tw === focusTw
  }

  return cards
}