/** Rencana tindak lanjut — beberapa entri, disimpan sebagai JSON array di kolom text. */

export const TINDAK_LANJUT_ITEM_MAX = 800
export const TINDAK_LANJUT_MIN_TOTAL = 100
export const TINDAK_LANJUT_MAX_ITEMS = 15

export function parseTindakLanjutItems(raw: string | null | undefined): string[] {
  if (raw == null || !String(raw).trim()) return ['']

  const text = String(raw).trim()
  if (text.startsWith('[')) {
    try {
      const parsed = JSON.parse(text) as unknown
      if (Array.isArray(parsed)) {
        const items = parsed.map((x) => String(x ?? '').trim()).filter((s) => s.length > 0)
        return items.length > 0 ? items : ['']
      }
    } catch {
      /* legacy plain text */
    }
  }

  return [text]
}

export function serializeTindakLanjutItems(items: string[]): string {
  const cleaned = items.map((s) => s.trim()).filter((s) => s.length > 0)
  if (cleaned.length === 0) return ''
  if (cleaned.length === 1) return cleaned[0]
  return JSON.stringify(cleaned)
}

export function tindakLanjutTotalLength(items: string[]): number {
  return items.map((s) => s.trim()).filter(Boolean).join('\n\n').length
}

export function isTindakLanjutValid(items: string[]): boolean {
  const cleaned = items.map((s) => s.trim()).filter(Boolean)
  if (cleaned.length === 0) return false
  if (cleaned.some((s) => s.length > TINDAK_LANJUT_ITEM_MAX)) return false
  const total = tindakLanjutTotalLength(items)
  return total >= TINDAK_LANJUT_MIN_TOTAL
}
