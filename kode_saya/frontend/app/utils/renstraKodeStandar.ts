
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

/** Akses grup regex aman untuk strict / noUncheckedIndexedAccess (TS2532). */
function matchGroup(match: RegExpMatchArray | null, index: number): string | undefined {
  if (match == null) return undefined
  const g = match[index]
  return typeof g === 'string' ? g : undefined
}

export function parseSasaranSequenceFromKode(
  level: RenstraSasaranLevel,
  kode: string | null | undefined,
): number | null {
  const raw = String(kode ?? '').trim()
  if (!raw) return null
  const ind = raw.match(SASARAN_IND)
  const indLvl = matchGroup(ind, 1)
  const indSasaran = matchGroup(ind, 2)
  if (indLvl?.toUpperCase() === level && indSasaran != null) return Number(indSasaran)
  const only = raw.match(SASARAN_ONLY)
  const onlyLvl = matchGroup(only, 1)
  const onlySasaran = matchGroup(only, 2)
  if (onlyLvl?.toUpperCase() === level && onlySasaran != null) return Number(onlySasaran)
  const legacy = new RegExp(`^${level}[.\\-](\\d+)$`, 'i').exec(raw)
  const legacySeq = matchGroup(legacy, 1)
  if (legacySeq != null) return Number(legacySeq)
  return null
}

export function parseVisiSequenceFromKode(kode: string | null | undefined): number | null {
  const raw = String(kode ?? '').trim()
  const dot = /^V\.(\d+)$/i.exec(raw)
  const dotSeq = matchGroup(dot, 1)
  if (dotSeq != null) return Number(dotSeq)
  const leg = /^V-(\d+)$/i.exec(raw)
  const legSeq = matchGroup(leg, 1)
  return legSeq != null ? Number(legSeq) : null
}

export function parseTujuanSequenceFromKode(kode: string | null | undefined): number | null {
  const raw = String(kode ?? '').trim()
  const dot = /^T\.(\d+)$/i.exec(raw)
  const tDotSeq = matchGroup(dot, 1)
  if (tDotSeq != null) return Number(tDotSeq)
  const leg = /^T-(\d+)$/i.exec(raw)
  const tLegSeq = matchGroup(leg, 1)
  return tLegSeq != null ? Number(tLegSeq) : null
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
  const hLvl = matchGroup(hierarchical, 1)
  const hSasaran = matchGroup(hierarchical, 2)
  const hInd = matchGroup(hierarchical, 3)
  if (hLvl?.toUpperCase() === level && hSasaran != null && hInd != null) {
    const dbSasaranSeq = Number(hSasaran)
    const indSeq = Number(hInd)
    if (sasaranSeq != null && dbSasaranSeq === sasaranSeq) {
      return formatSasaranIndikatorKode(level, sasaranSeq, indSeq)
    }
    return formatSasaranIndikatorKode(level, dbSasaranSeq, indSeq)
  }
  if (sasaranSeq != null) {
    const subMatch = rawS.match(/\.(\d+)$/)
    const subSeq = matchGroup(subMatch, 1)
    const sub = subSeq != null ? Number(subSeq) : urutFallback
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
    const v = matchGroup(m, 1)
    const mi = matchGroup(m, 2)
    if (v != null && mi != null) return formatMisiKode(Number(v), Number(mi))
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
  const misiV = matchGroup(misi, 1)
  const misiM = matchGroup(misi, 2)
  if (misiV != null && misiM != null) return formatMisiKode(Number(misiV), Number(misiM))

  const visiSeq = parseVisiSequenceFromKode(raw)
  if (visiSeq != null && /^V[.\-]/i.test(raw)) return formatVisiKode(visiSeq)

  const tujuanSeq = parseTujuanSequenceFromKode(raw)
  if (tujuanSeq != null && /^T[.\-]/i.test(raw)) return formatTujuanKode(tujuanSeq)

  for (const level of ['SS', 'SP', 'SK'] as RenstraSasaranLevel[]) {
    if (!new RegExp(`^${level}[.\\-]`, 'i').test(raw)) continue
    const ind = raw.match(new RegExp(`^${level}[.\\-](\\d+)\\.(\\d+)$`, 'i'))
    const indS = matchGroup(ind, 1)
    const indI = matchGroup(ind, 2)
    if (indS != null && indI != null) {
      return formatSasaranIndikatorKode(level, Number(indS), Number(indI))
    }
    const seq = parseSasaranSequenceFromKode(level, raw)
    if (seq != null) return formatSasaranKode(level, seq)
  }

  const legacyIk = /^(IKSS|IKSP|IKSK)[-]?(\d+)$/i.exec(raw)
  const ikPrefix = matchGroup(legacyIk, 1)
  const ikSeq = matchGroup(legacyIk, 2)
  if (ikPrefix && ikSeq != null) {
    const level = ikPrefix.slice(2).toUpperCase() as RenstraSasaranLevel
    return formatSasaranIndikatorKode(level, 1, Number(ikSeq))
  }

  return raw
}
