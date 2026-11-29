import type {
  KinerjaIntegrationLevel,
  LaporanTriwulan,
  LevelLaporanRecord,
  PkUsulanStatus,
} from '@/utils/kinerjaIntegrationStore'
import {
  filterRencanaAksiRowsForPlanningLevel,
  parseRencanaAksiApiList,
  rencanaAksiAnchorKind,
  rencanaAksiIndikatorKinerjaIdKegiatan,
  rencanaAksiIndikatorProgramId,
  rencanaAksiIndikatorStrategisId,
  rencanaAksiTitle,
  type RawRencanaAksiRow,
} from '@/utils/masterRencanaAksiRows'
import { formatPemantauanNum, parsePemantauanOptionalInput } from '@/utils/pemantauanDisplay'
import { listLevelLaporan } from '@/utils/kinerjaIntegrationStore'
import { mapApiRowToLevelLaporanRecord, recordIdMatches } from '@/utils/levelLaporanApi'

const TW_ORDER: LaporanTriwulan[] = ['I', 'II', 'III', 'IV']

export type CascadingPlanLevel = 'strategis' | 'program' | 'kegiatan'

export type CascadingDetailKind = 'indikator' | 'ra' | 'capaian'

export type CascadingDetailContext = {
  kind: CascadingDetailKind
  level: CascadingPlanLevel
  title: string
  sasaranLabel: string
  ssId?: number
  spId?: number
  skId?: number
  indikatorIds?: number[]
  unitHint?: string
}

export type CascadingIndikatorLine = {
  id: number
  kode?: string
  nama: string
  satuan?: string
}

export type CascadingRaTableRow = {
  id: number
  sasaran: string
  aktivitas: string
  indikator: string
  indikatorKey: string
  /** Baris pertama dalam blok indikator (garis pemisah di tabel). */
  indGroupStart: boolean
  pengampu: string
  satuan: string
  targetTw1: string
  targetTw2: string
  targetTw3: string
  targetTw4: string
  realisasiTw1: string
  realisasiTw2: string
  realisasiTw3: string
  realisasiTw4: string
}

export type CascadingCapaianTableRow = {
  indikatorId: number
  indikator: string
  satuan: string
  target: string
  realisasi: string
  capaianPct: string
  unit: string
}

function displayNumOrDash(v: unknown): string {
  const s = formatPemantauanNum(v)
  if (s === '0' || s === '—') return '—'
  return s
}

function readRaTwField(row: RawRencanaAksiRow, n: 1 | 2 | 3 | 4): unknown {
  const o = row as Record<string, unknown>
  for (const k of [`tw${n}`, `tw_${n}`, `TW${n}`]) {
    const v = o[k]
    if (v != null && v !== '') return v
  }
  return undefined
}

/** Target perencanaan RA (Japati): tampilkan 0 bila memang 0, bukan disembunyikan. */
function twTargetValue(row: RawRencanaAksiRow, n: 1 | 2 | 3 | 4): string {
  const raw = readRaTwField(row, n)
  if (raw != null) return formatPemantauanNum(raw)
  if (n === 4) {
    const annual = row.target ?? (row as Record<string, unknown>).target_nilai
    if (annual != null && annual !== '') return formatPemantauanNum(annual)
  }
  return '0'
}

export function coerceCascadingLevelLaporanPool(raw: unknown, year: string): LevelLaporanRecord[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return listLevelLaporan().filter((l) => String(l.tahun) === String(year))
  }
  const first = raw[0] as Record<string, unknown> | undefined
  if (first && typeof first === 'object' && 'rowKey' in first && 'level' in first) {
    return raw as LevelLaporanRecord[]
  }
  return raw.map((row) => mapApiRowToLevelLaporanRecord(row as Record<string, unknown>))
}

function indikatorIdFromRecordId(recordId: number | string): number {
  const s = String(recordId ?? '').trim()
  const m = s.match(/^(\d+)/)
  return m ? Number(m[1]) : Number(s) || 0
}

function indikatorMatchesLaporan(lap: LevelLaporanRecord, indIds: Set<number>): boolean {
  if (!indIds.size) return true
  for (const want of indIds) {
    if (recordIdMatches(lap.recordId, want)) return true
    if (indikatorIdFromRecordId(lap.recordId) === want) return true
  }
  return false
}

function levelLaporanForContext(
  pool: LevelLaporanRecord[],
  ctx: CascadingDetailContext,
  year: string,
  extraIndikatorIds: number[] = [],
  allowedStatus: Set<PkUsulanStatus> = new Set(['approved']),
): LevelLaporanRecord[] {
  const indSet = new Set([
    ...(ctx.indikatorIds ?? []).map(Number).filter((id) => id > 0),
    ...extraIndikatorIds.filter((id) => id > 0),
  ])
  return pool.filter((lap) => {
    if (String(lap.tahun) !== String(year)) return false
    if (lap.level !== (ctx.level as KinerjaIntegrationLevel)) return false
    if (!allowedStatus.has(lap.status)) return false
    return indikatorMatchesLaporan(lap, indSet)
  })
}

function findRaCapaianLine(lap: LevelLaporanRecord, raId: number) {
  return lap.capaianAksi.find((l) => {
    const id = String(l.id ?? '').trim()
    return id === `ra-${raId}` || id === String(raId)
  })
}

/** Angka capaian atau ringkasan uraian (banyak unit mengisi teks, bukan angka). */
function formatRaRealisasiCapaian(raw: string | null | undefined): string {
  const cap = String(raw ?? '').trim()
  if (!cap) return '—'
  const num = parsePemantauanOptionalInput(cap)
  if (num != null) return formatPemantauanNum(num)
  if (cap.length <= 48) return cap
  return `${cap.slice(0, 45)}…`
}

function lapMatchesRaIndikatorUnit(
  lap: LevelLaporanRecord,
  indikatorId: number,
  unitKerjaId: number,
): boolean {
  if (!indikatorMatchesLaporan(lap, new Set([indikatorId]))) return false
  if (!(unitKerjaId > 0)) return true
  const rid = String(lap.recordId)
  const m = rid.match(/^(\d+)@(\d+)$/)
  if (!m) return true
  return Number(m[1]) === indikatorId && Number(m[2]) === unitKerjaId
}

/** Realisasi capaian per aktivitas RA dari laporan disetujui (capaianAksi). */
function raRealisasiTw(
  laps: LevelLaporanRecord[],
  raId: number,
  tw: LaporanTriwulan,
  indikatorId: number,
  unitKerjaId: number,
): string {
  for (const lap of laps) {
    if (lap.triwulan !== tw) continue
    if (!lapMatchesRaIndikatorUnit(lap, indikatorId, unitKerjaId)) continue
    const line = findRaCapaianLine(lap, raId)
    if (!line) continue
    return formatRaRealisasiCapaian(line.capaian)
  }
  return '—'
}

function raIndikatorId(row: RawRencanaAksiRow): number {
  const anchor = rencanaAksiAnchorKind(row)
  if (anchor === 'strategis') return rencanaAksiIndikatorStrategisId(row)
  if (anchor === 'program') return rencanaAksiIndikatorProgramId(row)
  return rencanaAksiIndikatorKinerjaIdKegiatan(row)
}

function scopeRencanaAksiForContext(
  all: RawRencanaAksiRow[],
  ctx: CascadingDetailContext,
): RawRencanaAksiRow[] {
  const indSet = new Set((ctx.indikatorIds ?? []).map(Number).filter((id) => id > 0))

  if (ctx.level === 'program' && ctx.spId != null) {
    return all.filter((row) => {
      const anchor = rencanaAksiAnchorKind(row)
      const spId = Number(row.sasaranProgramId ?? row.sasaran_program_id ?? 0)
      if (anchor === 'program') {
        if (spId > 0 && spId !== ctx.spId) return false
        const ip = rencanaAksiIndikatorProgramId(row)
        return indSet.size ? indSet.has(ip) : true
      }
      if (anchor === 'kegiatan') {
        if (spId !== ctx.spId) return false
        const iku = rencanaAksiIndikatorKinerjaIdKegiatan(row)
        return indSet.size ? indSet.has(iku) : true
      }
      return false
    })
  }

  if (ctx.level === 'strategis') {
    return all.filter((row) => {
      const anchor = rencanaAksiAnchorKind(row)
      if (anchor === 'strategis') {
        const is = rencanaAksiIndikatorStrategisId(row)
        return indSet.size ? indSet.has(is) : true
      }
      if (!indSet.size) return false
      if (anchor === 'program') return indSet.has(rencanaAksiIndikatorProgramId(row))
      return indSet.has(rencanaAksiIndikatorKinerjaIdKegiatan(row))
    })
  }

  const filtered = filterRencanaAksiRowsForPlanningLevel(all, ctx.level)
  return filtered.filter((row) => {
    const iku = rencanaAksiIndikatorKinerjaIdKegiatan(row)
    if (indSet.size) return indSet.has(iku)
    return true
  })
}

function levelLaporanPoolForRaRows(
  pool: LevelLaporanRecord[],
  ctx: CascadingDetailContext,
  year: string,
  raIndIds: number[],
  scoped: RawRencanaAksiRow[],
  allowedStatus: Set<PkUsulanStatus>,
): LevelLaporanRecord[] {
  const levels = new Set<KinerjaIntegrationLevel>([ctx.level as KinerjaIntegrationLevel])
  for (const row of scoped) {
    levels.add(rencanaAksiAnchorKind(row) as KinerjaIntegrationLevel)
  }
  const indSet = new Set([
    ...(ctx.indikatorIds ?? []).map(Number).filter((id) => id > 0),
    ...raIndIds.filter((id) => id > 0),
  ])
  return pool.filter((lap) => {
    if (String(lap.tahun) !== String(year)) return false
    if (!levels.has(lap.level)) return false
    if (!allowedStatus.has(lap.status)) return false
    return indikatorMatchesLaporan(lap, indSet)
  })
}

function rowYear(row: RawRencanaAksiRow, year: string): boolean {
  const y = row.tahun ?? row.year
  if (y == null || y === '') return true
  return String(y) === String(year)
}

export function raRowsForContext(
  raw: unknown,
  ctx: CascadingDetailContext,
  year: string,
  levelLaporanRaw: unknown,
  _pemantauanRaRaw: unknown,
  sasaranFallback: string,
  indikatorLabels?: Map<number, { nama: string; satuan?: string }>,
): CascadingRaTableRow[] {
  const all = parseRencanaAksiApiList(raw).filter((r) => rowYear(r, year))
  const scoped = scopeRencanaAksiForContext(all, ctx)

  const raIndIds = scoped.map((row) => raIndikatorId(row)).filter((id) => id > 0)

  const pool = coerceCascadingLevelLaporanPool(levelLaporanRaw, year)
  const statusApproved = new Set<PkUsulanStatus>(['approved'])
  const statusRa = new Set<PkUsulanStatus>(['approved', 'proposed'])
  let laps = levelLaporanPoolForRaRows(pool, ctx, year, raIndIds, scoped, statusApproved)
  if (!laps.length) {
    laps = levelLaporanPoolForRaRows(pool, ctx, year, raIndIds, scoped, statusRa)
  }

  const mapped = scoped.map((row) => {
    const id = Number(row.id ?? 0)
    const indId = raIndikatorId(row)
    const unitKerjaId = Number(row.unitKerjaId ?? row.unit_kerja_id ?? 0)
    const satuan =
      String(
        (row as Record<string, unknown>).satuan ??
          indikatorLabels?.get(indId)?.satuan ??
          '',
      ).trim() || '—'

    const indikator = String(row.indikatorNama ?? row.indikatorRingkasan ?? '—')
    return {
      id,
      sasaran: String(row.sasaranNama ?? row.sasaranKegiatanText ?? sasaranFallback).trim() || sasaranFallback,
      aktivitas: rencanaAksiTitle(row) || '—',
      indikator,
      indikatorKey: `${indId}::${indikator}`,
      indGroupStart: false,
      pengampu: String(row.unitKerjaNama ?? row.unit_kerja ?? ctx.unitHint ?? '—'),
      satuan,
      targetTw1: twTargetValue(row, 1),
      targetTw2: twTargetValue(row, 2),
      targetTw3: twTargetValue(row, 3),
      targetTw4: twTargetValue(row, 4),
      realisasiTw1: raRealisasiTw(laps, id, 'I', indId, unitKerjaId),
      realisasiTw2: raRealisasiTw(laps, id, 'II', indId, unitKerjaId),
      realisasiTw3: raRealisasiTw(laps, id, 'III', indId, unitKerjaId),
      realisasiTw4: raRealisasiTw(laps, id, 'IV', indId, unitKerjaId),
    }
  })

  mapped.sort((a, b) => {
    const c = a.indikatorKey.localeCompare(b.indikatorKey, 'id')
    if (c !== 0) return c
    return a.aktivitas.localeCompare(b.aktivitas, 'id')
  })
  for (let i = 0; i < mapped.length; i++) {
    mapped[i].indGroupStart = i === 0 || mapped[i].indikatorKey !== mapped[i - 1].indikatorKey
  }
  return mapped
}

function parsePemantauanRaList(raw: unknown): Record<string, unknown>[] {
  if (Array.isArray(raw)) return raw as Record<string, unknown>[]
  if (raw && typeof raw === 'object' && Array.isArray((raw as { data?: unknown }).data)) {
    return (raw as { data: Record<string, unknown>[] }).data
  }
  return []
}

export function capaianRowsForContext(
  levelLaporanRaw: unknown,
  pemantauanLegacyRaw: unknown,
  ctx: CascadingDetailContext,
  year: string,
  indikatorLabels?: Map<number, { nama: string; satuan?: string }>,
): CascadingCapaianTableRow[] {
  const pool = coerceCascadingLevelLaporanPool(levelLaporanRaw, year)
  const laps = levelLaporanForContext(pool, ctx, year)
  const byInd = new Map<number, LevelLaporanRecord[]>()
  for (const lap of laps) {
    const indId = indikatorIdFromRecordId(lap.recordId)
    if (!indId) continue
    const bucket = byInd.get(indId) ?? []
    bucket.push(lap)
    byInd.set(indId, bucket)
  }

  const indSet = new Set((ctx.indikatorIds ?? []).map(Number).filter((id) => id > 0))
  const indIds =
    indSet.size > 0 ? [...indSet] : [...byInd.keys()]

  const fromLevel = indIds
    .map((indikatorId) => {
      const records = byInd.get(indikatorId) ?? []
      if (!records.length) return null
      let pick: LevelLaporanRecord | null = null
      for (const tw of [...TW_ORDER].reverse()) {
        const hit = records.find((r) => r.triwulan === tw)
        if (hit) {
          pick = hit
          break
        }
      }
      pick ??= records[records.length - 1]
      if (!pick) return null
      const target = pick.targetPkDisetujui
      const realisasi = pick.realisasi
      const t = Number(target)
      const r = Number(realisasi)
      let pct = '—'
      if (Number.isFinite(t) && t > 0 && Number.isFinite(r)) {
        pct = `${Math.min(999, Math.round((r / t) * 1000) / 10)}%`
      }
      const meta = indikatorLabels?.get(indikatorId)
      return {
        indikatorId,
        indikator: meta?.nama ?? `Indikator #${indikatorId}`,
        satuan: meta?.satuan ?? '—',
        target: formatPemantauanNum(target),
        realisasi: formatPemantauanNum(realisasi),
        capaianPct: pct,
        unit: pick.unitKerja || ctx.unitHint || '—',
      }
    })
    .filter((r): r is CascadingCapaianTableRow => r != null)

  if (fromLevel.length) return fromLevel

  const rows = parsePemantauanRaList(pemantauanLegacyRaw)
  return rows
    .filter((row) => {
      const indId = Number(row.indikatorId ?? row.indikator_id ?? 0)
      if (indSet.size && indId > 0) return indSet.has(indId)
      return true
    })
    .map((row) => {
      const target = row.targetValue ?? row.target_value ?? row.target
      const realisasi = row.realisasi ?? row.capaian
      const t = Number(target)
      const r = Number(realisasi)
      let pct = '—'
      if (Number.isFinite(t) && t > 0 && Number.isFinite(r)) {
        pct = `${Math.min(999, Math.round((r / t) * 100))}%`
      }
      return {
        indikatorId: Number(row.indikatorId ?? row.indikator_id ?? 0),
        indikator: String(row.indikatorNama ?? row.indikator_nama ?? '—'),
        satuan: String(row.satuan ?? '—'),
        target: formatPemantauanNum(target),
        realisasi: formatPemantauanNum(realisasi),
        capaianPct: pct,
        unit: String(row.unitKerjaNama ?? row.unit_kerja ?? row.unitKerja ?? '—'),
      }
    })
}

export function normalizeUnitKey(name: string): string {
  return String(name || '')
    .trim()
    .toLowerCase()
}

/** Filter pohon cascading menurut label unit kerja (kosong = tampilkan semua). */
export function filterTreeByUnit<T extends { unitKerja?: string }>(
  ssList: T[],
  spList: { ssId: number; id: number; unitKerja?: string }[],
  skList: { spId: number; id: number; unitKerja?: string; programUnitKerja?: string }[],
  unitFilter: string,
): { ss: T[]; sp: typeof spList; sk: typeof skList } {
  const key = normalizeUnitKey(unitFilter)
  if (!key) return { ss: ssList, sp: spList, sk: skList }

  const sk = skList.filter((k) => {
    const own = normalizeUnitKey(k.unitKerja ?? '')
    const prog = normalizeUnitKey(k.programUnitKerja ?? '')
    return own === key || own.includes(key) || key.includes(own) || prog === key
  })
  const spIds = new Set(sk.map((k) => k.spId))
  const sp = spList.filter((p) => {
    const own = normalizeUnitKey(p.unitKerja ?? '')
    if (own === key || own.includes(key) || key.includes(own)) return true
    return spIds.has(p.id)
  })
  const ssIds = new Set(sp.map((p) => p.ssId))
  const ss = ssList.filter((s) => {
    const own = normalizeUnitKey(s.unitKerja ?? '')
    if (own === key || own.includes(key) || key.includes(own)) return true
    return ssIds.has((s as { id: number }).id)
  })
  return { ss, sp, sk }
}