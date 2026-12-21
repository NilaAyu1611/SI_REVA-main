import {
  OFFICIAL_SP,
  resolveSasaranKodeFromRow,
  sasaranLabelWithKode,
  sasaranNamaTanpaKode,
} from '@/utils/renstraLanOfficial'
function normName(value: string | null | undefined): string {
  return String(value ?? '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}
import { resolveMasterIkuKode } from '@/utils/masterSasaranDisplay'
import { parseIkskSequenceFromDbKode } from '@/utils/renstraIndikatorKode'

/** Normalisasi baris Master Sasaran Kegiatan — valid, terhubung SP, tanpa duplikat. */

export type RawSasaranKegiatanRow = {
  id?: number
  spId?: number | null
  nomorUrut?: number
  kode?: string
  kode_sk?: string
  indikatorId?: number | null
  indikator_id?: number | null
  indikatorNama?: string | null
  nama_iku?: string | null
  sasaran_kegiatan_text?: string | null
  sasaranText?: string | null
  nama_sk?: string | null
  unit_kerja?: string | null
  spNama?: string | null
  spKode?: string | null
  [key: string]: unknown
}

export function parseSasaranKegiatanApiList(raw: unknown): RawSasaranKegiatanRow[] {
  if (Array.isArray(raw)) return raw as RawSasaranKegiatanRow[]
  if (raw && typeof raw === 'object' && Array.isArray((raw as { data?: unknown }).data)) {
    return (raw as { data: RawSasaranKegiatanRow[] }).data
  }
  return []
}

export function hasSpParentLink(item: RawSasaranKegiatanRow): boolean {
  const spId = item.spId ?? item.sp_id
  return spId != null && Number(spId) > 0
}

export function isJunkKegiatanIndikatorName(nama: string | null | undefined): boolean {
  const n = String(nama ?? '')
    .trim()
    .toLowerCase()
  if (!n || n === '-') return true
  if (/^(test|tets|tes|sss+|coba|testtt+)$/.test(n)) return true
  return false
}

/** Validasi formulir tambah/ubah — teks panjang resmi tidak ditolak. */
export function isInvalidFormKegiatanIndikatorName(nama: string | null | undefined): boolean {
  const n = String(nama ?? '').trim()
  if (n.length < 3) return true
  const lower = n.toLowerCase()
  if (/^(test|tets|tes|coba|sss+|testtt+)$/.test(lower)) return true
  return false
}

export function hasLinkedKegiatanIndikator(item: RawSasaranKegiatanRow): boolean {
  const indId = item.indikatorId ?? item.indikator_id
  if (indId == null) return false
  const name = String(item.indikatorNama || item.nama_iku || item.indikator_kinerja || '').trim()
  if (isJunkKegiatanIndikatorName(name)) return false
  return name.length > 0 && name !== '-'
}

export function hasSasaranKegiatanText(item: RawSasaranKegiatanRow): boolean {
  const text = String(item.sasaran_kegiatan_text || item.sasaranText || item.nama_sk || '').trim()
  return text.length > 0 && text !== '-'
}

export function sasaranKegiatanIndikatorKey(item: RawSasaranKegiatanRow): string {
  const skId = Number(item.id ?? 0)
  const indId = Number(item.indikatorId ?? item.indikator_id ?? 0)
  return `${skId}:${indId}`
}

/** Baris IKU kegiatan valid: punya indikator, teks sasaran, dan induk SP. */
export function prepareMasterSasaranKegiatanRows(items: RawSasaranKegiatanRow[]): RawSasaranKegiatanRow[] {
  const seen = new Set<string>()
  const out: RawSasaranKegiatanRow[] = []

  for (const item of items) {
    if (!hasLinkedKegiatanIndikator(item)) continue
    if (!hasSasaranKegiatanText(item)) continue
    if (!hasSpParentLink(item)) continue
    const key = sasaranKegiatanIndikatorKey(item)
    if (seen.has(key)) continue
    seen.add(key)
    out.push(item)
  }

  out.sort((a, b) => {
    const unitA = String(a.unit_kerja || '')
    const unitB = String(b.unit_kerja || '')
    if (unitA !== unitB) return unitA.localeCompare(unitB, 'id')
    const spA = Number(a.spId ?? 0)
    const spB = Number(b.spId ?? 0)
    if (spA !== spB) return spA - spB
    const orderA = Number(a.nomorUrut ?? 0)
    const orderB = Number(b.nomorUrut ?? 0)
    if (orderA !== orderB) return orderA - orderB
    const skA = Number(a.id ?? 0)
    const skB = Number(b.id ?? 0)
    if (skA !== skB) return skA - skB
    return Number(a.indikatorId ?? a.indikator_id ?? 0) - Number(b.indikatorId ?? b.indikator_id ?? 0)
  })

  return out
}

function kegiatanIndikatorKodeFromRow(item: RawSasaranKegiatanRow): string {
  return resolveMasterIkuKode(item as Record<string, unknown>, 'SK')
}

function preferKegiatanRow(a: RawSasaranKegiatanRow, b: RawSasaranKegiatanRow): RawSasaranKegiatanRow {
  const score = (row: RawSasaranKegiatanRow) => {
    let s = 0
    const skId = Number(row.id ?? 0)
    const indId = Number(row.indikatorId ?? row.indikator_id ?? 0)
    if (Number.isFinite(skId)) s += 200 - Math.min(skId, 199)
    if (Number.isFinite(indId)) s += 100 - Math.min(indId, 99)
    if (String(row.kode ?? row.kode_sk ?? '').match(/^SK-\d+$/i)) s += 20
    return s
  }
  return score(a) >= score(b) ? a : b
}

/** Satu baris per IKU; gabung duplikat impor (SK ganda, seq sama). */
export function dedupeMasterSasaranKegiatanDisplayRows(
  items: RawSasaranKegiatanRow[],
): RawSasaranKegiatanRow[] {
  const byKey = new Map<string, RawSasaranKegiatanRow>()
  for (const item of items) {
    const indId = Number(item.indikatorId ?? item.indikator_id ?? 0)
    const unit = String(item.unit_kerja ?? '').trim()
    const skKode = resolveSasaranKodeFromRow('SK', item as Record<string, unknown>)
    const kodeDb = kegiatanIndikatorKodeFromRow(item)
    const seq = parseIkskSequenceFromDbKode(kodeDb)
    let key: string
    const skId = Number(item.id ?? 0)
    if (indId > 0 && skId > 0) {
      key = `sk:${skId}:ind:${indId}`
    } else if (indId > 0) {
      key = `ind:${indId}`
    } else if (seq != null) {
      key = `seq:${unit}::${skKode}::${seq}`
    } else {
      const name = String(item.indikatorNama ?? '')
        .toLowerCase()
        .replace(/\s+/g, ' ')
        .trim()
      key = `name:${unit}::${skKode}::${name}`
    }
    const prev = byKey.get(key)
    byKey.set(key, prev ? preferKegiatanRow(prev, item) : item)
  }
  return [...byKey.values()]
}

export function sasaranKegiatanDisplayTitle(item: RawSasaranKegiatanRow): string {
  const raw = String(item.sasaran_kegiatan_text || item.sasaranText || item.nama_sk || '—')
  return sasaranNamaTanpaKode(sasaranLabelWithKode('SK', item as Record<string, unknown>, raw))
}

export type SpIndukDisplay = { kode: string; nama: string }

/** Kode + nama sasaran program induk (tanpa duplikat «(SP-3) sp-1»). */
export function resolveSpIndukDisplay(
  item: RawSasaranKegiatanRow,
  /** SP.01 per unit pengampu — selaras dropdown/edit (bukan kode_sp global di DB). */
  localSpBySpId?: ReadonlyMap<number, { kode: string }>,
): SpIndukDisplay {
  const meta = item as Record<string, unknown>
  const spId = Number(meta.spId ?? meta.sp_id ?? 0)
  let kode = ''
  if (spId > 0 && localSpBySpId?.has(spId)) {
    kode = String(localSpBySpId.get(spId)!.kode || '').trim()
  }
  if (!kode) {
    const kodeRaw = resolveSasaranKodeFromRow('SP', {
      kode_sp: meta.spKode ?? meta.sp_kode,
      kodeSp: meta.spKode ?? meta.sp_kode,
      nomorUrut: meta.spNomorUrut ?? meta.nomor_urut,
    })
    kode = kodeRaw && kodeRaw !== '—' ? kodeRaw : ''
  }

  let nama = String(item.spNama || item.sp_nama || item.nama_sp || '').trim()
  nama = sasaranNamaTanpaKode(nama)

  const placeholder =
    !nama ||
    nama === '—' ||
    /^sp[-.]?\d+$/i.test(nama) ||
    (kode && normName(nama) === normName(kode)) ||
    /sasaran kegiatan unit di bawah/i.test(nama)

  if (placeholder && kode) {
    const official = OFFICIAL_SP.find((o) => o.kode === kode)
    if (official) nama = official.nama
  }

  nama = sasaranNamaTanpaKode(nama)
  return { kode, nama: nama && nama !== '—' ? nama : '—' }
}

/** Satu baris ringkas (pencarian). */
export function spIndukLabel(
  item: RawSasaranKegiatanRow,
  localSpBySpId?: ReadonlyMap<number, { kode: string }>,
): string {
  const { kode, nama } = resolveSpIndukDisplay(item, localSpBySpId)
  if (!kode) return nama
  if (!nama || nama === '—') return kode
  return `${kode} ${nama}`
}

/** Label SP dari baris API `/api/sasaran-program` (perbaiki teks placeholder «sp-1»). */
export function resolveSpDisplayFromSpApiRow(item: Record<string, unknown>): SpIndukDisplay {
  const kodeRaw = resolveSasaranKodeFromRow('SP', {
    kode_sp: item.kode ?? item.kodeSp ?? item.kode_sp,
    kodeSp: item.kode ?? item.kodeSp ?? item.kode_sp,
    nomorUrut: item.nomorUrut ?? item.nomor_urut,
  })
  const kode = kodeRaw && kodeRaw !== '—' ? kodeRaw : ''

  let nama = String(item.namaSp ?? item.sasaran_program_text ?? item.nama_sp ?? '').trim()
  nama = sasaranNamaTanpaKode(nama)

  const placeholder =
    !nama ||
    nama === '—' ||
    /^sp[-.]?\d+$/i.test(nama) ||
    (kode && normName(nama) === normName(kode))

  if (placeholder && kode) {
    const official = OFFICIAL_SP.find((o) => o.kode === kode)
    if (official) nama = official.nama
  }

  nama = sasaranNamaTanpaKode(nama)
  return { kode, nama: nama && nama !== '—' ? nama : '—' }
}
