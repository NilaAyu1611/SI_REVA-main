/** Kode indikator kinerja Renstra LAN — hierarkis SS.01.01, SP.01.01, SK.01.01 (+ legacy IKSS). */

import {
  formatSasaranIndikatorKode,
  formatSasaranKode,
  normalizeSasaranIndikatorKode,
  parseSasaranSequenceFromKode,
  type RenstraSasaranLevel,
} from '@/utils/renstraKodeStandar'

export type RenstraIndikatorLevel = 'SS' | 'SP' | 'SK'

/** @deprecated legacy strip; gunakan formatSasaranIndikatorKode + parent sasaran. */
export function formatRenstraIndikatorKode(
  level: RenstraIndikatorLevel,
  urut: number,
  sasaranSequence = 1,
): string {
  const n = Math.max(1, Math.floor(urut))
  return formatSasaranIndikatorKode(level, Math.max(1, sasaranSequence), n)
}

export function parseSsSasaranSequence(kodeSs: string | null | undefined): number | null {
  return parseSasaranSequenceFromKode('SS', kodeSs)
}

export function parseSpSasaranSequence(kodeSp: string | null | undefined): number | null {
  return parseSasaranSequenceFromKode('SP', kodeSp)
}

export function parseSkSasaranSequence(kodeSk: string | null | undefined): number | null {
  return parseSasaranSequenceFromKode('SK', kodeSk)
}

export function displaySsIndikatorKode(
  ssKode: string,
  dbKode: string | null | undefined,
  urutDalamSasaran: number,
): string {
  return normalizeSasaranIndikatorKode('SS', dbKode, ssKode, urutDalamSasaran)
}

export function displaySpIndikatorKode(
  spKode: string,
  dbKode: string | null | undefined,
  urutDalamSasaran: number,
): string {
  return normalizeSasaranIndikatorKode('SP', dbKode, spKode, urutDalamSasaran)
}


export function displaySkIndikatorKode(
  skKode: string,
  dbKode: string | null | undefined,
  urutDalamSasaran: number,
): string {
  return normalizeSasaranIndikatorKode('SK', dbKode, skKode, urutDalamSasaran)
}

/** Tampilkan kode resmi; urut = posisi indikator di dalam satu sasaran (1…n). */
export function displayRenstraIndikatorKode(
  level: RenstraIndikatorLevel,
  dbKode: string | null | undefined,
  urutDalamSasaran: number,
  parentKode?: string | null,
): string {
  const raw = String(dbKode || '')
    .trim()
    .replace(/^EXCEL-/i, '')
  if (level === 'SS' && parentKode) {
    return displaySsIndikatorKode(parentKode, raw || dbKode, urutDalamSasaran)
  }
  if (level === 'SP' && parentKode) {
    return displaySpIndikatorKode(parentKode, raw || dbKode, urutDalamSasaran)
  }
  if (level === 'SK' && parentKode) {
    return displaySkIndikatorKode(parentKode, raw || dbKode, urutDalamSasaran)
  }
  const sasaranSeq = 1
  if (raw.match(/^(SS|SP|SK)[.\-]\d+\.\d+$/i)) {
    return normalizeSasaranIndikatorKode(level, raw, formatSasaranKode(level, sasaranSeq), urutDalamSasaran)
  }
  const seq = parseLegacyIndikatorSeq(level, raw)
  if (seq != null) return formatSasaranIndikatorKode(level, sasaranSeq, seq)
  return formatSasaranIndikatorKode(level, sasaranSeq, Math.max(1, urutDalamSasaran))
}

function parseLegacyIndikatorSeq(level: RenstraIndikatorLevel, raw: string): number | null {
  if (level === 'SS') return parseIkssSequenceFromDbKode(raw)
  if (level === 'SP') return parseIkspSequenceFromDbKode(raw)
  return parseIkskSequenceFromDbKode(raw)
}

export function parseIkssSequenceFromDbKode(kode: string | null | undefined): number | null {
  const raw = String(kode ?? '').trim()
  const hierarchical = raw.match(/^SS[.\-](\d+)\.(\d+)$/i)
  if (hierarchical) return Number(hierarchical[2])
  const legacy = raw.match(/^IKSS-?(\d+)$/i)
  return legacy ? Number(legacy[1]) : null
}

/** Urutan angka indikator dari kode (API / form) — alias untuk master SS. */
export function ikssKodeToNumber(kode: string | null | undefined): number | null {
  return parseIkssSequenceFromDbKode(kode)
}

export function parseIkspSequenceFromDbKode(kode: string | null | undefined): number | null {
  const raw = String(kode ?? '').trim()
  const hierarchical = raw.match(/^SP[.\-](\d+)\.(\d+)$/i)
  if (hierarchical) return Number(hierarchical[2])
  const legacy = raw.match(/^IKSP-?(\d+)$/i)
  return legacy ? Number(legacy[1]) : null
}

export function normalizeIkssKodeInput(kode: string): string {
  const t = kode.trim()
  const h = t.match(/^SS[.\-](\d+)\.(\d+)$/i)
  if (h) return formatSasaranIndikatorKode('SS', Number(h[1]), Number(h[2]))
  const legacy = t.match(/^IKSS-?(\d+)$/i)
  if (legacy) return formatSasaranIndikatorKode('SS', 1, Number(legacy[1]))
  return t.toUpperCase()
}

export function normalizeIkspKodeInput(kode: string): string {
  const t = kode.trim()
  const h = t.match(/^SP[.\-](\d+)\.(\d+)$/i)
  if (h) return formatSasaranIndikatorKode('SP', Number(h[1]), Number(h[2]))
  const legacy = t.match(/^IKSP-?(\d+)$/i)
  if (legacy) return formatSasaranIndikatorKode('SP', 1, Number(legacy[1]))
  return t.toUpperCase()
}

export function normalizeIkskKodeInput(kode: string): string {
  const t = kode.trim()
  const h = t.match(/^SK[.\-](\d+)\.(\d+)$/i)
  if (h) return formatSasaranIndikatorKode('SK', Number(h[1]), Number(h[2]))
  const legacy = t.match(/^IKSK-?(\d+)$/i)
  if (legacy) return formatSasaranIndikatorKode('SK', 1, Number(legacy[1]))
  return t.toUpperCase()
}

export function parseIkskSequenceFromDbKode(kode: string | null | undefined): number | null {
  const raw = String(kode ?? '').trim()
  const hierarchical = raw.match(/^SK[.\-](\d+)\.(\d+)$/i)
  if (hierarchical) return Number(hierarchical[2])
  const legacy = raw.match(/^IKSK-?(\d+)$/i) || raw.match(/^IKK[-.]?(\d+)/i)
  return legacy ? Number(legacy[1]) : null
}
