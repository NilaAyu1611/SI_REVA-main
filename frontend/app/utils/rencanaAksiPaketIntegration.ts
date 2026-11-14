import { kegiatanIntegrationRowKey } from '@/utils/kinerjaKegiatanRecordId'
import {
  getLevelPkUsulan,
  levelPkStatusLabel,
  saveLevelPkUsulan,
  type LevelPkUsulanRecord,
  type LevelRencanaAksiLine,
} from '@/utils/kinerjaIntegrationStore'
import { appendRaPaketHistory } from '@/utils/raPaketUsulanHistory'
import type { PkUsulanStatus } from '@/utils/kinerjaTargetDisplay'
import {
  parseRencanaAksiApiList,
  rencanaAksiIndikatorKinerjaId,
  rencanaAksiSkId,
  rencanaAksiTitle,
  type RawRencanaAksiRow,
} from '@/utils/masterRencanaAksiRows'
import {
  buildKegiatanPreviewByUnit,
  type VerifikatorPreviewUnitGroup,
  type VerifikatorPreviewUnitRow,
} from '@/utils/verifikatorLevelPreviewRows'

export type RaPaketStats = {
  denganRa: number
  menunggu: number
  disetujui: number
  ditolak: number
  draft: number
}

export function countRencanaAksiByIndikatorId(raRaw: unknown): Map<number, number> {
  const map = new Map<number, number>()
  for (const row of parseRencanaAksiApiList(raRaw)) {
    const ikuId = rencanaAksiIndikatorKinerjaId(row)
    if (!ikuId) continue
    map.set(ikuId, (map.get(ikuId) ?? 0) + 1)
  }
  return map
}

/** @deprecated Gunakan countRencanaAksiByIndikatorId */
export function countRencanaAksiBySkId(raRaw: unknown): Map<number, number> {
  const map = new Map<number, number>()
  for (const row of parseRencanaAksiApiList(raRaw)) {
    const skId = rencanaAksiSkId(row)
    if (!skId) continue
    map.set(skId, (map.get(skId) ?? 0) + 1)
  }
  return map
}

export function rencanaAksiLinesForIndikator(
  raRaw: unknown,
  indikatorKinerjaId: number,
): LevelRencanaAksiLine[] {
  const out: LevelRencanaAksiLine[] = []
  for (const row of parseRencanaAksiApiList(raRaw)) {
    if (rencanaAksiIndikatorKinerjaId(row) !== indikatorKinerjaId) continue
    const title = rencanaAksiTitle(row)
    if (!title) continue
    out.push({ id: String(row.id ?? out.length), uraian: title })
  }
  return out
}

/** API dulu; jika kosong (mis. setelah sinkron), pakai snapshot paket di localStorage. */
export function resolveRaActivityLinesForIndikator(
  raRaw: unknown,
  indikatorKinerjaId: number,
  tahun: number,
): LevelRencanaAksiLine[] {
  const fromApi = rencanaAksiLinesForIndikator(raRaw, indikatorKinerjaId)
  if (fromApi.length) return fromApi
  const pkg = getLevelPkUsulan('rencana-aksi', indikatorKinerjaId, tahun)
  const snap = pkg?.rencanaAksi?.filter((l) => String(l.uraian ?? '').trim()) ?? []
  return snap.length ? snap : []
}

export function rencanaAksiLinesForSk(raRaw: unknown, skId: number): LevelRencanaAksiLine[] {
  const out: LevelRencanaAksiLine[] = []
  for (const row of parseRencanaAksiApiList(raRaw)) {
    if (rencanaAksiSkId(row) !== skId) continue
    const title = rencanaAksiTitle(row)
    if (!title) continue
    out.push({ id: String(row.id ?? out.length), uraian: title })
  }
  return out
}

function targetPkDisplayForIndikator(
  indikatorRecordId: number | string,
  tahun: number,
): { text: string; approved: boolean } {
  const pk = getLevelPkUsulan('kegiatan', indikatorRecordId, tahun)
  if (!pk) return { text: 'Belum disetujui', approved: false }
  if (pk.status === 'approved') {
    const t = pk.targetDisetujui ?? pk.targetUsulan
    return { text: t != null ? String(t) : '—', approved: true }
  }
  if (pk.status === 'proposed') {
    return { text: pk.targetUsulan != null ? String(pk.targetUsulan) : 'Menunggu verifikasi PK', approved: false }
  }
  return { text: 'Belum disetujui', approved: false }
}

function raPaketStatusLabel(
  pkApproved: boolean,
  raCount: number,
  pkgStatus?: PkUsulanStatus,
): string {
  if (!pkApproved) return 'Menunggu target PK'
  if (raCount === 0) return 'Belum ada rencana aksi'
  if (!pkgStatus || pkgStatus === 'draft') return 'Draft'
  if (pkgStatus === 'proposed') return 'Diusulkan ke verifikator'
  if (pkgStatus === 'approved') return 'Disetujui'
  if (pkgStatus === 'rejected') return 'Ditolak'
  return levelPkStatusLabel(pkgStatus)
}

export type RaPaketStatusTone = 'neutral' | 'draft' | 'proposed' | 'approved' | 'rejected'

/** Label & aksi untuk tampilan unit perencanaan (lebih eksplisit dari verifikator). */
export type RaPaketStatusUi = {
  pkgStatus?: PkUsulanStatus
  label: string
  tone: RaPaketStatusTone
  catatanVerifikator: string | null
  canEditActivities: boolean
  canSubmitPaket: boolean
}

export function raPaketStatusUiForIndikator(options: {
  indikatorKinerjaId: number
  tahun: number
  activityCount: number
  pkApproved?: boolean
  /** Jika false (kunci verifikator), unit tidak bisa edit aktivitas / ajukan paket. */
  inputOpen?: boolean
}): RaPaketStatusUi {
  const pkApproved = options.pkApproved !== false
  const count = options.activityCount
  const inputOpen = options.inputOpen !== false
  const pkg = getLevelPkUsulan('rencana-aksi', options.indikatorKinerjaId, options.tahun)
  const s = pkg?.status
  const catatan = String(pkg?.catatanVerifikator ?? '').trim() || null

  const gate = (
    ui: Omit<RaPaketStatusUi, never>,
  ): RaPaketStatusUi => {
    if (inputOpen) return ui
    return {
      ...ui,
      canEditActivities: false,
      canSubmitPaket: false,
    }
  }

  if (!pkApproved) {
    return gate({
      pkgStatus: s,
      label: 'Menunggu target PK',
      tone: 'neutral',
      catatanVerifikator: catatan,
      canEditActivities: false,
      canSubmitPaket: false,
    })
  }
  if (count === 0) {
    return gate({
      pkgStatus: s,
      label: 'Belum ada aktivitas',
      tone: 'neutral',
      catatanVerifikator: catatan,
      canEditActivities: true,
      canSubmitPaket: false,
    })
  }
  if (!s || s === 'draft') {
    return gate({
      pkgStatus: s ?? 'draft',
      label: 'Draft — belum diajukan',
      tone: 'draft',
      catatanVerifikator: catatan,
      canEditActivities: true,
      canSubmitPaket: true,
    })
  }
  if (s === 'proposed') {
    return gate({
      pkgStatus: s,
      label: 'Diusulkan',
      tone: 'proposed',
      catatanVerifikator: catatan,
      canEditActivities: false,
      canSubmitPaket: false,
    })
  }
  if (s === 'approved') {
    return gate({
      pkgStatus: s,
      label: 'Disetujui',
      tone: 'approved',
      catatanVerifikator: catatan,
      canEditActivities: false,
      canSubmitPaket: false,
    })
  }
  if (s === 'rejected') {
    return gate({
      pkgStatus: s,
      label: 'Ditolak',
      tone: 'rejected',
      catatanVerifikator: catatan,
      canEditActivities: true,
      canSubmitPaket: true,
    })
  }
  return gate({
    pkgStatus: s,
    label: raPaketStatusLabel(true, count, s),
    tone: 'neutral',
    catatanVerifikator: catatan,
    canEditActivities: true,
    canSubmitPaket: count > 0,
  })
}

/** Satu baris = satu indikator SK (sama sumber dengan verifikator kegiatan), + hitungan RA per SK. */
export function buildRencanaAksiIndikatorPreviewByUnit(
  skRaw: unknown,
  raRaw: unknown,
  tahun: string,
): VerifikatorPreviewUnitGroup[] {
  const y = Number(tahun)
  const raByIku = countRencanaAksiByIndikatorId(raRaw)
  const base = buildKegiatanPreviewByUnit(skRaw, tahun)
  return base.map((g) => ({
    ...g,
    rows: g.rows.map((row) => mergeRaPaketIntoRow(row, raByIku, y)),
  }))
}

export function mergeRaPaketIntoRow(
  row: VerifikatorPreviewUnitRow,
  raByIku: Map<number, number>,
  tahun: number,
  raRaw?: unknown,
): VerifikatorPreviewUnitRow {
  const ikuId = Number(row.recordId ?? 0)
  const raFromApi = ikuId > 0 ? (raByIku.get(ikuId) ?? 0) : 0
  const activityLines =
    ikuId > 0 ? resolveRaActivityLinesForIndikator(raRaw, ikuId, tahun) : []
  const raCount = Math.max(raFromApi, activityLines.length)
  const pk = targetPkDisplayForIndikator(row.recordId, tahun)
  const pkg = getLevelPkUsulan('rencana-aksi', row.recordId, tahun)
  const pkgStatus = pkg?.status
  const renstraDisplay = row.targetDisplay
  const kegiatanPk = getLevelPkUsulan('kegiatan', row.recordId, tahun)
  let targetPkDisplay = pk.text
  if (pk.approved) {
    const t = kegiatanPk?.targetDisetujui ?? kegiatanPk?.targetUsulan
    if (t != null) targetPkDisplay = String(t)
  } else if (kegiatanPk?.targetUsulan != null) {
    targetPkDisplay = String(kegiatanPk.targetUsulan)
  }
  return {
    ...row,
    raCount,
    pkApproved: pk.approved,
    targetDisplay: renstraDisplay,
    usulanDisplay: targetPkDisplay,
    pkStatus: pkgStatus,
    statusLabel: raPaketStatusLabel(pk.approved, raCount, pkgStatus),
    raActivityLabels: activityLines.map((l) => l.uraian),
  }
}

export function mergeRaPaketIntoRows(
  rows: VerifikatorPreviewUnitRow[],
  raRaw: unknown,
  tahun: string,
): VerifikatorPreviewUnitRow[] {
  const raByIku = countRencanaAksiByIndikatorId(raRaw)
  const y = Number(tahun)
  if (!Number.isFinite(y)) return rows
  return rows.map((row) => mergeRaPaketIntoRow(row, raByIku, y, raRaw))
}

export function computeRaPaketStats(
  rows: VerifikatorPreviewUnitRow[],
  tahun: string,
): RaPaketStats {
  const y = Number(tahun)
  const out: RaPaketStats = { denganRa: 0, menunggu: 0, disetujui: 0, ditolak: 0, draft: 0 }
  if (!Number.isFinite(y)) return out
  for (const row of rows) {
    const count = row.raCount ?? 0
    if (count > 0) out.denganRa++
    const pkg = getLevelPkUsulan('rencana-aksi', row.recordId, y)
    if (pkg?.status === 'proposed') out.menunggu++
    else if (pkg?.status === 'approved') out.disetujui++
    else if (pkg?.status === 'rejected') out.ditolak++
    else if (pkg?.status === 'draft') out.draft++
  }
  return out
}

/**
 * Filter baris di layar verifikator RA.
 * `all` = semua indikator dengan PK OK yang sudah punya aktivitas (draft / menunggu / disetujui / ditolak).
 */
export function verifikatorRaRowMatchesFilter(
  row: VerifikatorPreviewUnitRow,
  filter: string,
): boolean {
  if (filter === 'menunggu_pk') return row.pkApproved !== true
  if (!row.pkApproved) return false
  const ra = row.raCount ?? 0
  const s = row.pkStatus
  if (filter === 'belum') return ra === 0
  if (filter === 'all') {
    if (ra > 0) return true
    // Paket pernah diajukan / diputuskan walau hitungan API sempat 0
    return s === 'proposed' || s === 'approved' || s === 'rejected' || s === 'draft'
  }
  return rowMatchesRaPaketStatus(row, filter)
}

export function rowMatchesRaPaketStatus(row: VerifikatorPreviewUnitRow, filter: string): boolean {
  if (filter === 'all') return true
  const pkApproved = row.pkApproved === true
  const raCount = row.raCount ?? 0
  const s = row.pkStatus
  switch (filter) {
    case 'diusulkan':
      return s === 'proposed'
    case 'disetujui':
      return s === 'approved'
    case 'ditolak':
      return s === 'rejected'
    case 'draft':
      return s === 'draft' || (!s && pkApproved && raCount > 0)
    case 'menunggu_pk':
      return !pkApproved
    case 'belum':
      return pkApproved && raCount === 0
    default:
      return true
  }
}

export function submitRaPaketForIndikator(options: {
  recordId: number | string
  tahun: number
  unitKerja: string
  skId: number
  raRaw: unknown
}): { ok: true } | { ok: false; message: string } {
  const pk = getLevelPkUsulan('kegiatan', options.recordId, options.tahun)
  if (pk?.status !== 'approved') {
    return { ok: false, message: 'Target PK indikator ini belum disetujui verifikator.' }
  }
  const ikuId = Number(options.recordId)
  const lines = rencanaAksiLinesForIndikator(options.raRaw, ikuId)
  if (!lines.length) {
    return { ok: false, message: 'Isi minimal satu aktivitas rencana aksi untuk indikator ini.' }
  }
  const existing = getLevelPkUsulan('rencana-aksi', options.recordId, options.tahun)
  const record: LevelPkUsulanRecord = {
    level: 'rencana-aksi',
    recordId: options.recordId,
    rowKey: kegiatanIntegrationRowKey(options.recordId),
    tahun: options.tahun,
    unitKerja: options.unitKerja,
    targetUsulan: existing?.targetUsulan ?? pk.targetDisetujui ?? pk.targetUsulan,
    targetDisetujui: pk.targetDisetujui ?? pk.targetUsulan,
    baselineNilai: existing?.baselineNilai ?? null,
    linkReferensi: existing?.linkReferensi ?? '',
    rencanaAksi: lines,
    status: 'proposed',
    updatedAt: new Date().toISOString(),
  }
  const wasRejected = existing?.status === 'rejected'
  saveLevelPkUsulan(record)
  appendRaPaketHistory(ikuId, options.tahun, {
    eventType: wasRejected ? 'resubmitted' : 'submitted',
    actorRole: 'unit',
    detail: `${lines.length} aktivitas`,
  })
  return { ok: true }
}

export function recordRaPaketVerifierDecision(options: {
  indikatorKinerjaId: number | string
  tahun: number
  decision: 'approved' | 'rejected'
  catatan?: string | null
}) {
  const ikuId = Number(options.indikatorKinerjaId)
  if (!ikuId || !Number.isFinite(options.tahun)) return
  appendRaPaketHistory(ikuId, options.tahun, {
    eventType: options.decision,
    actorRole: 'verifikator',
    catatan: options.decision === 'rejected' ? options.catatan ?? null : null,
  })
}

export function recordRaPaketActivityRevision(options: {
  indikatorKinerjaId: number
  tahun: number
  activityId: number
  preview?: string
}) {
  if (!options.indikatorKinerjaId) return
  appendRaPaketHistory(options.indikatorKinerjaId, options.tahun, {
    eventType: 'activity_saved',
    actorRole: 'unit',
    detail: options.preview
      ? `Aktivitas ID ${options.activityId}: ${options.preview}`
      : `Aktivitas ID ${options.activityId}`,
  })
}

/** Ajukan paket RA untuk semua indikator pada SK yang PK-nya sudah disetujui. */
export function submitRaPaketForSkIndikators(options: {
  skId: number
  tahun: number
  unitKerja: string
  indicatorRows: { recordId: number | string; sasaranRecordId?: number | string }[]
  raRaw: unknown
}): { submitted: number; skipped: number; errors: string[] } {
  let submitted = 0
  let skipped = 0
  const errors: string[] = []
  for (const row of options.indicatorRows) {
    const sk = Number(row.sasaranRecordId ?? 0)
    if (sk !== options.skId) continue
    const res = submitRaPaketForIndikator({
      recordId: row.recordId,
      tahun: options.tahun,
      unitKerja: options.unitKerja,
      skId: options.skId,
      raRaw: options.raRaw,
    })
    if (res.ok) submitted++
    else {
      skipped++
      if (!errors.includes(res.message)) errors.push(res.message)
    }
  }
  return { submitted, skipped, errors }
}
