import { kegiatanIntegrationRowKey } from '@/utils/kinerjaKegiatanRecordId'
import {
  getLevelPkUsulan,
  levelPkStatusLabel,
  saveLevelPkUsulan,
  type LevelPkUsulanRecord,
  type LevelRencanaAksiLine,
} from '@/utils/kinerjaIntegrationStore'
import { pkUsulanStoreRecordId } from '@/utils/kinerjaPkRecordId'
import { resolveProgramPkUsulanFromStore } from '@/utils/programPkUsulanApi'
import { resolveStrategisPkUsulanFromStore } from '@/utils/strategisPkUsulanApi'
import { appendRaPaketHistory } from '@/utils/raPaketUsulanHistory'
import {
  apiSubmitRaPaket,
  raPaketApiMessage,
  raPaketAnchorIndikatorId,
  type RaPaketUsulanApiRow,
  type RaPlanningLevel,
} from '@/utils/raPaketUsulanApi'
import { getRaPaketUsulanFromStore, raPaketStoreRecordId } from '@/utils/raPaketRecordId'
import type { PkUsulanStatus } from '@/utils/kinerjaTargetDisplay'
import type { KegiatanPkUsulanApiRow } from '@/utils/kegiatanPkUsulanApi'
import {
  parseRencanaAksiApiList,
  rencanaAksiAnchorKind,
  rencanaAksiIndikatorKinerjaIdKegiatan,
  rencanaAksiIndikatorProgramId,
  rencanaAksiIndikatorStrategisId,
  rencanaAksiSkId,
  rencanaAksiTitle,
  type RawRencanaAksiRow,
} from '@/utils/masterRencanaAksiRows'
import { resolveRaPlanningLevelFromPreviewRow } from '@/utils/raPlanningLevel'
import { rencanaAksiApiUrl, scopedRencanaAksiQuery } from '@/utils/rencanaAksiApiQuery'
import {
  flatFromKegiatanForRa,
  flatFromProgramForRa,
  flatFromStrategisForRa,
  groupRowsByUnit,
  type VerifikatorPreviewUnitGroup,
  type VerifikatorPreviewUnitRow,
} from '@/utils/verifikatorLevelPreviewRows'
import type { ProgramPkUsulanApiRow } from '@/utils/programPkUsulanApi'

export type RaPaketStats = {
  denganRa: number
  menunggu: number
  disetujui: number
  ditolak: number
  draft: number
}

export function countRencanaAksiByIndikatorId(
  raRaw: unknown,
  planningLevel?: RaPlanningLevel,
): Map<number, number> {
  const map = new Map<number, number>()
  for (const row of parseRencanaAksiApiList(raRaw)) {
    if (planningLevel && rencanaAksiAnchorKind(row) !== planningLevel) continue
    const ikuId =
      planningLevel === 'strategis'
        ? rencanaAksiIndikatorStrategisId(row)
        : planningLevel === 'program'
          ? rencanaAksiIndikatorProgramId(row)
          : rencanaAksiIndikatorKinerjaIdKegiatan(row)
    if (!ikuId) continue
    map.set(ikuId, (map.get(ikuId) ?? 0) + 1)
  }
  return map
}

/** Hitung aktivitas per indikator kinerja (SK) — tanpa fallback SS/SP (hindari bentrok ID). */
export function countRencanaAksiByKegiatanIndikatorId(raRaw: unknown): Map<number, number> {
  const map = new Map<number, number>()
  for (const row of parseRencanaAksiApiList(raRaw)) {
    const ikuId = rencanaAksiIndikatorKinerjaIdKegiatan(row)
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
  options?: {
    kegiatanOnly?: boolean
    planningLevel?: RaPlanningLevel
    unitKerjaId?: number | null
    tahun?: number | null
  },
): LevelRencanaAksiLine[] {
  const out: LevelRencanaAksiLine[] = []
  const level: RaPlanningLevel = options?.planningLevel ?? 'kegiatan'
  const scopeUk = Number(options?.unitKerjaId ?? 0)
  const scopeYear = Number(options?.tahun ?? 0)
  if (!(scopeUk > 0 && scopeYear > 0)) return out
  const matchId = (row: RawRencanaAksiRow) => {
    if (rencanaAksiAnchorKind(row) !== level) return 0
    if (level === 'strategis') return rencanaAksiIndikatorStrategisId(row)
    if (level === 'program') return rencanaAksiIndikatorProgramId(row)
    return rencanaAksiIndikatorKinerjaIdKegiatan(row)
  }
  for (const row of parseRencanaAksiApiList(raRaw)) {
    if (matchId(row) !== indikatorKinerjaId) continue
    const rowUk = Number(row.unitKerjaId ?? row.unit_kerja_id ?? 0)
    const rowTahun = Number(row.tahun ?? 0)
    if (rowUk !== scopeUk || rowTahun !== scopeYear) continue
    const title = rencanaAksiTitle(row)
    if (!title) continue
    out.push({ id: String(row.id ?? out.length), uraian: title })
  }
  return out
}

function raScopeKey(level: RaPlanningLevel, indikatorId: number, unitId: number, tahun: number): string {
  return `${level}:${indikatorId}:${unitId}:${tahun}`
}

function indexRaActivities(raw: unknown): Map<string, LevelRencanaAksiLine[]> {
  const index = new Map<string, LevelRencanaAksiLine[]>()
  for (const row of parseRencanaAksiApiList(raw)) {
    const level = rencanaAksiAnchorKind(row)
    const indicator = level === 'strategis' ? rencanaAksiIndikatorStrategisId(row)
      : level === 'program' ? rencanaAksiIndikatorProgramId(row)
        : rencanaAksiIndikatorKinerjaIdKegiatan(row)
    const unit = Number(row.unitKerjaId ?? row.unit_kerja_id)
    const year = Number(row.tahun)
    const title = rencanaAksiTitle(row)
    if (!(indicator > 0 && unit > 0 && year > 0) || !title) continue
    const key = raScopeKey(level, indicator, unit, year)
    const lines = index.get(key) ?? []
    lines.push({ id: String(row.id), uraian: title })
    index.set(key, lines)
  }
  return index
}

/** Hanya aktivitas dengan konteks unit dan tahun yang tercatat. */
export function resolveRaActivityLinesForIndikator(
  raRaw: unknown,
  indikatorKinerjaId: number,
  tahun: number,
  planningLevel: RaPlanningLevel = 'kegiatan',
  unitKerjaId?: number | null,
): LevelRencanaAksiLine[] {
  const fromApi = rencanaAksiLinesForIndikator(raRaw, indikatorKinerjaId, {
    planningLevel,
    unitKerjaId,
    tahun,
  })
  return fromApi
}

function raIndikatorIdForLevel(row: VerifikatorPreviewUnitRow, level: RaPlanningLevel): number {
  const base = Number(row.recordId ?? 0)
  if (level === 'kegiatan') {
    const iku = Number(row.indikatorKinerjaId ?? 0)
    return iku > 0 ? iku : base
  }
  return base
}

/** Muat aktivitas satu indikator dari API (scoped) — dipakai panel verifikator. */
export async function fetchRaActivityLinesForPreviewRow(
  row: VerifikatorPreviewUnitRow,
  tahun: string,
): Promise<LevelRencanaAksiLine[]> {
  const lv = resolveRaPlanningLevelFromPreviewRow(row)
  const y = Number(tahun)
  const ind = raIndikatorIdForLevel(row, lv)
  if (!Number.isFinite(y) || !(ind > 0)) return []

  const q = scopedRencanaAksiQuery({
    planningLevel: lv,
    tahun: y,
    unitKerjaId: row.unitKerjaId,
    indikatorStrategisId: lv === 'strategis' ? ind : null,
    indikatorProgramId: lv === 'program' ? ind : null,
    indikatorKinerjaId: lv === 'kegiatan' ? ind : null,
  })
  const raw = await $fetch<unknown>(rencanaAksiApiUrl(q))
  return rencanaAksiLinesForIndikator(raw, ind, {
    planningLevel: lv,
    unitKerjaId: row.unitKerjaId,
    tahun: y,
  })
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
  level: RaPlanningLevel,
  unitKerjaId?: number | null,
): { text: string; approved: boolean } {
  const pk = level !== 'strategis' && unitKerjaId != null && unitKerjaId > 0
    ? getLevelPkUsulan(level, pkUsulanStoreRecordId(level, indikatorRecordId, unitKerjaId), tahun)
    : resolveApprovedPkForRaPaket(indikatorRecordId, tahun, level, unitKerjaId)
  if (pk?.status === 'approved') {
    const t = pk.targetDisetujui ?? pk.targetUsulan
    return { text: t != null ? String(t) : '—', approved: true }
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
  planningLevel?: RaPlanningLevel
  unitKerjaId?: number | null
  /** Jika false (kunci verifikator), unit tidak bisa edit aktivitas / ajukan paket. */
  inputOpen?: boolean
}): RaPaketStatusUi {
  const pkApproved = options.pkApproved !== false
  const count = options.activityCount
  const inputOpen = options.inputOpen !== false
  const level = options.planningLevel ?? 'kegiatan'
  const pkg = getRaPaketUsulanFromStore(
    level,
    options.indikatorKinerjaId,
    options.tahun,
    options.unitKerjaId,
  )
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
      canSubmitPaket: count > 0,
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
  return gate({
    pkgStatus: s,
    label: raPaketStatusLabel(true, count, s),
    tone: 'neutral',
    catatanVerifikator: catatan,
    canEditActivities: true,
    canSubmitPaket: count > 0,
  })
}

export function raPaketApiMatchesPreviewRow(
  row: VerifikatorPreviewUnitRow,
  api: RaPaketUsulanApiRow,
  tahun: string,
): boolean {
  const y = Number(tahun)
  if (Number(api.tahun) !== y) return false
  const lv = resolveRaPlanningLevelFromPreviewRow(row)
  const apiLv = api.planningLevel ?? 'kegiatan'
  if (apiLv !== lv) return false
  if (raPaketAnchorIndikatorId(api) !== Number(row.recordId)) return false
  const uk = Number(row.unitKerjaId ?? 0)
  const apiUk = Number(api.unitKerjaId ?? 0)
  if (uk > 0 && apiUk > 0) return uk === apiUk
  return uk <= 0 && apiUk <= 0
}

/** Status paket RA untuk verifikator — API dulu, lalu store (tanpa mengangkat approved usang saat aktivitas 0). */
export function resolveRaPaketStatusForPreviewRow(
  row: VerifikatorPreviewUnitRow,
  tahun: number,
  paketApiRows?: RaPaketUsulanApiRow[],
): PkUsulanStatus | undefined {
  const lv = resolveRaPlanningLevelFromPreviewRow(row)
  const liveCount = Math.max(0, Number(row.raCount ?? 0))
  const hit = paketApiRows?.find((api) => raPaketApiMatchesPreviewRow(row, api, String(tahun)))
  const apiStatus = hit?.status
  const fromStore = getRaPaketUsulanFromStore(lv, row.recordId, tahun, row.unitKerjaId)?.status

  const stripStaleApproval = (st?: PkUsulanStatus): PkUsulanStatus | undefined => {
    if (!st || st === 'empty') return undefined
    if (liveCount === 0 && (st === 'approved' || st === 'proposed')) {
      if (hit && Number(hit.aktivitasCount ?? 0) === 0) return 'draft'
      if (!hit) return 'draft'
    }
    return st
  }

  if (apiStatus && apiStatus !== 'empty') {
    return apiStatus
  }
  const fromRow = stripStaleApproval(row.pkStatus as PkUsulanStatus | undefined)
  if (fromRow) return fromRow
  if (fromStore && fromStore !== 'empty') {
    return stripStaleApproval(fromStore) ?? fromStore
  }
  return undefined
}

export function resolveRaPaketUnitKerjaIdForPreviewRow(
  row: VerifikatorPreviewUnitRow,
  tahun: number,
  paketApiRows?: RaPaketUsulanApiRow[],
): number | null {
  const uk = Number(row.unitKerjaId ?? 0)
  if (uk > 0) return uk
  const hit = paketApiRows?.find((api) => raPaketApiMatchesPreviewRow(row, api, String(tahun)))
  const fromApi = Number(hit?.unitKerjaId ?? 0)
  return fromApi > 0 ? fromApi : null
}

/** Status & hitungan dari API paket — sumber tetap walau cache localStorage belum sinkron. */
export function overlayRaPaketApiOnPreviewRow(
  row: VerifikatorPreviewUnitRow,
  paketRows: RaPaketUsulanApiRow[] | undefined,
  tahun: string,
): VerifikatorPreviewUnitRow {
  if (!paketRows?.length) return row
  const hit = paketRows.find((api) => raPaketApiMatchesPreviewRow(row, api, tahun))
  if (!hit) return row
  const st = hit.status
  const apiCount = hit.aktivitasCount == null ? NaN : Number(hit.aktivitasCount)
  const liveCount = Number(row.raCount ?? 0)
  const raCount = Number.isFinite(apiCount) ? Math.max(0, apiCount) : Math.max(0, liveCount)
  const pkStatus = st ?? row.pkStatus
  const ikKode = String(hit.indikatorKode ?? '').trim()
  return {
    ...row,
    unitKerjaId:
      row.unitKerjaId ??
      (hit.unitKerjaId != null && Number(hit.unitKerjaId) > 0 ? Number(hit.unitKerjaId) : null),
    unitLabel: String(row.unitLabel || hit.unitKerja || '').trim() || row.unitLabel,
    indikatorKode: ikKode || row.indikatorKode,
    indikatorLabel: String(hit.indikatorNama ?? row.indikatorLabel),
    pkStatus,
    raCount,
    pkApproved:
      row.pkApproved === true ||
      pkStatus === 'proposed' ||
      pkStatus === 'approved' ||
      pkStatus === 'rejected' ||
      (pkStatus === 'draft' && raCount > 0),
  }
}

/** Sinkronkan semua paket API — tambah yang hilang & perbaiki status yang tertimpa cache draft. */
export function upsertRaPaketApiIntoPreviewRows(
  rows: VerifikatorPreviewUnitRow[],
  paketRows: RaPaketUsulanApiRow[] | undefined,
  tahun: string,
): VerifikatorPreviewUnitRow[] {
  const y = Number(tahun)
  if (!Number.isFinite(y) || !paketRows?.length) return rows

  const out = [...rows]
  for (const api of paketRows) {
    if (Number(api.tahun) !== y) continue
    const status = api.status
    if (!status || status === 'empty') continue
    const level: RaPlanningLevel = api.planningLevel ?? 'kegiatan'
    const indId = raPaketAnchorIndikatorId(api)
    if (indId <= 0) continue
    const uk = Number(api.unitKerjaId ?? 0)

    const idx = out.findIndex((r) => {
      const lv = resolveRaPlanningLevelFromPreviewRow(r)
      if (lv !== level) return false
      if (Number(r.recordId) !== indId) return false
      const rowUk = Number(r.unitKerjaId ?? 0)
      if (uk > 0 && rowUk > 0) return rowUk === uk
      return uk === rowUk
    })

    if (idx >= 0) {
      const current = out[idx]
      if (current) out[idx] = overlayRaPaketApiOnPreviewRow(current, [api], tahun)
      continue
    }

    const unit = String(api.unitKerja ?? '—').trim() || '—'
    const ikKode = String(api.indikatorKode ?? '').trim()
    const sasaranKode =
      ikKode.includes('.') ? ikKode.split('.').slice(0, 2).join('.') : ikKode || '—'
    out.push({
      rowKey: `ra-paket-${level}-${indId}-${uk || 'lan'}`,
      recordId: indId,
      planningLevel: level,
      unitKerjaId: uk > 0 ? uk : null,
      unitLabel: unit,
      sasaranKode,
      sasaranTitle: '—',
      indikatorKode: ikKode || '—',
      indikatorLabel: String(api.indikatorNama ?? '').trim() || `Indikator #${indId}`,
      baselineDisplay: '0',
      targetDisplay: '—',
      usulanDisplay: '—',
      pkApproved: true,
      statusLabel: levelPkStatusLabel(status),
      pkStatus: status,
      raCount: Number(api.aktivitasCount ?? 0),
    })
  }
  return out
}

/** Paket RA di API yang belum punya baris master (mis. cache PK kosong). */
export function injectRaPaketOrphanPreviewRows(
  rows: VerifikatorPreviewUnitRow[],
  paketRows: RaPaketUsulanApiRow[] | undefined,
  tahun: string,
): VerifikatorPreviewUnitRow[] {
  const y = Number(tahun)
  if (!Number.isFinite(y) || !paketRows?.length) return rows

  const known = new Set<string>()
  for (const r of rows) {
    const lv = resolveRaPlanningLevelFromPreviewRow(r)
    const uk = Number(r.unitKerjaId ?? 0)
    known.add(`${lv}:${uk}:${r.recordId}`)
  }

  const out = [...rows]
  for (const api of paketRows) {
    if (Number(api.tahun) !== y) continue
    const status = api.status
    if (!status || status === 'empty') continue
    const level: RaPlanningLevel = api.planningLevel ?? 'kegiatan'
    const indId = raPaketAnchorIndikatorId(api)
    if (indId <= 0) continue
    const uk = Number(api.unitKerjaId ?? 0)
    const key = `${level}:${uk}:${indId}`
    if (known.has(key)) continue
    known.add(key)
    const unit = String(api.unitKerja ?? '—').trim() || '—'
    const ikKode = String(api.indikatorKode ?? '').trim()
    const sasaranKode =
      ikKode.includes('.') ? ikKode.split('.').slice(0, 2).join('.') : ikKode || '—'
    out.push({
      rowKey: `ra-paket-${level}-${indId}-${uk || 'lan'}`,
      recordId: indId,
      planningLevel: level,
      unitKerjaId: uk > 0 ? uk : null,
      unitLabel: unit,
      sasaranKode,
      sasaranTitle: '—',
      indikatorKode: ikKode || '—',
      indikatorLabel: String(api.indikatorNama ?? '').trim() || `Indikator #${indId}`,
      baselineDisplay: '0',
      targetDisplay: '—',
      usulanDisplay: '—',
      pkApproved: true,
      statusLabel: levelPkStatusLabel(status),
      pkStatus: status,
      raCount: Number(api.aktivitasCount ?? 0),
    })
  }
  return out
}

/** Satu baris = satu indikator (SS / SP / SK) + status paket RA. */
export function buildRencanaAksiIndikatorPreviewByUnit(
  skRaw: unknown,
  raRaw: unknown,
  tahun: string,
  extra?: {
    ssRaw?: unknown
    spRaw?: unknown
    kegiatanPkApiRows?: KegiatanPkUsulanApiRow[]
    programPkApiRows?: ProgramPkUsulanApiRow[]
    raPaketApiRows?: RaPaketUsulanApiRow[]
  },
): VerifikatorPreviewUnitGroup[] {
  const y = Number(tahun)
  const activities = indexRaActivities(raRaw)
  let merged: VerifikatorPreviewUnitRow[] = []
  const seen = new Set<string>()
  for (const row of [
    ...flatFromStrategisForRa(extra?.ssRaw, tahun),
    ...flatFromProgramForRa(extra?.spRaw, tahun, extra?.programPkApiRows),
    ...flatFromKegiatanForRa(skRaw, tahun, extra?.kegiatanPkApiRows),
  ]) {
    const lv = row.planningLevel ?? 'kegiatan'
    const key = `${lv}:${row.unitKerjaId ?? row.unitLabel}:${row.recordId}`
    if (seen.has(key)) continue
    seen.add(key)
    merged.push(row)
  }
  merged = upsertRaPaketApiIntoPreviewRows(merged, extra?.raPaketApiRows, tahun)
  return groupRowsByUnit(merged).map((g) => ({
    ...g,
    rows: g.rows.map((row) => {
      const merged = mergeRaPaketIntoRow(row, y, activities)
      const withStatus = overlayRaPaketApiOnPreviewRow(merged, extra?.raPaketApiRows, tahun)
      return { ...withStatus, raCount: merged.raCount }
    }),
  }))
}

export function mergeRaPaketIntoRow(
  row: VerifikatorPreviewUnitRow,
  tahun: number,
  activities: Map<string, LevelRencanaAksiLine[]>,
): VerifikatorPreviewUnitRow {
  const ikuId = Number(row.recordId ?? 0)
  const level = resolveRaPlanningLevelFromPreviewRow(row)
  const unitId = Number(row.unitKerjaId ?? 0)
  const activityLines = activities.get(raScopeKey(level, ikuId, unitId, tahun)) ?? []
  const raCount = activityLines.length
  const pk = targetPkDisplayForIndikator(row.recordId, tahun, level, row.unitKerjaId)
  const pkg = getRaPaketUsulanFromStore(level, row.recordId, tahun, row.unitKerjaId)
  const pkgStatus = pkg?.status
  const pkgLocksPk =
    pkgStatus === 'proposed' ||
    pkgStatus === 'approved' ||
    pkgStatus === 'rejected' ||
    (pkgStatus === 'draft' && raCount > 0)
  const pkApproved = row.pkApproved === true || pk.approved || pkgLocksPk
  const rowPkDisplay = String(row.usulanDisplay ?? '').trim()
  const targetPkDisplay = rowPkDisplay && rowPkDisplay !== '—'
    ? rowPkDisplay
    : '—'
  return {
    ...row,
    planningLevel: level,
    raCount,
    pkApproved,
    usulanDisplay: targetPkDisplay,
    pkStatus: pkgStatus,
    statusLabel: raPaketStatusLabel(pkApproved, raCount, pkgStatus),
    raActivityLabels: activityLines.map((l) => l.uraian),
  }
}

export function mergeRaPaketIntoRows(
  rows: VerifikatorPreviewUnitRow[],
  raRaw: unknown,
  tahun: string,
): VerifikatorPreviewUnitRow[] {
  const activities = indexRaActivities(raRaw)
  const y = Number(tahun)
  if (!Number.isFinite(y)) return rows
  return rows.map((row) =>
    mergeRaPaketIntoRow(row, y, activities),
  )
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
    if (!row.pkApproved) continue
    if (row.pkStatus === 'proposed') out.menunggu++
    else if (row.pkStatus === 'approved') out.disetujui++
    else if (row.pkStatus === 'rejected') out.ditolak++
    else if (row.pkStatus === 'draft') out.draft++
  }
  return out
}

export function raPreviewStatusLabel(row: VerifikatorPreviewUnitRow): string {
  if (!row.pkApproved) return 'Menunggu target PK'
  const count = Math.max(0, row.raCount ?? row.raActivityLabels?.length ?? 0)
  switch (row.pkStatus) {
    case 'approved': return 'Disetujui'
    case 'proposed': return 'Menunggu verifikasi'
    case 'rejected': return 'Ditolak'
    case 'draft': return count > 0 ? 'Draft' : 'Belum diusulkan'
    default:
      if (count === 0) return 'Belum ada aktivitas'
      return row.statusLabel === 'Belum ada rencana aksi' ? 'Belum diusulkan' : row.statusLabel
  }
}

/** Indikator relevan untuk verifikator: ada aktivitas atau paket pernah/sedang dalam alur verifikasi. */
export function verifikatorRaRowHasSubstance(row: VerifikatorPreviewUnitRow): boolean {
  if (!row.pkApproved) return false
  const ra = row.raCount ?? 0
  if (ra > 0) return true
  const s = row.pkStatus
  return s === 'proposed' || s === 'approved' || s === 'rejected'
}

/**
 * Filter baris di layar verifikator RA.
 * `all` = PK disetujui + aktivitas atau paket proposed/approved/rejected (bukan kosong total).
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
    return verifikatorRaRowHasSubstance(row)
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

function resolveApprovedPkForRaPaket(
  recordId: number | string,
  tahun: number,
  level: RaPlanningLevel,
  unitKerjaId?: number | null,
) {
  if (level === 'strategis') {
    const strat = resolveStrategisPkUsulanFromStore(recordId, tahun)
    return strat?.status === 'approved' ? strat : null
  }
  if (level === 'program') {
    const prog = resolveProgramPkUsulanFromStore(recordId, unitKerjaId ?? null, tahun)
    return prog?.status === 'approved' ? prog : null
  }
  const scoped = pkUsulanStoreRecordId('kegiatan', recordId, unitKerjaId)
  const keg =
    getLevelPkUsulan('kegiatan', scoped, tahun) ??
    getLevelPkUsulan('kegiatan', recordId, tahun)
  if (keg?.status === 'approved') return keg
  return null
}

export async function submitRaPaketForIndikator(options: {
  recordId: number | string
  tahun: number
  unitKerja: string
  skId: number
  raRaw: unknown
  unitKerjaId?: number | null
  planningLevel: RaPlanningLevel
  ssId?: number
  spId?: number
}): Promise<{ ok: true } | { ok: false; message: string }> {
  const pk = resolveApprovedPkForRaPaket(options.recordId, options.tahun, options.planningLevel, options.unitKerjaId)
  if (!pk) {
    return { ok: false, message: 'Target PK indikator ini belum disetujui verifikator.' }
  }
  const uk = options.unitKerjaId
  if (uk == null || !Number.isFinite(Number(uk)) || Number(uk) <= 0) {
    return { ok: false, message: 'Unit kerja tidak dikenali — muat ulang halaman atau hubungi admin.' }
  }
  const ikuId = Number(options.recordId)
  const lines = rencanaAksiLinesForIndikator(options.raRaw, ikuId, {
    planningLevel: options.planningLevel,
    unitKerjaId: options.unitKerjaId,
    tahun: options.tahun,
  })
  if (!lines.length) {
    const legacyHint =
      ' Aktivitas lama tanpa unit atau tahun perlu ditinjau sebelum dapat diajukan pada tahun ini.'
    return {
      ok: false,
      message: `Isi minimal satu aktivitas rencana aksi untuk indikator ini.${legacyHint}`,
    }
  }
  const storeId = raPaketStoreRecordId(
    options.planningLevel,
    options.recordId,
    options.unitKerjaId,
  )
  const existing = getRaPaketUsulanFromStore(
    options.planningLevel,
    options.recordId,
    options.tahun,
    options.unitKerjaId,
  )
  const wasRejected = existing?.status === 'rejected'
  try {
    await apiSubmitRaPaket({
      planningLevel: options.planningLevel,
      recordId: options.recordId,
      unitKerjaId: Number(uk),
      tahun: options.tahun,
      ssId: options.ssId,
      spId: options.spId,
      skId: options.skId,
      ...(options.planningLevel === 'strategis'
        ? { indikatorStrategisId: ikuId }
        : options.planningLevel === 'program'
          ? { indikatorProgramId: ikuId }
          : { indikatorKinerjaId: ikuId }),
    })
  } catch (err) {
    return { ok: false, message: raPaketApiMessage(err) }
  }
  const record: LevelPkUsulanRecord = {
    level: 'rencana-aksi',
    recordId: storeId,
    rowKey: `ra-paket:${storeId}`,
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
  saveLevelPkUsulan(record)
  appendRaPaketHistory(ikuId, options.tahun, {
    eventType: wasRejected ? 'resubmitted' : 'submitted',
    actorRole: 'unit',
    detail: `${lines.length} aktivitas`,
  }, { planningLevel: options.planningLevel, unitKerjaId: Number(uk) })
  return { ok: true }
}

export function recordRaPaketVerifierDecision(options: {
  indikatorKinerjaId: number | string
  tahun: number
  decision: 'approved' | 'rejected'
  catatan?: string | null
  planningLevel: RaPlanningLevel
  unitKerjaId: number
}) {
  const ikuId = Number(options.indikatorKinerjaId)
  if (!ikuId || !Number.isFinite(options.tahun)) return
  appendRaPaketHistory(ikuId, options.tahun, {
    eventType: options.decision,
    actorRole: 'verifikator',
    catatan: options.decision === 'rejected' ? options.catatan ?? null : null,
  }, { planningLevel: options.planningLevel, unitKerjaId: options.unitKerjaId })
}

export function recordRaPaketActivityRevision(options: {
  indikatorKinerjaId: number
  tahun: number
  activityId: number
  preview?: string
  planningLevel: RaPlanningLevel
  unitKerjaId: number | null
}) {
  if (!options.indikatorKinerjaId) return
  appendRaPaketHistory(options.indikatorKinerjaId, options.tahun, {
    eventType: 'activity_saved',
    actorRole: 'unit',
    detail: options.preview
      ? `Aktivitas ID ${options.activityId}: ${options.preview}`
      : `Aktivitas ID ${options.activityId}`,
  }, { planningLevel: options.planningLevel, unitKerjaId: options.unitKerjaId })
}

/** Ajukan paket RA untuk semua indikator pada SK yang PK-nya sudah disetujui. */
export async function submitRaPaketForSkIndikators(options: {
  skId: number
  tahun: number
  unitKerja: string
  unitKerjaId?: number | null
  planningLevel?: RaPlanningLevel
  indicatorRows: { recordId: number | string; sasaranRecordId?: number | string }[]
  raRaw: unknown
}): Promise<{ submitted: number; skipped: number; errors: string[] }> {
  let submitted = 0
  let skipped = 0
  const errors: string[] = []
  const level = options.planningLevel ?? 'kegiatan'
  for (const row of options.indicatorRows) {
    const sk = Number(row.sasaranRecordId ?? 0)
    if (sk !== options.skId) continue
    const res = await submitRaPaketForIndikator({
      recordId: row.recordId,
      tahun: options.tahun,
      unitKerja: options.unitKerja,
      skId: options.skId,
      unitKerjaId: options.unitKerjaId,
      planningLevel: level,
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
