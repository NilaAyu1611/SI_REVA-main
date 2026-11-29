/** Petunjuk di bawah field baseline (unit perencanaan). */
export const PK_BASELINE_HINT_DEFAULT =
  'Terisi otomatis jika data tahun lalu sudah ada. Jika belum, isi manual beserta link kertas kerja/referensi, atau kosongkan jika belum ada data. Isi apa adanya sesuai satuan indikator (boleh koma atau titik), jangan dibagi atau dikonversi. Jangan isi tanda strip (-).'

/** Petunjuk di bawah nilai usulan target PK. */
export const PK_TARGET_VALUE_HINT =
  'Isi apa adanya sesuai satuan indikator (boleh koma atau titik), jangan dibagi atau dikonversi.'

/** URL referensi baseline dari API / baris preview (kolom baru + legacy). */
export function pkBaselineReferensiUrl(
  source?: {
    baselineReferensiUrl?: string | null
    baselineLinkReferensi?: string | null
  } | null,
): string {
  const primary = String(source?.baselineReferensiUrl ?? '').trim()
  if (primary) return primary
  return String(source?.baselineLinkReferensi ?? '').trim()
}

/** Angka valid di form (0 dianggap isi; "-" atau "abc" tidak). */
export function baselineFormFilled(value: unknown): boolean {
  return parseFormNumber(value) != null
}

/** Teks ada tapi bukan angka — untuk pesan error. */
export function baselineFormHasInvalidText(value: unknown): boolean {
  const s = String(value ?? '').trim()
  return s !== '' && parseFormNumber(value) == null
}

export function parseFormNumber(value: unknown): number | null {
  if (value == null) return null
  const s = String(value).trim().replace(/\s/g, '').replace(',', '.')
  if (s === '') return null
  const n = Number(s)
  return Number.isFinite(n) ? n : null
}

export type ResolvePkBaselineOpts = {
  /** Baseline yang sudah tersimpan (agar link tidak hilang saat simpan ulang). */
  storedBaselineNilai?: number | null
  storedBaselineLink?: string
}

/** Kosong → NULL ke API; baseline + link wajib berpasangan saat unit mengisi manual. */
export function resolvePkSubmitBaselineFields(
  formBaseline: unknown,
  formBaselineLink: string,
  acuanNilai: number | null,
  baselineTahun?: number | null,
  opts?: ResolvePkBaselineOpts,
): {
  baselineNilai: number | null
  baselineTahun: number | null
  baselineLinkReferensi: string
  baselineReferensiUrl: string
  manualEntry: boolean
} {
  const link = formBaselineLink.trim() || String(opts?.storedBaselineLink ?? '').trim()
  const y = baselineTahun ?? null

  if (baselineFormFilled(formBaseline)) {
    const n = parseFormNumber(formBaseline)
    return {
      baselineNilai: n,
      baselineTahun: y,
      baselineLinkReferensi: link,
      baselineReferensiUrl: link,
      manualEntry: true,
    }
  }

  const storedN = opts?.storedBaselineNilai
  if (storedN != null && Number.isFinite(storedN)) {
    return {
      baselineNilai: storedN,
      baselineTahun: y,
      baselineLinkReferensi: link,
      baselineReferensiUrl: link,
      manualEntry: true,
    }
  }

  if (acuanNilai != null && Number.isFinite(acuanNilai)) {
    return {
      baselineNilai: acuanNilai,
      baselineTahun: y,
      baselineLinkReferensi: link,
      baselineReferensiUrl: link,
      manualEntry: link !== '',
    }
  }

  return {
    baselineNilai: null,
    baselineTahun: null,
    baselineLinkReferensi: '',
    baselineReferensiUrl: '',
    manualEntry: false,
  }
}