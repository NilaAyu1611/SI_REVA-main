/** Normalisasi baris Master Rencana Aksi — terhubung sasaran kegiatan (SK) valid. */

import { buildLocalSkDisplayBySkId, resolveSkDisplayKode } from '@/utils/masterSasaranKegiatanApi'
import {
  parseSasaranKegiatanApiList,
  resolveSpIndukDisplay,
  type RawSasaranKegiatanRow,
} from '@/utils/masterSasaranKegiatanRows'
import { displaySkIndikatorKode, parseIkskSequenceFromDbKode } from '@/utils/renstraIndikatorKode'
import { resolveSasaranKodeFromRow } from '@/utils/renstraLanOfficial'

function coalesceStr(...values: unknown[]): string {
  for (const v of values) {
    if (v == null) continue
    const s = String(v).trim()
    if (s && s !== '-') return s
  }
  return ''
}

/** Gabung label SP/SK/unit dari master SK bila GET `/api/rencana-aksi?id=` (proxy lama) tanpa join. */
export function enrichRencanaAksiFromSkMaster(
  row: RawRencanaAksiRow,
  sk?: RawSasaranKegiatanRow | null,
  ikskSummary?: string,
  skFlatForLocalKode?: unknown,
): RawRencanaAksiRow {
  const out: RawRencanaAksiRow = { ...row }

  const legacySasaran = coalesceStr(row.sasaran)
  if (legacySasaran && !rencanaAksiSasaranLabel(out)) {
    out.sasaranNama = legacySasaran
    out.sasaranKegiatanText = legacySasaran
  }

  if (sk) {
    const skTitle = coalesceStr(sk.sasaranText, sk.sasaran_kegiatan_text, sk.nama_sk)
    if (skTitle && !rencanaAksiSasaranLabel(out)) {
      out.sasaranNama = skTitle
      out.sasaranKegiatanText = skTitle
    }
    const kode = coalesceStr(sk.kode, sk.kode_sk)
    if (kode) {
      out.kodeSk = out.kodeSk ?? kode
      out.kode_sk = out.kode_sk ?? kode
    }
    if (skFlatForLocalKode) {
      const skIdNum = Number(sk.id)
      const local = buildLocalSkDisplayBySkId(skFlatForLocalKode).get(skIdNum)?.kode
      if (local) {
        out.kodeSk = local
        out.kode_sk = local
      }
    }
    const skNomor = sk.nomorUrut ?? sk.nomor_urut
    if (skNomor != null) {
      out.skNomorUrut = out.skNomorUrut ?? skNomor
      out.sk_nomor_urut = out.sk_nomor_urut ?? skNomor
    }
    const unit = coalesceStr(sk.unit_kerja, sk.unitKerjaNama, sk.pengampu)
    if (unit) {
      out.unitKerjaNama = coalesceStr(out.unitKerjaNama, out.unit_kerja) || unit
      out.unit_kerja = out.unit_kerja || unit
    }
    const spId = sk.spId ?? sk.sp_id
    if (spId != null && Number(spId) > 0) {
      out.sasaranProgramId = out.sasaranProgramId ?? Number(spId)
    }
    const spNama = coalesceStr(sk.spNama, sk.sp_nama, sk.nama_sp)
    if (spNama) out.sasaranProgramNama = coalesceStr(out.sasaranProgramNama, out.sasaran_program_nama) || spNama
    const spKode = coalesceStr(sk.spKode, sk.kode_sp, sk.kodeSp)
    if (spKode) out.kodeSp = coalesceStr(out.kodeSp, out.kode_sp) || spKode
  }

  const iksk = coalesceStr(ikskSummary, out.indikatorRingkasan, out.indikatorNama)
  if (iksk) {
    out.indikatorRingkasan = iksk
    out.indikatorNama = out.indikatorNama || iksk
  }

  return out
}

export function formatIkskSummaryFromApiRows(rows: unknown): string {
  return formatSkIndikatorSummaryForSk(rows, 'SK.01')
}

/** Ringkasan indikator kegiatan dengan kode tampilan SK-n.m. */
export function formatSkIndikatorSummaryForSk(rows: unknown, skKode: string): string {
  const list = (Array.isArray(rows) ? rows : []).filter((r) => r && typeof r === 'object') as Record<
    string,
    unknown
  >[]
  const sorted = [...list].sort(
    (a, b) =>
      (parseIkskSequenceFromDbKode(coalesceStr(a.kode_iku, a.kodeIku, a.kode)) ?? 9999) -
      (parseIkskSequenceFromDbKode(coalesceStr(b.kode_iku, b.kodeIku, b.kode)) ?? 9999),
  )
  const parts: string[] = []
  sorted.forEach((ik, idx) => {
    const kodeDb = coalesceStr(ik.kode_iku, ik.kodeIku, ik.kode)
    const kode = displaySkIndikatorKode(skKode, kodeDb, idx + 1)
    const nama = coalesceStr(ik.nama_iku, ik.namaIku, ik.nama, ik.indikatorNama)
    const bit = [kode, nama].filter(Boolean).join(': ')
    if (bit) parts.push(bit)
  })
  return parts.join(' · ')
}

export function enrichRencanaAksiListFromSkMaster(
  rows: RawRencanaAksiRow[],
  skMasterRaw: unknown,
): RawRencanaAksiRow[] {
  const skById = new Map<number, RawSasaranKegiatanRow>()
  for (const row of parseSasaranKegiatanApiList(skMasterRaw)) {
    const id = Number(row.id)
    if (id) skById.set(id, row)
  }
  return rows.map((row) => {
    const skId = rencanaAksiSkId(row)
    const sk = skId > 0 ? skById.get(skId) ?? null : null
    return enrichRencanaAksiFromSkMaster(row, sk, undefined, skMasterRaw)
  })
}

export function unwrapRencanaAksiApiRow(raw: unknown): RawRencanaAksiRow | null {
  if (!raw) return null
  if (Array.isArray(raw)) {
    const first = raw[0]
    return first && typeof first === 'object' ? (first as RawRencanaAksiRow) : null
  }
  if (typeof raw !== 'object') return null
  const o = raw as Record<string, unknown>
  if (o.data && typeof o.data === 'object' && !Array.isArray(o.data)) {
    return o.data as RawRencanaAksiRow
  }
  return o as RawRencanaAksiRow
}

export type RawRencanaAksiRow = {
  id?: number
  indikatorId?: number
  indikatorKinerjaId?: number | null
  indikator_kinerja_id?: number | null
  skId?: number
  namaRencanaAksi?: string
  nama_rencana_aksi?: string
  target?: number | string | null
  tw1?: number | string | null
  tw2?: number | string | null
  tw3?: number | string | null
  tw4?: number | string | null
  sasaranNama?: string | null
  sasaranKegiatanText?: string | null
  indikatorNama?: string | null
  indikatorRingkasan?: string | null
  kodeSk?: string | null
  kode_sk?: string | null
  unitKerjaNama?: string | null
  unit_kerja?: string | null
  sasaranProgramId?: number | null
  sasaranProgramNama?: string | null
  kodeSp?: string | null
  [key: string]: unknown
}

export function parseRencanaAksiApiList(raw: unknown): RawRencanaAksiRow[] {
  if (Array.isArray(raw)) return raw as RawRencanaAksiRow[]
  return []
}

export function rencanaAksiSkId(row: RawRencanaAksiRow): number {
  return Number(row.skId ?? row.sk_id ?? row.indikatorId ?? row.indikator_id ?? 0)
}

export function rencanaAksiIndikatorKinerjaId(row: RawRencanaAksiRow): number {
  return Number(row.indikatorKinerjaId ?? row.indikator_kinerja_id ?? 0)
}

/** Label SK dari response API (Spring join baru atau legacy proxy). */
export function rencanaAksiSasaranLabel(row: RawRencanaAksiRow): string {
  return String(
    row.sasaranNama ??
      row.sasaranKegiatanText ??
      row.sasaran_kegiatan_text ??
      row.nama_sk ??
      row.sasaran ??
      '',
  ).trim()
}

export function rencanaAksiTitle(row: RawRencanaAksiRow): string {
  return String(row.namaRencanaAksi ?? row.nama_rencana_aksi ?? '').trim()
}

export function prepareMasterRencanaAksiRows(items: RawRencanaAksiRow[]): RawRencanaAksiRow[] {
  const out: RawRencanaAksiRow[] = []
  for (const item of items) {
    const skId = rencanaAksiSkId(item)
    const title = rencanaAksiTitle(item)
    if (!skId || !title) continue
    const sasaran = rencanaAksiSasaranLabel(item)
    if (!sasaran) continue
    out.push(item)
  }
  return out
}

export function displayKodeSk(
  row: RawRencanaAksiRow,
  skMasterRaw?: unknown,
  skIdOverride?: number,
): string {
  const skId = skIdOverride ?? rencanaAksiSkId(row)
  if (skMasterRaw && skId > 0) {
    const fromMaster = resolveSkDisplayKode(skMasterRaw, skId, row as Record<string, unknown>)
    if (fromMaster) return fromMaster
    const local = buildLocalSkDisplayBySkId(skMasterRaw).get(skId)?.kode
    if (local) return local
  }
  const k = resolveSasaranKodeFromRow('SK', {
    kode_sk: row.kodeSk ?? row.kode_sk,
    nomorUrut: row.skNomorUrut ?? row.sk_nomor_urut,
  } as Record<string, unknown>)
  return k && k !== '—' ? k : 'SK'
}

export function spIndukFromRaRow(row: RawRencanaAksiRow): string {
  const pseudo = {
    spKode: row.kodeSp ?? row.kode_sp,
    spNama: row.sasaranProgramNama ?? row.sasaran_program_nama,
  } as RawSasaranKegiatanRow
  const { kode, nama } = resolveSpIndukDisplay(pseudo)
  if (!kode) return nama
  if (!nama || nama === '—') return kode
  return `${kode} · ${nama}`
}

export function formatTargetDisplay(v: unknown): string {
  if (v == null || v === '') return '—'
  const n = Number(v)
  if (Number.isFinite(n)) return String(n)
  return String(v)
}
