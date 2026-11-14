/** Acuan kode sasaran Renstra LAN 2025–2029 (Perban LAN No. 7/2025). */

import {
  formatSasaranKode,
  normalizeSasaranKode,
  parseSasaranSequenceFromKode,
} from '@/utils/renstraKodeStandar'

export const OFFICIAL_SS = [
  { no: 1, kode: 'SS.01', nama: 'Meningkatnya kualitas kebijakan publik dan kapasitas ASN' },
  {
    no: 2,
    kode: 'SS.02',
    nama: 'Meningkatnya Kualitas Tata Kelola Organisasi berorientasi pada pengguna layanan',
  },
] as const

export const OFFICIAL_SP = [
  {
    no: 1,
    kode: 'SP.01',
    nama: 'Meningkatnya Kualitas Kebijakan Instansi Pemerintah di Bidang Administrasi Negara',
  },
  {
    no: 2,
    kode: 'SP.02',
    nama: 'Meningkatnya Kualitas Jabatan Fungsional Bidang Pengembangan Kapasitas dan Pembelajaran ASN',
  },
  { no: 3, kode: 'SP.03', nama: 'Terwujudnya Transformasi Pembelajaran Aparatur Sipil Negara' },
  { no: 4, kode: 'SP.04', nama: 'Meningkatnya Aparatur Sipil Negara yang mendapatkan akses pembelajaran' },
  {
    no: 5,
    kode: 'SP.05',
    nama: 'Meningkatnya Penjaminan Mutu Pengembangan Kapasitas dan Pembelajaran Aparatur Sipil Negara',
  },
  {
    no: 6,
    kode: 'SP.06',
    nama: 'Meningkatnya Daya Saing Pendidikan Tinggi dalam Mendukung Pengembangan Administrasi Negara',
  },
] as const

export type RenstraSasaranLevel = 'SS' | 'SP' | 'SK'

function normName(value: string | null | undefined): string {
  if (value == null) return ''
  return String(value).toLowerCase().replace(/\s+/g, ' ').trim()
}

export function formatRenstraSasaranKode(
  level: RenstraSasaranLevel,
  rawKode: string | null | undefined,
  fallbackOrder?: number | null,
): string {
  return normalizeSasaranKode(level, rawKode, fallbackOrder)
}

export function resolveSasaranKodeFromRow(
  level: RenstraSasaranLevel,
  item: Record<string, unknown>,
): string {
  const order = Number(item.nomorUrut ?? item.nomor_urut ?? 0) || undefined
  const keys =
    level === 'SS'
      ? ['kode_ss', 'kodeSs', 'kode']
      : level === 'SP'
        ? ['kode_sp', 'kodeSp', 'kode']
        : ['kode_sk', 'kodeSk', 'kode']

  let rawKode = ''
  for (const key of keys) {
    const v = String(item[key] ?? '').trim()
    if (v) {
      rawKode = v
      break
    }
  }

  /** nomor_urut hanya untuk baris impor tanpa kode — jangan timpa kode_ss (mis. SS.03 vs urut 4). */
  const fallbackOrder = rawKode ? undefined : order

  if (rawKode) {
    const seq = parseSasaranSequenceFromKode(level, rawKode)
    if (seq != null) return formatSasaranKode(level, seq)
    const shown = formatRenstraSasaranKode(level, rawKode, fallbackOrder)
    if (shown) return shown
  }
  return formatRenstraSasaranKode(level, '', fallbackOrder) || '—'
}

export function sasaranLabelWithKode(
  level: RenstraSasaranLevel,
  item: Record<string, unknown>,
  nama: string,
): string {
  const kode = resolveSasaranKodeFromRow(level, item)
  const text = String(nama || '').trim() || '—'
  if (!kode || kode === '—') return text
  return `(${kode}) ${text}`
}

/** Teks sasaran saja — kode sudah di kolom badge terpisah. */
export function sasaranNamaTanpaKode(nama: string | null | undefined): string {
  const text = String(nama ?? '')
    .trim()
    .replace(/^\((SS|SP|SK)[.\-]\d+\)\s*/i, '')
  return text || '—'
}

export function canonicalLanSsGroupKey(item: Record<string, unknown>): string {
  const raw = resolveSasaranKodeFromRow('SS', item)
  const nama = String(item.sasaranText || item.namaSs || '').trim()
  const n = normName(nama)

  for (const o of OFFICIAL_SS) {
    const on = normName(o.nama)
    if (!n) continue
    if (n === on || n.includes(on.slice(0, 32)) || on.includes(n.slice(0, 32))) {
      return o.kode
    }
  }

  if (n.includes('tata kelola') || n.includes('pengguna layanan') || n.includes('birokrasi')) {
    return 'SS.02'
  }
  if (n.includes('kebijakan') || n.includes('kapasitas')) {
    return 'SS.01'
  }

  const dbKode = String(item.kode_ss ?? item.kodeSs ?? item.kode ?? '').trim()
  if (dbKode) {
    const seqDb = parseSasaranSequenceFromKode('SS', formatRenstraSasaranKode('SS', dbKode, undefined))
    if (seqDb != null) return formatSasaranKode('SS', seqDb)
  }

  const seq = parseSasaranSequenceFromKode('SS', raw)
  if (seq != null) {
    return formatSasaranKode('SS', seq)
  }
  return raw !== '—' ? formatRenstraSasaranKode('SS', raw) || raw : 'SS-lain'
}

export function officialSsTitle(kode: string): string {
  const hit = OFFICIAL_SS.find((o) => o.kode === kode)
  return hit?.nama ?? ''
}

export function ssGroupSortIndex(kode: string): number {
  const hit = OFFICIAL_SS.find((o) => o.kode === kode)
  return hit?.no ?? 99
}

function tokenOverlapScore(a: string, b: string): number {
  const tokens = (text: string) =>
    normName(text)
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length > 3)
  const ta = new Set(tokens(a))
  const tb = new Set(tokens(b))
  if (ta.size === 0 || tb.size === 0) return 0
  let inter = 0
  for (const t of ta) {
    if (tb.has(t)) inter += 1
  }
  return inter / Math.max(ta.size, tb.size)
}

/** Katalog sasaran program per unit Eselon I — nomor SP-1, SP-2 … reset per unit (filter unit). */
export type UnitSpCatalogItem = { kode: string; nama: string }

export function spCatalogForUnit(unitEselon1: string | null | undefined): UnitSpCatalogItem[] {
  const u = String(unitEselon1 ?? '').trim()
  if (!u) return []

  if (/sekretariat\s+utama|^setama$/i.test(u)) {
    return [
      {
        kode: 'SP.01',
        nama: 'Terwujudnya Tata Kelola Organisasi yang Kolaboratif',
      },
    ]
  }
  if (/peningkatan kualitas kebijakan/i.test(u)) {
    return [
      { kode: 'SP.01', nama: OFFICIAL_SP[0].nama },
      { kode: 'SP.02', nama: OFFICIAL_SP[1].nama },
    ]
  }
  if (/transformasi pembelajaran/i.test(u)) {
    return [{ kode: 'SP.01', nama: OFFICIAL_SP[2].nama }]
  }
  if (/penyelenggaraan pengembangan kapasitas/i.test(u)) {
    return [{ kode: 'SP.01', nama: OFFICIAL_SP[3].nama }]
  }
  if (/penjaminan mutu pengembangan/i.test(u)) {
    return [{ kode: 'SP.01', nama: OFFICIAL_SP[4].nama }]
  }
  if (/politeknik|stia\s*lan/i.test(u)) {
    return [{ kode: 'SP.01', nama: OFFICIAL_SP[5].nama }]
  }
  return []
}

export function localSpKodeForUnitSasaran(
  unitEselon1: string | null | undefined,
  sasaranText: string | null | undefined,
): string | null {
  const catalog = spCatalogForUnit(unitEselon1)
  if (!catalog.length) return null
  const n = normName(String(sasaranText ?? ''))
  if (!n) return null

  for (const item of catalog) {
    const on = normName(item.nama)
    if (n === on || n.includes(on.slice(0, 40)) || on.includes(n.slice(0, 40))) return item.kode
  }
  let best: UnitSpCatalogItem | null = null
  let bestScore = 0.45
  for (const item of catalog) {
    const score = tokenOverlapScore(String(sasaranText ?? ''), item.nama)
    if (score > bestScore) {
      bestScore = score
      best = item
    }
  }
  return best?.kode ?? null
}

export function officialSpNamaForUnitKode(
  unitEselon1: string | null | undefined,
  kodeSp: string,
): string {
  const k = formatRenstraSasaranKode('SP', kodeSp, undefined)
  if (!k) return ''
  const hit = spCatalogForUnit(unitEselon1).find((c) => c.kode.toUpperCase() === k.toUpperCase())
  return hit?.nama ?? ''
}

export function resolveOfficialSp(
  sasaranText: string | null | undefined,
): (typeof OFFICIAL_SP)[number] | null {
  const n = normName(String(sasaranText ?? ''))
  if (!n) return null
  for (const row of OFFICIAL_SP) {
    const on = normName(row.nama)
    if (n === on || n.includes(on.slice(0, 40)) || on.includes(n.slice(0, 40))) return row
  }
  let best: (typeof OFFICIAL_SP)[number] | null = null
  let bestScore = 0.45
  for (const row of OFFICIAL_SP) {
    const score = tokenOverlapScore(String(sasaranText ?? ''), row.nama)
    if (score > bestScore) {
      bestScore = score
      best = row
    }
  }
  return best
}

/** Satu grup tampilan SP = unit Eselon I + kode/nama resmi (gabung duplikat impor / banyak ss_id). */
export function canonicalSpGroupKey(
  item: Record<string, unknown>,
  unitEselon1?: string | null,
): string {
  const unit = String(unitEselon1 ?? item.unit_kerja ?? item.unitKerjaNama ?? '').trim() || '_'
  const nama = String(item.sasaran_program_text ?? item.nama_sp ?? item.sasaranText ?? '').trim()

  const localKode = localSpKodeForUnitSasaran(unit, nama)
  if (localKode) return `${unit}::${localKode}`

  const catalog = spCatalogForUnit(unit)
  if (catalog.length) {
    const slug = normName(nama).slice(0, 96)
    return slug ? `${unit}::nama:${slug}` : `${unit}::sp:${Number(item.id ?? 0)}`
  }

  const official = resolveOfficialSp(nama)
  const kode =
    official?.kode ||
    (() => {
      const r = resolveSasaranKodeFromRow('SP', item)
      return r !== '—' ? r : ''
    })()
  if (kode) return `${unit}::${kode}`
  const slug = normName(nama).slice(0, 96)
  return slug ? `${unit}::nama:${slug}` : `${unit}::sp:${Number(item.id ?? 0)}`
}

/** Kode SP resmi (SP.01 … SP.06) dari kunci grup tampilan `unit::SP.nn`. */
export function officialSpKodeFromGroupKey(groupKey: string): string {
  const part = groupKey.split('::')[1] ?? ''
  const seq = parseSasaranSequenceFromKode('SP', part)
  return seq != null ? formatSasaranKode('SP', seq) : ''
}

export function officialSpTitleFromGroupKey(groupKey: string): string {
  const [unit, part] = groupKey.split('::')
  if (!part || !parseSasaranSequenceFromKode('SP', part)) return ''
  const fromUnit = officialSpNamaForUnitKode(unit, part)
  if (fromUnit) return fromUnit
  const hit = OFFICIAL_SP.find((o) => o.kode.toUpperCase() === part.toUpperCase())
  return hit?.nama ?? ''
}

export function spGroupSortIndexFromKey(groupKey: string): number {
  const part = groupKey.split('::')[1] ?? ''
  const seq = parseSasaranSequenceFromKode('SP', part)
  return seq ?? 99
}
