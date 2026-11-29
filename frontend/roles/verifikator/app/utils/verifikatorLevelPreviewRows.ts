import {
  kegiatanIntegrationRowKey,
  resolveKegiatanRecordId,
} from '@/utils/kinerjaKegiatanRecordId'
import type { PkUsulanStatus } from '@/utils/kinerjaTargetDisplay'
import { canonicalSpKodeFromFlatRow, parseMasterSpFlatList } from '@/utils/masterSasaranProgramApi'
import {
  hasLinkedProgramIndikator,
  isBridgeSpRow,
  type RawSasaranProgramRow,
} from '@/utils/masterSasaranProgramRows'
import { resolveSkDisplayKode } from '@/utils/masterSasaranKegiatanApi'
import {
  hasLinkedKegiatanIndikator,
  parseSasaranKegiatanApiList,
  type RawSasaranKegiatanRow,
} from '@/utils/masterSasaranKegiatanRows'
import {
  displaySkIndikatorKode,
  displaySpIndikatorKode,
  displaySsIndikatorKode,
  parseIkspSequenceFromDbKode,
  parseIkskSequenceFromDbKode,
} from '@/utils/renstraIndikatorKode'
import { getLevelPkUsulan } from '@/utils/kinerjaIntegrationStore'
import type { KegiatanPkUsulanApiRow } from '@/utils/kegiatanPkUsulanApi'
import type { ProgramPkUsulanApiRow } from '@/utils/programPkUsulanApi'
import { pkUsulanApiMatchKey, pkUsulanStoreRecordId } from '@/utils/kinerjaPkRecordId'
import { normalizeFlatSasaranList, resolveFlatRowIds } from '@/utils/sasaranStrategisApi'
import { resolveStrategisPkUsulanFromStore } from '@/utils/strategisPkUsulanApi'
import { resolveProgramPkUsulanFromStore } from '@/utils/programPkUsulanApi'
import { resolveSasaranKodeFromRow } from '@/utils/renstraLanOfficial'
import { unitInputAccessKey } from '@/utils/verifikatorInputAccessKeys'
import { masterRenstraTargetDisplay } from '@/utils/kinerjaMasterBridge'

export type VerifikatorPreviewUnitRow = {
  rowKey: string
  /** ID indikator (untuk PK / verifikasi backend). */
  recordId: number | string
  sasaranRecordId?: number | string
  unitLabel: string
  sasaranKode: string
  sasaranTitle: string
  indikatorKode: string
  /** Kode perkiraan — belum materialisasi di master. */
  indikatorKodeIsPreview?: boolean
  indikatorLabel: string
  baselineDisplay: string
  /** Capaian tahun sebelumnya dari modul pemantauan (bukan input usulan). */
  baselineFromPemantauan?: boolean
  /** Baseline tersimpan di usulan PK (unit / koreksi admin perencanaan). */
  baselineIsManual?: boolean
  baselineNilai?: number | null
  baselineSumber?: 'usulan_pk' | 'capaian_tahun_sebelumnya' | 'none'
  targetDisplay: string
  usulanDisplay: string
  statusLabel: string
  pkStatus?: PkUsulanStatus
  linkReferensi?: string
  linkDisplay?: string
  hasLink?: boolean
  baselineLinkReferensi?: string
  hasBaselineLink?: boolean
  unitKerjaId?: number | null
  indikatorKinerjaId?: number | null
  pkUsulanId?: number | null
  /** Per indikator — jumlah aktivitas RA pada SK (paket verifikator). */
  raCount?: number
  /** Target PK sudah disetujui (syarat ajukan paket RA). */
  pkApproved?: boolean
  /** Judul aktivitas RA (setelah unit isi / ajukan paket). */
  raActivityLabels?: string[]
  /** Level induk: strategis | program | kegiatan (paket RA API). */
  planningLevel?: 'strategis' | 'program' | 'kegiatan'
}

export type VerifikatorPreviewUnitGroup = {
  groupKey: string
  unitLabel: string
  rows: VerifikatorPreviewUnitRow[]
}

export type RaPreviewPlanningLevel = 'strategis' | 'program' | 'kegiatan'

export { resolveRaPlanningLevelFromPreviewRow } from '@/utils/raPlanningLevel'

/** @deprecated use VerifikatorPreviewUnitGroup */
export type VerifikatorPreviewRow = VerifikatorPreviewUnitRow & {
  groupKey: string
  groupKode: string
  groupTitle: string
}

/** @deprecated use VerifikatorPreviewUnitGroup */
export type VerifikatorPreviewGroup = {
  groupKey: string
  groupKode: string
  groupTitle: string
  rows: VerifikatorPreviewRow[]
}

function unwrapList(raw: unknown): Record<string, unknown>[] {
  if (Array.isArray(raw)) return raw as Record<string, unknown>[]
  if (raw && typeof raw === 'object' && Array.isArray((raw as { data?: unknown }).data)) {
    return (raw as { data: Record<string, unknown>[] }).data
  }
  return []
}

function unitFromRow(row: Record<string, unknown>): string {
  const names = row.unitKerjaNames
  if (Array.isArray(names) && names.length) return names.map(String).join(', ')
  return String(
    row.unit_kerja ?? row.unitKerjaNama ?? row.pengampu ?? row.programUnitKerja ?? '—',
  ).trim()
}

function unitSlicesFromRow(
  row: Record<string, unknown>,
): { label: string; unitKerjaId: number | null }[] {
  const names = row.unitKerjaNames
  const ukRaw = row.unitKerjaId ?? row.unit_kerja_id
  const rowUkId =
    ukRaw != null && Number.isFinite(Number(ukRaw)) && Number(ukRaw) > 0 ? Number(ukRaw) : null
  if (Array.isArray(names) && names.length) {
    return names.map((n) => ({
      label: String(n).trim() || '—',
      unitKerjaId: names.length === 1 ? rowUkId : null,
    }))
  }
  const label = unitFromRow(row)
  return [{ label: label || '—', unitKerjaId: rowUkId }]
}

function spKodeForRow(row: RawSasaranProgramRow, flat: RawSasaranProgramRow[]): string {
  const fromCanonical = canonicalSpKodeFromFlatRow(row as Record<string, unknown>, flat)
  if (fromCanonical !== '—') return fromCanonical
  const db = resolveSasaranKodeFromRow('SP', row as Record<string, unknown>)
  return db !== '—' ? db : 'SP.01'
}

function skKodeForRow(row: RawSasaranKegiatanRow, flat: RawSasaranKegiatanRow[]): string {
  const skId = Number(row.id ?? row.skId ?? 0)
  const resolved = resolveSkDisplayKode(flat, skId, row as Record<string, unknown>)
  if (resolved) return resolved
  const db = resolveSasaranKodeFromRow('SK', row as Record<string, unknown>)
  return db !== '—' ? db : 'SK.01'
}

export function groupRowsByUnit(flat: VerifikatorPreviewUnitRow[]): VerifikatorPreviewUnitGroup[] {
  const map = new Map<string, VerifikatorPreviewUnitGroup>()
  for (const row of flat) {
    const unit = row.unitLabel || '—'
    const groupKey = unitInputAccessKey(row.unitKerjaId, unit)
    let g = map.get(groupKey)
    if (!g) {
      g = { groupKey, unitLabel: unit, rows: [] }
      map.set(groupKey, g)
    }
    g.rows.push(row)
  }
  for (const g of map.values()) {
    g.rows.sort((a, b) => {
      const c = a.sasaranKode.localeCompare(b.sasaranKode, 'id', { numeric: true })
      if (c !== 0) return c
      const d = a.indikatorKode.localeCompare(b.indikatorKode, 'id', { numeric: true })
      if (d !== 0) return d
      return a.indikatorLabel.localeCompare(b.indikatorLabel, 'id')
    })
  }
  return [...map.values()].sort((a, b) => a.unitLabel.localeCompare(b.unitLabel, 'id'))
}

function finalizeProgramIndikatorKodes(rows: VerifikatorPreviewUnitRow[]): VerifikatorPreviewUnitRow[] {
  const buckets = new Map<string, VerifikatorPreviewUnitRow[]>()
  const bucketOrder: string[] = []
  for (const row of rows) {
    const key = `${row.unitLabel}::${row.sasaranRecordId}`
    if (!buckets.has(key)) {
      buckets.set(key, [])
      bucketOrder.push(key)
    }
    buckets.get(key)!.push(row)
  }
  const out: VerifikatorPreviewUnitRow[] = []
  for (const key of bucketOrder) {
    const items = buckets.get(key) ?? []
    const sorted = [...items].sort((a, b) => {
      const ia = Number(a.recordId)
      const ib = Number(b.recordId)
      if (Number.isFinite(ia) && Number.isFinite(ib) && ia !== ib) return ia - ib
      return a.indikatorLabel.localeCompare(b.indikatorLabel, 'id')
    })
    sorted.forEach((row, idx) => {
      const urut = idx + 1
      out.push({
        ...row,
        indikatorKode: displaySpIndikatorKode(row.sasaranKode, null, urut),
      })
    })
  }
  return out
}

function flatFromProgram(raw: unknown, year: string): VerifikatorPreviewUnitRow[] {
  const list = parseMasterSpFlatList(raw)
  const out: VerifikatorPreviewUnitRow[] = []
  const seen = new Set<string>()

  for (const row of list) {
    if (isBridgeSpRow(row)) continue
    if (!hasLinkedProgramIndikator(row)) continue

    const spId = Number(row.id ?? 0)
    const indId = Number(row.indikatorId ?? row.indikator_id ?? 0)
    if (!Number.isFinite(indId) || indId <= 0) continue

    const spKode = spKodeForRow(row, list)
    const title = String(row.sasaran_program_text ?? row.nama_sp ?? 'Sasaran program').trim()
    const slices = unitSlicesFromRow(row as Record<string, unknown>)
    for (const slice of slices) {
      const dedupeKey = `${indId}::${slice.label}`
      if (seen.has(dedupeKey)) continue
      seen.add(dedupeKey)
      out.push({
        rowKey: `sp-${indId}-${slice.label}`,
        recordId: indId,
        sasaranRecordId: spId,
        unitLabel: slice.label,
        unitKerjaId: slice.unitKerjaId,
        sasaranKode: spKode,
        sasaranTitle: title,
        indikatorKode: displaySpIndikatorKode(spKode, null, 1),
        indikatorLabel: String(row.indikatorNama ?? row.indikator ?? '—'),
        baselineDisplay: '—',
        targetDisplay: masterRenstraTargetDisplay(row as Record<string, unknown>, year, 'SP'),
        usulanDisplay: '—',
        statusLabel: 'Belum ada usulan',
      })
    }
  }
  return finalizeProgramIndikatorKodes(out)
}

function flatFromKegiatan(raw: unknown, year: string): VerifikatorPreviewUnitRow[] {
  const list = parseSasaranKegiatanApiList(raw)
  const out: VerifikatorPreviewUnitRow[] = []
  const urutBySk = new Map<number, number>()

  for (const row of list) {
    if (!hasLinkedKegiatanIndikator(row)) continue

    const skId = Number(row.id ?? row.skId ?? 0)
    const indId = Number(row.indikatorId ?? row.indikator_id ?? row.indikatorKinerjaId ?? 0)
    const recordId = resolveKegiatanRecordId(row as Record<string, unknown>, out.length)
    const indikatorKinerjaId =
      Number.isFinite(indId) && indId > 0 ? indId : Number.isFinite(Number(recordId)) ? Number(recordId) : null

    const skKode = skKodeForRow(row, list)
    const urut = (urutBySk.get(skId) ?? 0) + 1
    urutBySk.set(skId, urut)
    const indKodeDb = String(row.indikatorKode ?? row.kode_iku ?? row.kode ?? '').trim()
    const seq = parseIkskSequenceFromDbKode(indKodeDb) ?? urut
    const kodeIk = displaySkIndikatorKode(skKode, indKodeDb || null, seq)
    const title = String(row.sasaran_kegiatan_text ?? row.sasaran ?? row.nama ?? 'Sasaran kegiatan').trim()
    const unit = unitFromRow(row as Record<string, unknown>)
    const uk = row.unitKerjaId ?? row.unit_kerja_id

    out.push({
      rowKey: kegiatanIntegrationRowKey(recordId),
      recordId,
      sasaranRecordId: skId,
      unitLabel: unit,
      sasaranKode: skKode,
      sasaranTitle: title,
      indikatorKode: kodeIk,
      indikatorLabel: String(row.indikatorNama ?? row.indikator ?? '—'),
      baselineDisplay: '—',
      targetDisplay: masterRenstraTargetDisplay(row as Record<string, unknown>, year, 'SK'),
      usulanDisplay: '—',
      statusLabel: 'Belum ada usulan',
      unitKerjaId:
        uk != null && Number.isFinite(Number(uk)) && Number(uk) > 0 ? Number(uk) : null,
      indikatorKinerjaId:
        indikatorKinerjaId != null && indikatorKinerjaId > 0 ? indikatorKinerjaId : null,
    })
  }
  return out
}

function flatFromRencanaAksi(raw: unknown, year: string): VerifikatorPreviewUnitRow[] {
  const out: VerifikatorPreviewUnitRow[] = []
  for (const row of unwrapList(raw)) {
    const tahunRow = row.tahun ?? row.year
    if (tahunRow != null && String(tahunRow).trim() !== '' && String(tahunRow) !== year) {
      continue
    }
    const skId = Number(row.sk_id ?? row.skId ?? row.indikatorId ?? 0)
    const rawSk = String(row.kode_sk ?? row.kodeSk ?? '')
    const skSeq = resolveSasaranKodeFromRow('SK', { kode_sk: rawSk, kode: rawSk })
    const kode = skSeq !== '—' ? skSeq : skId ? `SK.${String(skId).padStart(2, '0')}` : 'RA'
    const title = String(
      row.sasaran_kegiatan_text
        ?? row.sasaranNama
        ?? row.sasaran_kegiatan
        ?? row.sasaranTitle
        ?? row.judul
        ?? 'Sasaran kegiatan',
    )
    const unit = unitFromRow(row)
    const raId: number | string = (() => {
      const v = row.id ?? row.ra_id
      if (typeof v === 'number' && Number.isFinite(v)) return v
      if (typeof v === 'string' && v.trim()) {
        const n = Number(v)
        return Number.isFinite(n) ? n : v.trim()
      }
      return out.length
    })()
    const uk = row.unitKerjaId ?? row.unit_kerja_id
    const unitKerjaId =
      uk != null && Number.isFinite(Number(uk)) && Number(uk) > 0 ? Number(uk) : null
    const aktivitas = String(
      row.namaRencanaAksi
        ?? row.nama_rencana_aksi
        ?? row.uraian
        ?? row.nama_aksi
        ?? row.title
        ?? 'Aktivitas',
    )
    const indikatorRingkas = String(row.indikatorRingkasan ?? row.indikatorNama ?? '').trim()
    out.push({
      rowKey: `ra-${raId}`,
      recordId: raId,
      sasaranRecordId: skId || undefined,
      unitLabel: unit,
      sasaranKode: kode,
      sasaranTitle: title,
      indikatorKode: '',
      indikatorLabel: indikatorRingkas
        ? `${aktivitas} · ${indikatorRingkas}`
        : aktivitas,
      baselineDisplay: '—',
      targetDisplay: row.target != null && row.target !== '' ? String(row.target) : '—',
      usulanDisplay: '—',
      statusLabel: 'Data rencana aksi (tanpa alur usulan PK)',
    })
  }
  return out
}

export function buildProgramPreviewByUnit(raw: unknown, year: string): VerifikatorPreviewUnitGroup[] {
  return groupRowsByUnit(flatFromProgram(raw, year))
}

export function buildKegiatanPreviewByUnit(raw: unknown, year: string): VerifikatorPreviewUnitGroup[] {
  return groupRowsByUnit(flatFromKegiatan(raw, year))
}

export function buildRencanaAksiPreviewByUnit(raw: unknown, year: string): VerifikatorPreviewUnitGroup[] {
  return groupRowsByUnit(flatFromRencanaAksi(raw, year))
}

/** Indikator SS dengan PK disetujui — sumber baris verifikator RA level LAN. */
export function flatFromStrategisForRa(ssRaw: unknown, year: string): VerifikatorPreviewUnitRow[] {
  const y = Number(year)
  if (!Number.isFinite(y)) return []
  const out: VerifikatorPreviewUnitRow[] = []
  for (const row of normalizeFlatSasaranList(ssRaw ?? [])) {
    const { ssId, indId } = resolveFlatRowIds(row)
    if (!indId) continue
    const pk = resolveStrategisPkUsulanFromStore(indId, y)
    if (pk?.status !== 'approved') continue
    const ssKode = String(row.kodeSs ?? row.kode_ss ?? row.kode ?? 'SS').trim()
    const ssNama = String(row.sasaranText ?? row.sasaran_strategis_text ?? row.nama_ss ?? '').trim()
    const kodeDb = String(row.indikatorKode ?? row.indikator_kode ?? row.kode ?? '').trim()
    const seq = parseIkskSequenceFromDbKode(kodeDb) ?? 1
    const nama = String(row.indikatorNama ?? row.nama ?? '').trim()
    const target = pk.targetDisetujui ?? pk.targetUsulan
    const ukRaw = row.unitKerjaId ?? row.unit_kerja_id
    const unitKerjaId =
      ukRaw != null && Number.isFinite(Number(ukRaw)) && Number(ukRaw) > 0 ? Number(ukRaw) : null
    out.push({
      rowKey: `ss-ra-${indId}`,
      recordId: indId,
      sasaranRecordId: ssId,
      planningLevel: 'strategis',
      unitKerjaId,
      unitLabel: String(row.unit_kerja ?? row.pengampu ?? 'Lembaga Administrasi Negara').trim(),
      sasaranKode: ssKode,
      sasaranTitle: ssNama,
      indikatorKode: kodeDb ? displaySsIndikatorKode(ssKode, kodeDb, seq) : ssKode,
      indikatorLabel: nama || `Indikator strategis #${indId}`,
      baselineDisplay: '—',
      targetDisplay: masterRenstraTargetDisplay(row, year, 'SS'),
      usulanDisplay: target != null ? String(target) : '—',
      statusLabel: 'PK disetujui',
      pkApproved: true,
      indikatorKinerjaId: indId,
    })
  }
  return out
}

function programPkApprovedForRaRow(
  row: VerifikatorPreviewUnitRow,
  y: number,
  pkApiRows?: ProgramPkUsulanApiRow[],
): boolean {
  const ind = Number(row.recordId)
  const uk = Number(row.unitKerjaId ?? 0)
  if (pkApiRows) {
    if (!(ind > 0 && uk > 0)) return false
    return pkApiRows.some(
      (api) =>
        Number(api.tahun) === y &&
        api.status === 'approved' &&
        pkUsulanApiMatchKey(
          Number(api.indikatorProgramId ?? api.indikatorId ?? 0),
          Number(api.unitKerjaId ?? 0),
        ) === pkUsulanApiMatchKey(ind, uk),
    )
  }
  const pk = uk > 0
    ? getLevelPkUsulan('program', pkUsulanStoreRecordId('program', ind, uk), y)
    : resolveProgramPkUsulanFromStore(ind, null, y)
  return pk?.status === 'approved'
}

/** Indikator SP (Setama/unit) dengan PK disetujui. */
export function flatFromProgramForRa(
  spRaw: unknown,
  year: string,
  programPkApiRows?: ProgramPkUsulanApiRow[],
): VerifikatorPreviewUnitRow[] {
  const y = Number(year)
  const base = flatFromProgram(spRaw, year)
  const out: VerifikatorPreviewUnitRow[] = []
  for (const row of base) {
    if (!programPkApprovedForRaRow(row, y, programPkApiRows)) continue
    const uk = Number(row.unitKerjaId ?? 0)
    const pkResolved = uk > 0
      ? getLevelPkUsulan('program', pkUsulanStoreRecordId('program', row.recordId, uk), y)
      : resolveProgramPkUsulanFromStore(row.recordId, null, y)
    const api = programPkApiRows?.find((item) =>
      Number(item.tahun) === y &&
      Number(item.indikatorProgramId ?? item.indikatorId ?? 0) === Number(row.recordId) &&
      Number(item.unitKerjaId ?? 0) === Number(row.unitKerjaId ?? 0) &&
      item.status === 'approved',
    )
    const target = api
      ? api.targetDisetujui ?? api.targetUsulan
      : pkResolved?.targetDisetujui ?? pkResolved?.targetUsulan
    out.push({
      ...row,
      planningLevel: 'program',
      pkApproved: true,
      usulanDisplay: target != null ? String(target) : '—',
      statusLabel: 'PK disetujui',
    })
  }
  return finalizeProgramIndikatorKodes(out)
}

function kegiatanPkApprovedForRaRow(
  row: VerifikatorPreviewUnitRow,
  y: number,
  pkApiRows?: KegiatanPkUsulanApiRow[],
): boolean {
  const candidates = [
    Number(row.recordId),
    Number(row.indikatorKinerjaId ?? 0),
  ].filter((n) => Number.isFinite(n) && n > 0)
  if (pkApiRows) {
    const unitId = Number(row.unitKerjaId ?? 0)
    if (unitId <= 0) return false
    for (const api of pkApiRows) {
      if (Number(api.tahun) !== y || api.status !== 'approved') continue
      const ind = Number(api.indikatorKinerjaId ?? api.indikatorId ?? 0)
      if (candidates.includes(ind) && Number(api.unitKerjaId ?? 0) === unitId) return true
    }
    return false
  }
  for (const id of candidates) {
    const scopedId = pkUsulanStoreRecordId('kegiatan', id, row.unitKerjaId)
    const pk = getLevelPkUsulan('kegiatan', scopedId, y)
    if (pk?.status === 'approved') return true
  }
  return false
}

/** Indikator SK dengan PK kegiatan disetujui. */
export function flatFromKegiatanForRa(
  skRaw: unknown,
  year: string,
  kegiatanPkApiRows?: KegiatanPkUsulanApiRow[],
): VerifikatorPreviewUnitRow[] {
  const y = Number(year)
  return flatFromKegiatan(skRaw, year)
    .filter((row) => kegiatanPkApprovedForRaRow(row, y, kegiatanPkApiRows))
    .map((row) => {
      const candidates = [Number(row.recordId), Number(row.indikatorKinerjaId ?? 0)]
        .filter((id) => Number.isFinite(id) && id > 0)
      const api = kegiatanPkApiRows?.find((item) =>
        Number(item.tahun) === y && item.status === 'approved' &&
        Number(item.unitKerjaId ?? 0) === Number(row.unitKerjaId ?? 0) &&
        candidates.includes(Number(item.indikatorKinerjaId ?? item.indikatorId ?? 0)),
      )
      const cached = kegiatanPkApiRows ? undefined : candidates
        .map((id) => getLevelPkUsulan('kegiatan', pkUsulanStoreRecordId('kegiatan', id, row.unitKerjaId), y))
        .find((pk) => pk?.status === 'approved')
      const target = api ? api.targetDisetujui ?? api.targetUsulan : cached?.targetDisetujui ?? cached?.targetUsulan
      return {
        ...row,
        planningLevel: 'kegiatan' as const,
        pkApproved: true,
        usulanDisplay: target != null ? String(target) : '—',
      }
    })
}

/** Baris berturut-turut dengan sasaran sama → tampilkan subjudul sekali. */
export function sasaranSectionsForUnitRows(rows: VerifikatorPreviewUnitRow[]) {
  const sections: { key: string; kode: string; title: string; rows: VerifikatorPreviewUnitRow[] }[] = []
  for (const row of rows) {
    const key = `${row.sasaranKode}|${row.sasaranTitle}`
    const last = sections[sections.length - 1]
    if (last && last.key === key) {
      last.rows.push(row)
    } else {
      sections.push({
        key,
        kode: row.sasaranKode,
        title: row.sasaranTitle,
        rows: [row],
      })
    }
  }
  return sections
}
