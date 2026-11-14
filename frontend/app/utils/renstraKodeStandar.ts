
export type RenstraSasaranLevel = 'SS' | 'SP' | 'SK'

function pad2(n: number): string {
  const v = Math.max(1, Math.floor(Math.abs(n)))
  return String(v).padStart(2, '0')
}

export function formatVisiKode(sequence: number): string {
  return `V.${pad2(sequence)}`
}

export function formatMisiKode(visiSequence: number, misiSequence: number): string {
  return `V.${pad2(visiSequence)}.${pad2(misiSequence)}`
}

export function formatTujuanKode(sequence: number): string {
  return `T.${pad2(sequence)}`
}

export function formatSasaranKode(level: RenstraSasaranLevel, sequence: number): string {
  return `${level}.${pad2(sequence)}`
}

export function formatSasaranIndikatorKode(
  level: RenstraSasaranLevel,
  sasaranSequence: number,
  indikatorSequence: number,
): string {
  return `${level}.${pad2(sasaranSequence)}.${pad2(indikatorSequence)}`
}

const SASARAN_ONLY = /^(SS|SP|SK)\.(\d+)$/i
const SASARAN_IND = /^(SS|SP|SK)\.(\d+)\.(\d+)$/i

export function parseSasaranSequenceFromKode(
  level: RenstraSasaranLevel,
  kode: string | null | undefined,
): number | null {
  const raw = String(kode ?? '').trim()
  if (!raw) return null
  const ind = raw.match(SASARAN_IND)
  if (ind && ind[1].toUpperCase() === level) return Number(ind[2])
  const only = raw.match(SASARAN_ONLY)
  if (only && only[1].toUpperCase() === level) return Number(only[2])
  const legacy = new RegExp(`^${level}[.\\-](\\d+)$`, 'i').exec(raw)
  if (legacy) return Number(legacy[1])
  return null
}

export function parseVisiSequenceFromKode(kode: string | null | undefined): number | null {
  const raw = String(kode ?? '').trim()
  const dot = /^V\.(\d+)$/i.exec(raw)
  if (dot) return Number(dot[1])
  const leg = /^V-(\d+)$/i.exec(raw)
  return leg ? Number(leg[1]) : null
}

export function parseTujuanSequenceFromKode(kode: string | null | undefined): number | null {
  const raw = String(kode ?? '').trim()
  const dot = /^T\.(\d+)$/i.exec(raw)
  if (dot) return Number(dot[1])
  const leg = /^T-(\d+)$/i.exec(raw)
  return leg ? Number(leg[1]) : null
}

/** Normalisasi kode sasaran (SS/SP/SK) ke bentuk SS.01 */
export function normalizeSasaranKode(
  level: RenstraSasaranLevel,
  raw: string | null | undefined,
  fallbackOrder?: number | null,
): string {
  const seq = parseSasaranSequenceFromKode(level, raw)
  if (seq != null) return formatSasaranKode(level, seq)
  if (fallbackOrder != null && fallbackOrder > 0) return formatSasaranKode(level, fallbackOrder)
  const k = String(raw ?? '').trim().replace(/^EXCEL-/i, '')
  if (!k || /^SP-BRIDGE-/i.test(k)) return ''
  const tail = k.split(/[.]/).pop() || ''
  if (/^[a-f0-9]{6,}$/i.test(tail)) {
    if (fallbackOrder != null && fallbackOrder > 0) return formatSasaranKode(level, fallbackOrder)
    return ''
  }
  return k
}

/** Normalisasi kode indikator hierarkis SS.01.02 */
export function normalizeSasaranIndikatorKode(
  level: RenstraSasaranLevel,
  raw: string | null | undefined,
  sasaranKode: string,
  urutFallback: number,
): string {
  const rawS = String(raw ?? '').trim().replace(/^EXCEL-/i, '')
  const hierarchical = rawS.match(SASARAN_IND)
  const sasaranSeq = parseSasaranSequenceFromKode(level, sasaranKode)
  if (hierarchical && hierarchical[1].toUpperCase() === level) {
    const dbSasaranSeq = Number(hierarchical[2])
    const indSeq = Number(hierarchical[3])
    if (sasaranSeq != null && dbSasaranSeq === sasaranSeq) {
      return formatSasaranIndikatorKode(level, sasaranSeq, indSeq)
    }
    if (sasaranSeq != null) {
      return formatSasaranIndikatorKode(level, sasaranSeq, indSeq)
    }
    return formatSasaranIndikatorKode(level, dbSasaranSeq, indSeq)
  }
  if (sasaranSeq != null) {
    const subMatch = rawS.match(/\.(\d+)$/)
    const sub = subMatch ? Number(subMatch[1]) : urutFallback
    return formatSasaranIndikatorKode(level, sasaranSeq, sub)
  }
  return formatSasaranIndikatorKode(level, 1, Math.max(1, urutFallback))
}

export function normalizeVisiKode(raw: string | null | undefined, fallbackSeq: number): string {
  const seq = parseVisiSequenceFromKode(raw) ?? fallbackSeq
  return formatVisiKode(seq)
}

export function normalizeMisiKode(
  visiSeq: number,
  misiSeq: number,
  raw?: string | null,
): string {
  if (raw) {
    const m = String(raw).trim().match(/^V[.\-](\d+)\.(\d+)$/i)
    if (m) return formatMisiKode(Number(m[1]), Number(m[2]))
  }
  return formatMisiKode(visiSeq, misiSeq)
}

export function normalizeTujuanKode(raw: string | null | undefined, fallbackSeq: number): string {
  const seq = parseTujuanSequenceFromKode(raw) ?? fallbackSeq
  return formatTujuanKode(seq)
}

/** Kode untuk tampilan UI — selalu titik (V.01, SS.01.02), terima legacy strip. */
export function formatKodeTampilan(kode: string | null | undefined): string {
  const raw = String(kode ?? '').trim()
  if (!raw || raw === '—') return raw || '—'

  const misi = /^V[.\-](\d+)\.(\d+)$/i.exec(raw)
  if (misi) return formatMisiKode(Number(misi[1]), Number(misi[2]))

  const visiSeq = parseVisiSequenceFromKode(raw)
  if (visiSeq != null && /^V[.\-]/i.test(raw)) return formatVisiKode(visiSeq)

  const tujuanSeq = parseTujuanSequenceFromKode(raw)
  if (tujuanSeq != null && /^T[.\-]/i.test(raw)) return formatTujuanKode(tujuanSeq)

  for (const level of ['SS', 'SP', 'SK'] as RenstraSasaranLevel[]) {
    if (!new RegExp(`^${level}[.\\-]`, 'i').test(raw)) continue
    const ind = raw.match(new RegExp(`^${level}[.\\-](\\d+)\\.(\\d+)$`, 'i'))
    if (ind) return formatSasaranIndikatorKode(level, Number(ind[1]), Number(ind[2]))
    const seq = parseSasaranSequenceFromKode(level, raw)
    if (seq != null) return formatSasaranKode(level, seq)
  }

  const legacyIk = /^(IKSS|IKSP|IKSK)[-]?(\d+)$/i.exec(raw)
  if (legacyIk) {
    const level = legacyIk[1].slice(2).toUpperCase() as RenstraSasaranLevel
    return formatSasaranIndikatorKode(level, 1, Number(legacyIk[2]))
  }

  return raw
}
