/** URL cover dari unggah server atau link eksternal — siap dipakai di `<img src>`. */
export function beritaGambarSrc(url: string | null | undefined): string {
  const t = (url || '').trim()
  return t
}

export interface BeritaItem {
  id: number
  judul: string
  ringkasan: string | null
  isi: string | null
  gambarUrl: string | null
  tag: string | null
  tanggalTerbit: string | null
  /** "HH:mm" atau "HH:mm:ss" dari API */
  waktuTerbit: string | null
  linkEksternal: string | null
}

export function splitTags(tag: string | null | undefined): string[] {
  return (tag || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

function parseIso(iso: string | null | undefined): Date | null {
  if (!iso) return null
  const d = new Date(`${iso}T00:00:00`)
  return Number.isNaN(d.getTime()) ? null : d
}

function intlLocale(locale: string) {
  return locale === 'en' ? 'en-GB' : 'id-ID'
}

/** "15 Desember 2026" */
export function formatTanggalLengkap(iso: string | null | undefined, locale = 'id') {
  const d = parseIso(iso)
  return d ? d.toLocaleDateString(intlLocale(locale), { day: 'numeric', month: 'long', year: 'numeric' }) : ''
}

/** "14:05" dari "14:05:00" atau input HH:mm */
export function formatJamTerbit(waktu: string | null | undefined, locale = 'id') {
  const t = (waktu || '').trim()
  if (!t) return ''
  const match = /^(\d{1,2}):(\d{2})/.exec(t)
  if (!match) return ''
  const h = Number(match[1])
  const m = Number(match[2])
  if (Number.isNaN(h) || Number.isNaN(m)) return ''
  if (locale === 'en') {
    const period = h >= 12 ? 'PM' : 'AM'
    const h12 = h % 12 || 12
    return `${h12}:${String(m).padStart(2, '0')} ${period}`
  }
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

/** "22 Desember 2026, 14:05" */
export function formatTanggalWaktuBerita(
  iso: string | null | undefined,
  waktu: string | null | undefined,
  locale = 'id',
) {
  const datePart = formatTanggalLengkap(iso, locale)
  const timePart = formatJamTerbit(waktu, locale)
  if (!datePart) return timePart
  if (!timePart) return datePart
  return `${datePart}, ${timePart}`
}

/** "15" */
export function dayOf(iso: string | null | undefined) {
  const d = parseIso(iso)
  return d ? String(d.getDate()).padStart(2, '0') : ''
}

/** "DESEMBER" */
export function monthLongUpper(iso: string | null | undefined, locale = 'id') {
  const d = parseIso(iso)
  return d ? d.toLocaleDateString(intlLocale(locale), { month: 'long' }).toUpperCase() : ''
}
