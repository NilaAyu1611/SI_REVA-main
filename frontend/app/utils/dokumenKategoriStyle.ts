export type DokumenKategoriWarna =
  | 'indigo'
  | 'emerald'
  | 'amber'
  | 'violet'
  | 'rose'
  | 'blue'
  | 'slate'
  | 'cyan'
  | 'orange'

/** Semua warna badge — satu baris menggulir di UI. */
export const DOKUMEN_KATEGORI_PALETTE: DokumenKategoriWarna[] = [
  'indigo',
  'emerald',
  'amber',
  'orange',
  'blue',
  'cyan',
  'violet',
  'rose',
  'slate',
]

const PALETTE_SET = new Set<string>(DOKUMEN_KATEGORI_PALETTE)

/** Warna tersimpan di DB yang masih valid untuk palet. */
export function normalizeDokumenKategoriWarna(warna?: string | null): DokumenKategoriWarna {
  const k = String(warna ?? '').toLowerCase()
  if (PALETTE_SET.has(k)) return k as DokumenKategoriWarna
  return 'slate'
}

/** Saran warna untuk kategori baru: hindari duplikat jika masih ada opsi kosong. */
export function suggestDokumenKategoriWarna(usedWarna: string[]): DokumenKategoriWarna {
  const used = new Set(usedWarna.map((w) => w.toLowerCase()))
  for (const c of DOKUMEN_KATEGORI_PALETTE) {
    if (!used.has(c)) return c
  }
  return DOKUMEN_KATEGORI_PALETTE[used.size % DOKUMEN_KATEGORI_PALETTE.length]!
}

const BADGE: Record<string, string> = {
  indigo: 'bg-indigo-100 text-indigo-700',
  emerald: 'bg-emerald-100 text-emerald-700',
  amber: 'bg-amber-100 text-amber-700',
  violet: 'bg-violet-100 text-violet-700',
  rose: 'bg-rose-100 text-rose-700',
  blue: 'bg-blue-100 text-blue-700',
  slate: 'bg-slate-100 text-slate-700',
  cyan: 'bg-cyan-100 text-cyan-700',
  orange: 'bg-orange-100 text-orange-700',
}

/** Lingkaran warna di palet (background solid). */
export const DOKUMEN_KATEGORI_SWATCH_BG: Record<DokumenKategoriWarna, string> = {
  indigo: 'bg-indigo-500',
  emerald: 'bg-emerald-500',
  amber: 'bg-amber-500',
  violet: 'bg-violet-500',
  rose: 'bg-rose-500',
  blue: 'bg-blue-500',
  slate: 'bg-slate-400',
  cyan: 'bg-cyan-500',
  orange: 'bg-orange-500',
}

export function dokumenKategoriBadgeClass(warna?: string | null): string {
  const key = String(warna ?? 'slate').toLowerCase()
  return BADGE[key] ?? BADGE.slate
}