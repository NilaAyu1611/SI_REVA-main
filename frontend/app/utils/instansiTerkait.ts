/** Ambil teks instansi terkait dari baris API (snake atau camel). */
export function pickInstansiTerkait(row: Record<string, unknown> | null | undefined): string {
  if (!row) return ''
  const raw =
    row.instansi_terkait ??
    row.instansiTerkait ??
    row.indikatorInstansiTerkait ??
    row.indikator_instansi_terkait
  return raw == null ? '' : String(raw).trim()
}

/** Pecah daftar instansi (koma / titik koma / baris baru). */
export function parseInstansiTerkaitParts(text: string | null | undefined): string[] {
  const src = String(text ?? '').trim()
  if (!src) return []
  const parts = src.split(/[,;\n]+/).map((p) => p.trim()).filter(Boolean)
  const seen = new Set<string>()
  const out: string[] = []
  for (const p of parts) {
    const key = p.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    out.push(p)
  }
  return out
}

export type InstansiCrossCuttingEntry = {
  label: string
  sasaranCount: number
}

export type InstansiCrossCuttingLink = {
  level: 'strategis' | 'program'
  indikatorNama: string
  sasaranNama: string
  /** Satuan kerja / pengampu sasaran di pohon LAN. */
  unitKerja: string
}

export type InstansiCrossCuttingDetail = InstansiCrossCuttingEntry & {
  norm: string
  links: InstansiCrossCuttingLink[]
}

export type CrossCuttingSourceNode = {
  nodeKey: string
  instansiTerkait?: string
  indikatorNama: string
  sasaranNama: string
  unitKerja?: string
  level: 'strategis' | 'program'
}

/**
 * Instansi yang muncul di lebih dari satu sasaran (SS/SP) dalam pohon yang sama — indikasi cross-cutting.
 */
export function listCrossCuttingInstansi(
  nodes: { nodeKey: string; instansiTerkait?: string }[],
): InstansiCrossCuttingEntry[] {
  return listCrossCuttingWithLinks(
    nodes.map((n) => ({
      ...n,
      indikatorNama: '',
      sasaranNama: '',
      level: 'strategis' as const,
    })),
  ).map(({ label, sasaranCount }) => ({ label, sasaranCount }))
}

/** Cross-cutting beserta daftar sasaran / indikator yang terhubung per instansi. */
export function listCrossCuttingWithLinks(nodes: CrossCuttingSourceNode[]): InstansiCrossCuttingDetail[] {
  const byNorm = new Map<
    string,
    { label: string; keys: Set<string>; links: InstansiCrossCuttingLink[] }
  >()
  for (const node of nodes) {
    const parts = parseInstansiTerkaitParts(node.instansiTerkait)
    for (const part of parts) {
      const norm = part.toLowerCase()
      let bucket = byNorm.get(norm)
      if (!bucket) {
        bucket = { label: part, keys: new Set(), links: [] }
        byNorm.set(norm, bucket)
      }
      bucket.keys.add(node.nodeKey)
      const link: InstansiCrossCuttingLink = {
        level: node.level,
        indikatorNama: node.indikatorNama || '—',
        sasaranNama: node.sasaranNama || '—',
        unitKerja: String(node.unitKerja ?? '').trim() || '—',
      }
      const dup = bucket.links.some(
        (l) =>
          l.level === link.level &&
          l.indikatorNama === link.indikatorNama &&
          l.sasaranNama === link.sasaranNama &&
          l.unitKerja === link.unitKerja,
      )
      if (!dup) bucket.links.push(link)
    }
  }
  return [...byNorm.values()]
    .filter((b) => b.keys.size >= 2)
    .map((b) => ({
      norm: b.label.toLowerCase(),
      label: b.label,
      sasaranCount: b.keys.size,
      links: b.links.sort(
        (a, c) =>
          a.unitKerja.localeCompare(c.unitKerja, 'id') ||
          a.sasaranNama.localeCompare(c.sasaranNama, 'id') ||
          a.indikatorNama.localeCompare(c.indikatorNama, 'id'),
      ),
    }))
    .sort((a, b) => b.sasaranCount - a.sasaranCount || a.label.localeCompare(b.label, 'id'))
}