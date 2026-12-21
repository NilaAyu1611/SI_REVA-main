import type { KinerjaIntegrationLevel, LaporanTriwulan, LevelLaporanRecord } from '@/utils/kinerjaIntegrationStore'
import { computeCapaianPct, laporanRecordRichness, listLevelLaporan } from '@/utils/kinerjaIntegrationStore'
import {
  apiListLevelLaporan,
  hydrateLevelLaporanFromServer,
  PEMANTAUAN_SASARAN_LEVELS,
  pushLevelLaporanCacheToServer,
  recordIdMatches,
} from '@/utils/levelLaporanApi'
import { pkUsulanStoreRecordId } from '@/utils/kinerjaPkRecordId'
import { formatPemantauanNum } from '@/utils/pemantauanDisplay'
import {
  masterIndikatorIdFromRow,
  masterIndikatorKodeDisplay,
  masterRenstraTargetDisplay,
  planningLevelToSasaranLevel,
} from '@/utils/kinerjaMasterBridge'
import { parseRenstraTargetNumber } from '@/utils/buildUnitPemantauanIndicators'

const LEVEL_ORDER: KinerjaIntegrationLevel[] = ['strategis', 'program', 'kegiatan']

const LEVEL_TAG: Record<KinerjaIntegrationLevel, string> = {
  strategis: 'SS',
  program: 'SP',
  kegiatan: 'SK',
  'rencana-aksi': 'RA',
}

export type LaporanTriwulanPkRow = {
  id: string
  level: KinerjaIntegrationLevel
  sasaranKinerja: string
  indikatorName: string
  target: string
  kodeIk: string
  sasaranKode: string
  sasaranTitle: string
  layerTag: string
}

export type LaporanTriwulanCapaianRow = {
  id: string
  level: KinerjaIntegrationLevel
  sasaranKinerja: string
  /** Kode sasaran (mis. SK.01) untuk header grup — pola pemantauan. */
  sasaranKode: string
  /** Judul sasaran tanpa prefix [SK]. */
  sasaranTitle: string
  layerTag: string
  kodeIk: string
  indikatorName: string
  /** Target PK (tampilan). */
  target: string
  /** Target Renstra tahun berjalan (tampilan). */
  targetRenstra: string
  realisasi: string
  /** Capaian terhadap target PK. */
  capaianPct: string
  /** Capaian terhadap target Renstra. */
  capaianPctRenstra: string
  linkReferensi: string
  analisaPencapaian: string
  analisaPermasalahan: string
  rencanaTindakLanjut: string
  capaianAksi: { uraian: string; capaian: string }[]
  analisisCapaianKinerja: string[]
  usulanTargetTahunDepan: string
  usulanTargetAlasan: string
}

type LaporanMasters = {
  ss: Record<string, unknown>[]
  sp: Record<string, unknown>[]
  sk: Record<string, unknown>[]
}

export class LaporanTargetPkConflictError extends Error {}

export function triwulanLabelToRoman(raw: string): LaporanTriwulan {
  const s = String(raw ?? '')
    .replace(/triwulan/gi, '')
    .trim()
    .toUpperCase()
  if (s === 'I' || s === '1') return 'I'
  if (s === 'II' || s === '2') return 'II'
  if (s === 'III' || s === '3') return 'III'
  if (s === 'IV' || s === '4') return 'IV'
  return 'I'
}

export function triwulanRomanToFormLabel(tw: LaporanTriwulan): string {
  const map: Record<LaporanTriwulan, string> = {
    I: 'Triwulan I',
    II: 'Triwulan II',
    III: 'Triwulan III',
    IV: 'Triwulan IV',
  }
  return map[tw]
}

function normalizeUnitName(v: string): string {
  return String(v ?? '').trim().toLowerCase()
}

function unwrapList(raw: unknown): Record<string, unknown>[] {
  if (Array.isArray(raw)) return raw as Record<string, unknown>[]
  if (raw && typeof raw === 'object' && Array.isArray((raw as { data?: unknown }).data)) {
    return (raw as { data: Record<string, unknown>[] }).data
  }
  throw new Error('Respons data perencanaan tidak valid.')
}

function masterId(row: Record<string, unknown>): string {
  return String(row.indikatorId ?? row.indikator_id ?? row.indikatorKinerjaId ?? row.id ?? row.skId ?? row.spId ?? row.ssId ?? '').trim()
}

function rowMatchesUnit(row: Record<string, unknown>, unitKerja: string, unitKerjaId: number | null): boolean {
  const u = normalizeUnitName(unitKerja)
  const rowUnitId = Number(row.unitKerjaId ?? row.unit_kerja_id ?? 0)
  if (unitKerjaId != null && rowUnitId > 0 && rowUnitId !== unitKerjaId) return false
  if (!u) return unitKerjaId != null && rowUnitId === unitKerjaId
  const label = normalizeUnitName(
    String(row.unit_kerja ?? row.unitKerjaNama ?? row.pengampu ?? row.unitKerja ?? ''),
  )
  return label === u
}

function findMasterRow(
  level: KinerjaIntegrationLevel,
  recordId: number | string,
  unitKerjaId: number | null,
  masters: {
    ss: Record<string, unknown>[]
    sp: Record<string, unknown>[]
    sk: Record<string, unknown>[]
  },
): Record<string, unknown> | undefined {
  const idsToTry: (number | string)[] = [recordId]
  const base = String(recordId).match(/^(\d+)/)?.[1]
  if (base) {
    idsToTry.push(Number(base))
    if (unitKerjaId != null && (level === 'program' || level === 'kegiatan')) {
      idsToTry.push(pkUsulanStoreRecordId(level, Number(base), unitKerjaId))
    }
  }
  const list =
    level === 'strategis' ? masters.ss : level === 'program' ? masters.sp : masters.sk
  for (const tryId of idsToTry) {
    const hit = list.find((r) => recordIdMatches(masterId(r), tryId))
    if (hit) return hit
  }
  return undefined
}

const UNMAPPED_LABEL = '[Perlu verifikasi]'

function indikatorIdCandidates(row: Record<string, unknown>): string[] {
  return [
    row.id,
    row.indikatorId,
    row.indikator_kinerja_id,
    row.indikatorKinerjaId,
    row.skId,
    row.spId,
    row.ssId,
  ]
    .map((v) => String(v ?? '').trim())
    .filter(Boolean)
}

function findMasterByIndikatorId(
  level: KinerjaIntegrationLevel,
  recordId: number | string,
  masters: {
    ss: Record<string, unknown>[]
    sp: Record<string, unknown>[]
    sk: Record<string, unknown>[]
  },
): Record<string, unknown> | undefined {
  const base = String(recordId).replace(/@.*$/, '').trim()
  if (!base) return undefined
  const list =
    level === 'strategis' ? masters.ss : level === 'program' ? masters.sp : masters.sk
  return list.find((r) => indikatorIdCandidates(r).some((c) => c === base || c.split('@')[0] === base))
}

function resolveMasterLabels(
  level: KinerjaIntegrationLevel,
  recordId: number | string,
  unitKerjaId: number | null,
  masters: {
    ss: Record<string, unknown>[]
    sp: Record<string, unknown>[]
    sk: Record<string, unknown>[]
  },
): { sasaran: string; indikator: string } {
  let master = findMasterRow(level, recordId, unitKerjaId, masters)
  let labels = masterLabels(level, master)
  if (labels.sasaran === '—' || labels.indikator === '—') {
    master = findMasterByIndikatorId(level, recordId, masters) ?? master
    labels = masterLabels(level, master)
  }
  if (labels.sasaran === '—') labels.sasaran = UNMAPPED_LABEL
  if (labels.indikator === '—') labels.indikator = UNMAPPED_LABEL
  return labels
}

function splitSasaranLabel(sasaran: string): { layerTag: string; sasaranTitle: string } {
  const m = sasaran.match(/^\[([^\]]+)\]\s*([\s\S]*)$/)
  if (m) {
    return { layerTag: m[1]!.trim(), sasaranTitle: m[2]!.trim() || '—' }
  }
  return { layerTag: 'SK', sasaranTitle: sasaran.trim() || '—' }
}

function sasaranKodeFromMaster(
  level: KinerjaIntegrationLevel,
  master: Record<string, unknown>,
  kodeIk: string,
): string {
  const fromRow = String(master.kode ?? master.kode_sk ?? master.kode_sp ?? master.kode_ss ?? '').trim()
  if (fromRow && fromRow !== '—') return fromRow
  const m = kodeIk.match(/^([A-Z]{2}\.\d{2})/i)
  if (m) return m[1]!.toUpperCase()
  return LEVEL_TAG[level] ?? 'SK'
}

function masterLabels(
  level: KinerjaIntegrationLevel,
  row: Record<string, unknown> | undefined,
): { sasaran: string; indikator: string } {
  if (!row) {
    return { sasaran: '—', indikator: '—' }
  }
  const tag = LEVEL_TAG[level]
  if (level === 'strategis') {
    return {
      sasaran: `[${tag}] ${String(row.sasaranText ?? row.namaSs ?? row.sasaran_strategis_text ?? '—')}`,
      indikator: String(row.indikatorNama ?? row.indikator_kinerja ?? '—'),
    }
  }
  if (level === 'program') {
    return {
      sasaran: `[${tag}] ${String(row.sasaran_program_text ?? row.namaSp ?? '—')}`,
      indikator: String(row.indikator_kinerja ?? row.indikatorNama ?? '—'),
    }
  }
  return {
    sasaran: `[${tag}] ${String(row.sasaran_kegiatan_text ?? row.namaSk ?? '—')}`,
    indikator: String(row.indikator_kinerja ?? row.indikatorNama ?? '—'),
  }
}

export function displayNum(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n)) return '—'
  return formatPemantauanNum(n)
}

function findCapaianMaster(
  lap: LevelLaporanRecord,
  masters: LaporanMasters,
  unitKerjaId: number | null,
): Record<string, unknown> | undefined {
  const level = lap.level
  if (level === 'rencana-aksi') return undefined
  const record = String(lap.recordId).match(/^(\d+)(?:@(\d+))?$/)
  if (!record) return undefined
  const list = level === 'strategis' ? masters.ss : level === 'program' ? masters.sp : masters.sk
  return list.find((row) => {
    if (masterIndikatorIdFromRow(row, planningLevelToSasaranLevel(level)) !== Number(record[1])) return false
    if (!record[2]) return true
    const owner = Number(row.unitKerjaId ?? row.unit_kerja_id ?? unitKerjaId ?? 0)
    return owner > 0 && owner === Number(record[2])
  })
}

export function selectApprovedUnitLaporan(
  laps: LevelLaporanRecord[],
  masters: LaporanMasters,
  unitKerjaId: number | null,
): { records: LevelLaporanRecord[]; unmatchedCapaianCount: number } {
  const selected = new Map<string, LevelLaporanRecord>()
  let unmatchedCapaianCount = 0
  for (const lap of laps) {
    if (lap.level === 'rencana-aksi') continue
    const scopedUnit = String(lap.recordId).match(/^\d+@(\d+)$/)?.[1]
    if (scopedUnit && unitKerjaId != null && Number(scopedUnit) !== unitKerjaId) continue
    const master = findCapaianMaster(lap, masters, unitKerjaId)
    if (!master) {
      if (lap.status === 'approved') {
        unmatchedCapaianCount++
        console.warn('[laporan-triwulan] Indikator laporan tidak cocok dengan perencanaan unit:', lap.level, lap.recordId)
      }
      continue
    }
    const id = String(lap.recordId).split('@')[0]
    const key = `${lap.level}:${id}:${lap.tahun}:${lap.triwulan}`
    const previous = selected.get(key)
    if (!previous) {
      selected.set(key, lap)
      continue
    }
    const scoped = String(lap.recordId).includes('@')
    const previousScoped = String(previous.recordId).includes('@')
    if (scoped !== previousScoped) {
      if (scoped) selected.set(key, lap)
      continue
    }
    const time = Date.parse(lap.updatedAt)
    const previousTime = Date.parse(previous.updatedAt)
    if (Number.isFinite(time) && (!Number.isFinite(previousTime) || time > previousTime)) {
      selected.set(key, lap)
    } else if ((!Number.isFinite(time) || time === previousTime) && lap.status !== 'approved') {
      selected.set(key, lap)
    }
  }
  return {
    records: [...selected.values()].filter((lap) => lap.status === 'approved'),
    unmatchedCapaianCount,
  }
}

export function capaianRowsFromLaporan(
  laps: LevelLaporanRecord[],
  masters: LaporanMasters,
  unitKerjaId: number | null,
): LaporanTriwulanCapaianRow[] {
  const out: LaporanTriwulanCapaianRow[] = []
  for (const lap of laps) {
    if (lap.status !== 'approved') continue
    const level = lap.level
    if (level === 'rencana-aksi') continue
    const master = findCapaianMaster(lap, masters, unitKerjaId)
    if (!master) {
      console.warn('[laporan-triwulan] Indikator laporan tidak cocok dengan perencanaan unit:', level, lap.recordId)
      continue
    }
    const { sasaran, indikator } = masterLabels(level, master)
    const sasaranLevel = planningLevelToSasaranLevel(level)
    const kodeIk =
      String(lap.kodeIndikator ?? '').trim() ||
      masterIndikatorKodeDisplay(master, sasaranLevel)
    const { layerTag, sasaranTitle } = splitSasaranLabel(sasaran)
    const sasaranKode = sasaranKodeFromMaster(level, master, kodeIk)
    const target = lap.targetPkDisetujui
    const tahunRow = Number(lap.tahun) > 0 ? Number(lap.tahun) : new Date().getFullYear()
    let targetRs: number | null =
      lap.targetRenstra != null && Number.isFinite(Number(lap.targetRenstra))
        ? Number(lap.targetRenstra)
        : null
    if (targetRs == null) {
      const rsDisplay = masterRenstraTargetDisplay(
        master,
        String(tahunRow),
        planningLevelToSasaranLevel(level),
      )
      targetRs = parseRenstraTargetNumber(rsDisplay)
    }
    const realisasi = lap.realisasi
    const pctPk = computeCapaianPct(target, realisasi)
    const pctRs = computeCapaianPct(targetRs, realisasi)
    out.push({
      id: `${level}-${lap.recordId}`,
      level,
      sasaranKinerja: sasaran,
      sasaranKode,
      sasaranTitle,
      layerTag,
      kodeIk: kodeIk || '—',
      indikatorName: indikator,
      target: displayNum(target),
      targetRenstra: displayNum(targetRs),
      realisasi: displayNum(realisasi),
      capaianPct: pctPk != null ? `${pctPk}%` : '—',
      capaianPctRenstra: pctRs != null ? `${pctRs}%` : '—',
      linkReferensi: lap.linkReferensi?.trim() || '—',
      analisaPencapaian: lap.analisaPencapaian?.trim() || lap.analisa?.trim() || '—',
      analisaPermasalahan: lap.analisaPermasalahan?.trim() || '—',
      rencanaTindakLanjut: lap.rencanaTindakLanjut?.trim() || '—',
      capaianAksi: (lap.capaianAksi ?? []).map((l) => ({
        uraian: l.uraian,
        capaian: l.capaian,
      })),
      analisisCapaianKinerja: lap.analisisCapaianKinerja ?? [],
      usulanTargetTahunDepan:
        lap.usulanTargetTahunDepan != null ? displayNum(lap.usulanTargetTahunDepan) : '—',
      usulanTargetAlasan: lap.usulanTargetAlasan?.trim() || '—',
    })
  }
  out.sort((a, b) => {
    const la = LEVEL_ORDER.indexOf(a.level)
    const lb = LEVEL_ORDER.indexOf(b.level)
    if (la !== lb) return la - lb
    return a.indikatorName.localeCompare(b.indikatorName, 'id')
  })
  return out
}

export async function fetchPkApprovedRows(
  tahun: number,
  unitKerjaId: number | null,
  unitKerja: string,
  masters: {
    ss: Record<string, unknown>[]
    sp: Record<string, unknown>[]
    sk: Record<string, unknown>[]
  },
): Promise<LaporanTriwulanPkRow[]> {
  const endpoints: { level: KinerjaIntegrationLevel; path: string }[] = [
    { level: 'strategis', path: '/api/perencanaan/strategis/pk-usulan' },
    { level: 'program', path: '/api/perencanaan/program/pk-usulan' },
    { level: 'kegiatan', path: '/api/perencanaan/kegiatan/pk-usulan' },
  ]
  const rows: LaporanTriwulanPkRow[] = []
  for (const { level, path } of endpoints) {
    const query: Record<string, string | number> = { tahun, status: 'approved' }
    if (unitKerjaId != null && unitKerjaId > 0) query.unit_kerja_id = unitKerjaId
    const raw = await $fetch<unknown>(path, { query })
    for (const pk of unwrapList(raw)) {
      const st = String(pk.status ?? '').trim().toLowerCase()
      if (st !== 'approved') continue
      const rowUkId = Number(pk.unitKerjaId ?? pk.unit_kerja_id ?? 0) || null
      if (unitKerjaId != null && rowUkId != null && rowUkId !== unitKerjaId) continue
      if (unitKerja) {
        const unitLabel = String(pk.unitKerjaNama ?? pk.unit_kerja_nama ?? pk.unitKerja ?? '').trim()
        if (unitLabel && normalizeUnitName(unitLabel) !== normalizeUnitName(unitKerja)) continue
      }
      const indId = Number(pk.indikatorKinerjaId ?? pk.indikator_kinerja_id ?? pk.indikatorId ?? 0)
      const ukId = Number(pk.unitKerjaId ?? pk.unit_kerja_id ?? unitKerjaId ?? 0) || null
      let recordId: number | string = indId > 0 ? indId : String(pk.recordId ?? pk.id ?? '')
      if (level === 'program' || level === 'kegiatan') {
        if (indId > 0 && ukId) recordId = pkUsulanStoreRecordId(level, indId, ukId)
      }
      const { sasaran, indikator } = resolveMasterLabels(level, recordId, ukId, masters)
      const targetVal = pk.targetDisetujui ?? pk.target_disetujui ?? pk.targetPkDisetujui
      const targetNum = targetVal != null && targetVal !== '' ? Number(String(targetVal).replace(',', '.')) : null
      const indikatorName =
        indikator !== UNMAPPED_LABEL && indikator !== '—'
          ? indikator
          : String(pk.indikatorNama ?? pk.indikator_nama ?? pk.indikator_kinerja ?? UNMAPPED_LABEL)
      const sasaranKinerja =
        sasaran !== UNMAPPED_LABEL && sasaran !== '—'
          ? sasaran
          : String(pk.sasaranText ?? pk.sasaran_kinerja ?? UNMAPPED_LABEL)
      const master = findMasterRow(level, recordId, ukId, masters)
      const sasaranLevel = planningLevelToSasaranLevel(level)
      const kodeIk = master ? masterIndikatorKodeDisplay(master, sasaranLevel) : ''
      const { layerTag, sasaranTitle } = splitSasaranLabel(sasaranKinerja)
      const sasaranKode = master ? sasaranKodeFromMaster(level, master, kodeIk) : layerTag
      rows.push({
        id: `${level}-${recordId}`,
        level,
        sasaranKinerja,
        indikatorName,
        target: displayNum(targetNum != null && Number.isFinite(targetNum) ? targetNum : null),
        kodeIk: kodeIk || '—',
        sasaranKode,
        sasaranTitle,
        layerTag,
      })
    }
  }
  if (rows.length) {
    rows.sort((a, b) => {
      const la = LEVEL_ORDER.indexOf(a.level)
      const lb = LEVEL_ORDER.indexOf(b.level)
      if (la !== lb) return la - lb
      return a.indikatorName.localeCompare(b.indikatorName, 'id')
    })
    return rows
  }
  return []
}

export async function loadUnitMasters(unitKerja: string, unitKerjaId: number | null = null): Promise<{
  ss: Record<string, unknown>[]
  sp: Record<string, unknown>[]
  sk: Record<string, unknown>[]
}> {
  const [ssRaw, spRaw, skRaw] = await Promise.all([
    $fetch<unknown>('/api/sasaran-strategis'),
    $fetch<unknown>('/api/sasaran-program'),
    $fetch<unknown>('/api/sasaran-kegiatan'),
  ])
  return {
    ss: unwrapList(ssRaw).filter((r) => rowMatchesUnit(r, unitKerja, unitKerjaId)),
    sp: unwrapList(spRaw).filter((r) => rowMatchesUnit(r, unitKerja, unitKerjaId)),
    sk: unwrapList(skRaw).filter((r) => rowMatchesUnit(r, unitKerja, unitKerjaId)),
  }
}

function laporanRecordRank(r: LevelLaporanRecord): number {
  const statusRank =
    r.status === 'approved' ? 3 : r.status === 'proposed' ? 2 : r.status === 'rejected' ? 1 : 0
  return statusRank * 100_000 + laporanRecordRichness(r)
}

function unionLevelLaporanRecords(
  server: LevelLaporanRecord[],
  local: LevelLaporanRecord[],
): LevelLaporanRecord[] {
  const map = new Map<string, LevelLaporanRecord>()
  const keyOf = (r: LevelLaporanRecord) =>
    `${r.level}:${r.recordId}:${r.tahun}:${r.triwulan}`
  for (const r of [...server, ...local]) {
    const k = keyOf(r)
    const prev = map.get(k)
    if (!prev || laporanRecordRank(r) > laporanRecordRank(prev)) map.set(k, r)
  }
  return [...map.values()]
}

function filterLaporanForUnit(
  laps: LevelLaporanRecord[],
  opts: {
    tahun: number
    triwulan?: LaporanTriwulan
    unitKerja: string
    unitKerjaId: number | null
  },
): LevelLaporanRecord[] {
  return laps.filter(
    (lap) =>
      lap.tahun === opts.tahun &&
      (!opts.triwulan || lap.triwulan === opts.triwulan) &&
      (opts.unitKerjaId == null ||
        lap.unitKerjaId == null ||
        lap.unitKerjaId === opts.unitKerjaId) &&
      (!opts.unitKerja ||
        normalizeUnitName(lap.unitKerja) === normalizeUnitName(opts.unitKerja)),
  )
}

export async function fetchLevelLaporanForUnit(opts: {
  tahun: number
  unitKerja: string
  unitKerjaId?: number | null
  triwulan?: LaporanTriwulan
}): Promise<LevelLaporanRecord[]> {
  const unitKerja = opts.unitKerja.trim()
  const unitKerjaId = opts.unitKerjaId != null && opts.unitKerjaId > 0 ? opts.unitKerjaId : null
  if (!unitKerja && unitKerjaId == null) return []

  const query = {
    tahun: opts.tahun,
    triwulan: opts.triwulan,
    unitKerjaId: unitKerjaId ?? undefined,
    unitKerja: unitKerja || undefined,
  }

  if (import.meta.client) {
    for (const level of PEMANTAUAN_SASARAN_LEVELS) {
      await hydrateLevelLaporanFromServer(
        { tahun: opts.tahun, level, unitKerjaId },
        { force: true },
      )
    }
    await pushLevelLaporanCacheToServer({ tahun: opts.tahun })
  }

  let serverLaps: LevelLaporanRecord[] = []
  try {
    serverLaps = await apiListLevelLaporan(query)
  } catch (err) {
    if (import.meta.dev) console.warn('[laporan-triwulan] API kinerja-level-laporan gagal', err)
  }

  const localLaps = import.meta.client ? listLevelLaporan() : []
  const merged = unionLevelLaporanRecords(serverLaps, localLaps)
  return filterLaporanForUnit(merged, {
    tahun: opts.tahun,
    triwulan: opts.triwulan,
    unitKerja,
    unitKerjaId,
  })
}

export async function compileLaporanTriwulanData(opts: {
  tahun: number
  triwulanFormLabel: string
  unitKerja: string
  unitKerjaId?: number | null
}): Promise<{ pkRows: LaporanTriwulanPkRow[]; capaianRows: LaporanTriwulanCapaianRow[]; triwulan: LaporanTriwulan; unmatchedCapaianCount: number }> {
  const triwulan = triwulanLabelToRoman(opts.triwulanFormLabel)
  const unitKerjaId = opts.unitKerjaId != null && opts.unitKerjaId > 0 ? opts.unitKerjaId : null

  const masters = await loadUnitMasters(opts.unitKerja, unitKerjaId)
  const laps = await fetchLevelLaporanForUnit({
    tahun: opts.tahun,
    unitKerja: opts.unitKerja,
    unitKerjaId,
    triwulan,
  })

  const { records, unmatchedCapaianCount } = selectApprovedUnitLaporan(laps, masters, unitKerjaId)
  const capaianRows = capaianRowsFromLaporan(records, masters, unitKerjaId)

  const approvedPk = await fetchPkApprovedRows(opts.tahun, unitKerjaId, opts.unitKerja, masters)
  const pkRows = capaianRows.map((c) => {
    const matches = approvedPk.filter((pk) =>
      c.level === pk.level &&
      recordIdMatches(pk.id.slice(pk.level.length + 1), c.id.slice(c.level.length + 1)),
    )
    if (new Set(matches.map((pk) => pk.target)).size > 1) {
      throw new LaporanTargetPkConflictError(`Target PK disetujui untuk indikator "${c.indikatorName}" berbeda. Minta admin memeriksa data perencanaan.`)
    }
    if (matches[0]) {
      return {
        ...matches[0],
        kodeIk: c.kodeIk,
        sasaranKode: c.sasaranKode,
        sasaranTitle: c.sasaranTitle,
        layerTag: c.layerTag,
        sasaranKinerja: c.sasaranKinerja,
        indikatorName: c.indikatorName,
      }
    }
    return {
      id: c.id,
      level: c.level,
      sasaranKinerja: c.sasaranKinerja,
      indikatorName: c.indikatorName,
      target: c.target,
      kodeIk: c.kodeIk,
      sasaranKode: c.sasaranKode,
      sasaranTitle: c.sasaranTitle,
      layerTag: c.layerTag,
    }
  })

  return { pkRows, capaianRows, triwulan, unmatchedCapaianCount }
}