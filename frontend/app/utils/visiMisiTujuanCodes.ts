import {
  formatMisiKode,
  formatTujuanKode,
  formatVisiKode,
  normalizeMisiKode,
  normalizeTujuanKode,
  normalizeVisiKode,
  parseVisiSequenceFromKode,
} from '@/utils/renstraKodeStandar'

export type VisiLike = { id: number; kode?: string | null }

export type MisiLike = { id: number; visiId?: number | null; kode?: string | null }

export function parseVisiSequence(kode?: string | null): number | null {
  return parseVisiSequenceFromKode(kode)
}

/** Kode visi urut dalam periode aktif (01, 02, …), bukan nomor global di database. */
export function buildVisiCodeMaps(visi: VisiLike[]) {
  const sorted = [...visi].sort((a, b) => a.id - b.id)
  const codeById = new Map<number, string>()
  sorted.forEach((v, index) => {
    codeById.set(v.id, formatVisiKode(index + 1))
  })
  return codeById
}

export function buildMisiCodeMaps(visi: VisiLike[], misi: MisiLike[]) {
  const visiCodeById = buildVisiCodeMaps(visi)
  const byVisi = new Map<number, MisiLike[]>()
  for (const m of misi) {
    const vid = m.visiId ?? 0
    if (!byVisi.has(vid)) byVisi.set(vid, [])
    byVisi.get(vid)!.push(m)
  }
  const codeById = new Map<number, string>()
  for (const [visiId, list] of byVisi) {
    const visiCode = visiCodeById.get(visiId) ?? formatVisiKode(visiId)
    const visiNum = parseVisiSequence(visiCode) ?? visiId
    list
      .sort((a, b) => a.id - b.id)
      .forEach((m, index) => {
        codeById.set(m.id, formatMisiKode(visiNum, index + 1))
      })
  }
  return codeById
}

export function nextMisiCodeForVisi(visi: VisiLike[], misi: MisiLike[], visiId: number): string | null {
  const visiCodeById = buildVisiCodeMaps(visi)
  const visiCode = visiCodeById.get(visiId)
  if (!visiCode) return null
  const visiNum = parseVisiSequence(visiCode)
  if (visiNum == null) return null

  const prefix = new RegExp(`^V[.\\-]0*${visiNum}\\.(\\d+)$`, 'i')
  let maxSuffix = 0
  for (const m of misi) {
    if (m.visiId !== visiId) continue
    const k = (m.kode || '').trim()
    const match = prefix.exec(k)
    if (match) maxSuffix = Math.max(maxSuffix, Number(match[1]))
  }
  const underVisi = misi.filter((m) => m.visiId === visiId).length
  const next = maxSuffix > 0 ? maxSuffix + 1 : Math.max(1, underVisi + 1)
  return formatMisiKode(visiNum, next)
}

export function buildTujuanCodeMaps(tujuan: { id: number; kode?: string | null }[]) {
  const sorted = [...tujuan].sort((a, b) => a.id - b.id)
  const codeById = new Map<number, string>()
  sorted.forEach((t, index) => {
    codeById.set(t.id, normalizeTujuanKode(t.kode, index + 1))
  })
  return codeById
}
