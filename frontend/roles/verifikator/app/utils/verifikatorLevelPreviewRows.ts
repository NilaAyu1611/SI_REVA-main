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
  parseIkspSequenceFromDbKode,
  parseIkskSequenceFromDbKode,
} from '@/utils/renstraIndikatorKode'
import { resolveSasaranKodeFromRow } from '@/utils/renstraLanOfficial'
import { unitInputAccessKey } from '@/utils/verifikatorInputAccessKeys'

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
  targetDisplay: string
  usulanDisplay: string
  statusLabel: string
  pkStatus?: PkUsulanStatus
  linkReferensi?: string
  linkDisplay?: string
  hasLink?: boolean
  unitKerjaId?: number | null
  indikatorKinerjaId?: number | null
  pkUsulanId?: number | null
  /** Per indikator — jumlah aktivitas RA pada SK (paket verifikator). */
  raCount?: number
  /** Target PK sudah disetujui (syarat ajukan paket RA). */
  pkApproved?: boolean
  /** Judul aktivitas RA (setelah unit isi / ajukan paket). */
  raActivityLabels?: string[]
}

export type VerifikatorPreviewUnitGroup = {
  groupKey: string
  unitLabel: string
  rows: VerifikatorPreviewUnitRow[]
}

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

const RENSTRA_YEARS = ['2025', '2026', '2027', '2028', '2029'] as const

function unwrapList(raw: unknown): Record<string, unknown>[] {
  if (Array.isArray(raw)) return raw as Record<string, unknown>[]
  if (raw && typeof raw === 'object' && Array.isArray((raw as { data?: unknown }).data)) {
    return (raw as { data: Record<string, unknown>[] }).data
  }
  return []
}

function targetForYear(row: Record<string, unknown>, year: string): string {
  const idx = RENSTRA_YEARS.indexOf(year as (typeof RENSTRA_YEARS)[number])
  const key = idx >= 0 ? `target_${idx + 1}` : 'target_1'
  const v = row[key] ?? row.target ?? row.targetValue
  if (v == null || v === '') return '—'
  return String(v)
}

function unitFromRow(row: Record<string, unknown>): string {
  const names = row.unitKerjaNames
  if (Array.isArray(names) && names.length) return names.map(String).join(', ')
  return String(
    row.unit_kerja ?? row.unitKerjaNama ?? row.pengampu ?? row.programUnitKerja ?? '—',
  ).trim()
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

function groupRowsByUnit(flat: VerifikatorPreviewUnitRow[]): VerifikatorPreviewUnitGroup[] {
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

function flatFromProgram(raw: unknown, year: string): VerifikatorPreviewUnitRow[] {
  const list = parseMasterSpFlatList(raw)
  const out: VerifikatorPreviewUnitRow[] = []
  const urutBySp = new Map<number, number>()

  for (const row of list) {
    if (isBridgeSpRow(row)) continue
    if (!hasLinkedProgramIndikator(row)) continue

    const spId = Number(row.id ?? 0)
    const indId = Number(row.indikatorId ?? row.indikator_id ?? 0)
    if (!Number.isFinite(indId) || indId <= 0) continue

    const spKode = spKodeForRow(row, list)
    const urut = (urutBySp.get(spId) ?? 0) + 1
    urutBySp.set(spId, urut)
    const indKodeDb = String(row.indikatorKode ?? row.kode ?? row.indikator_kode ?? '').trim()
    const seq = parseIkspSequenceFromDbKode(indKodeDb) ?? urut
    const kodeIk = displaySpIndikatorKode(spKode, indKodeDb || null, seq)
    const title = String(row.sasaran_program_text ?? row.nama_sp ?? 'Sasaran program').trim()
    const unit = unitFromRow(row as Record<string, unknown>)

    out.push({
      rowKey: `sp-${indId}-${unit}`,
      recordId: indId,
      sasaranRecordId: spId,
      unitLabel: unit,
      sasaranKode: spKode,
      sasaranTitle: title,
      indikatorKode: kodeIk,
      indikatorLabel: String(row.indikatorNama ?? row.indikator ?? '—'),
      baselineDisplay: '—',
      targetDisplay: targetForYear(row as Record<string, unknown>, year),
      usulanDisplay: '—',
      statusLabel: 'Belum ada usulan',
    })
  }
  return out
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
      targetDisplay: targetForYear(row as Record<string, unknown>, year),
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
    const raId = row.id ?? row.ra_id ?? out.length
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
