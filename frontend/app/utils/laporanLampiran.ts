export type LampiranFileRef = { name: string; url: string }

export function isLampiranImage(file: LampiranFileRef): boolean {
  const n = file.name.toLowerCase()
  return /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(n) || file.url.startsWith('data:image/')
}

export function isLampiranPdf(file: LampiranFileRef): boolean {
  const n = file.name.toLowerCase()
  return n.endsWith('.pdf') || file.url.startsWith('data:application/pdf')
}

/** Judul tampilan formal dari nama berkas (tanpa ekstensi, kapitalisasi sederhana). */
export function lampiranJudulFormal(name: string): string {
  const base = name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim()
  if (!base) return name.trim() || 'Lampiran'
  return base.replace(/\b\w/g, (c) => c.toUpperCase())
}

export const LAMPIRAN_MAX_BYTES = 5 * 1024 * 1024