export interface BeritaItem {
  id: number
  judul: string
  ringkasan: string | null
  isi: string | null
  gambarUrl: string | null
  tag: string | null
  tanggalTerbit: string | null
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
