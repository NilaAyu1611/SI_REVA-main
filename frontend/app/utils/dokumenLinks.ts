/** Ekstrak ID file Google Drive dari berbagai format URL. */
export function extractGoogleDriveFileId(url: string): string | null {
  const t = url.trim()
  const patterns = [
    /\/file\/d\/([a-zA-Z0-9_-]+)/,
    /[?&]id=([a-zA-Z0-9_-]+)/,
    /\/open\?id=([a-zA-Z0-9_-]+)/,
  ]
  for (const re of patterns) {
    const m = re.exec(t)
    if (m?.[1]) return m[1]
  }
  return null
}

export function isGoogleDriveUrl(url: string): boolean {
  return /drive\.google\.com/i.test(url.trim())
}

/** URL untuk embed pratinjau (Google Drive) atau link langsung (PDF, dll.). */
export function dokumenPreviewUrl(linkUrl: string | null | undefined): string | null {
  const raw = (linkUrl || '').trim()
  if (!raw) return null
  const driveId = extractGoogleDriveFileId(raw)
  if (driveId) return `https://drive.google.com/file/d/${driveId}/preview`
  if (/\.(pdf|png|jpe?g|webp)(\?|$)/i.test(raw)) return raw
  return raw
}

/** URL unduh — Google Drive pakai export; selain itu link asli. */
export function dokumenDownloadUrl(linkUrl: string | null | undefined): string | null {
  const raw = (linkUrl || '').trim()
  if (!raw) return null
  const driveId = extractGoogleDriveFileId(raw)
  if (driveId) return `https://drive.google.com/uc?export=download&id=${driveId}`
  return raw
}

export function dokumenDisplayYear(doc: {
  tahun?: string | null
  tanggalTerbit?: string | null
}): string {
  if (doc.tahun?.trim()) return doc.tahun.trim()
  const iso = doc.tanggalTerbit?.trim()
  if (!iso) return ''
  const y = iso.slice(0, 4)
  return /^\d{4}$/.test(y) ? y : ''
}

/** Tanggal efektif untuk urutan (tanggal terbit, atau akhir tahun dari kolom tahun). */
export function dokumenSortInstant(
  doc: { tanggalTerbit?: string | null; tahun?: string | null },
): number {
  const iso = doc.tanggalTerbit?.trim()
  if (iso) {
    const t = new Date(`${iso}T12:00:00`).getTime()
    if (!Number.isNaN(t)) return t
  }
  const y = Number(doc.tahun?.trim())
  if (Number.isFinite(y) && y > 0) return new Date(`${y}-12-31T12:00:00`).getTime()
  return 0
}

export function sortDokumenNewestFirst<T extends { id: number; tanggalTerbit?: string | null; tahun?: string | null }>(
  list: T[],
): T[] {
  return list.slice().sort((a, b) => {
    const tb = dokumenSortInstant(b)
    const ta = dokumenSortInstant(a)
    if (tb !== ta) return tb - ta
    return b.id - a.id
  })
}