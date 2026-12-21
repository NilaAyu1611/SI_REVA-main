/** Poin analisis laporan tahunan (TW IV) — urutan tetap. */
export const PEMANTAUAN_ANALISIS_TW4_LABELS: readonly string[] = [
  'Perbandingan antara target dan realisasi kinerja tahun ini',
  'Perbandingan antara realisasi kinerja tahun ini dengan capaian tahun-tahun sebelumnya',
  'Perbandingan realisasi kinerja dengan target jangka menengah dalam Renstra',
  'Perbandingan realisasi kinerja dengan standar nasional/internasional',
  'Analisis penyebab keberhasilan/kegagalan atau peningkatan/penurunan kinerja serta alternatif solusi yang telah dilakukan',
  'Analisis program/kegiatan yang menunjang keberhasilan ataupun kegagalan pencapaian target kinerja',
  'Analisis atas efisiensi penggunaan sumber daya (anggaran dan SDM)',
] as const

export const PEMANTAUAN_USULAN_TARGET_LABEL =
  'Usulan target tahun berikutnya'

export const PEMANTAUAN_RENCANA_TINDAK_LANJUT_LABEL = 'Rencana tindak lanjut'

export const PEMANTAUAN_ANALISIS_TW4_COUNT = PEMANTAUAN_ANALISIS_TW4_LABELS.length

/** Panjang minimal narasi laporan (analisa TW I–III & poin TW IV). */
export const PEMANTAUAN_LAPORAN_NARASI_MIN_CHARS = 100

/** Batas atas karakter (UI & validasi). */
export const PEMANTAUAN_LAPORAN_NARASI_MAX_CHARS = 5000

export const PEMANTAUAN_ANALISIS_TW4_MIN_CHARS = PEMANTAUAN_LAPORAN_NARASI_MIN_CHARS
export const PEMANTAUAN_ANALISIS_TW4_MAX_CHARS = PEMANTAUAN_LAPORAN_NARASI_MAX_CHARS

export function emptyAnalisisTw4Payload(): string[] {
  return Array.from({ length: PEMANTAUAN_ANALISIS_TW4_COUNT }, () => '')
}

export type PemantauanAnalisisTw4Validation =
  | { ok: true }
  | { ok: false; index: number; message: string }

/** Draft: kolom terisi harus ≥ min; kosong diperbolehkan. Ajukan: semua poin wajib ≥ min. */
export function validatePemantauanAnalisisTw4(
  rows: string[],
  mode: 'draft' | 'proposed',
): PemantauanAnalisisTw4Validation {
  const min = PEMANTAUAN_ANALISIS_TW4_MIN_CHARS
  const max = PEMANTAUAN_ANALISIS_TW4_MAX_CHARS
  for (let i = 0; i < PEMANTAUAN_ANALISIS_TW4_COUNT; i++) {
    const len = String(rows[i] ?? '').trim().length
    if (len > max) {
      return {
        ok: false,
        index: i,
        message: `Poin ${i + 1} melebihi ${max} karakter.`,
      }
    }
    if (mode === 'proposed') {
      if (len < min) {
        return {
          ok: false,
          index: i,
          message: `Poin ${i + 1} wajib minimal ${min} karakter (${PEMANTAUAN_ANALISIS_TW4_LABELS[i]}).`,
        }
      }
    } else if (len > 0 && len < min) {
      return {
        ok: false,
        index: i,
        message: `Poin ${i + 1} belum ${min} karakter — lengkapi atau kosongkan sebelum simpan draft.`,
      }
    }
  }
  return { ok: true }
}

/** Draft / ajukan untuk kolom rencana tindak lanjut (TW I–III & TW IV). */
export function validatePemantauanRencanaTindakLanjut(
  value: string,
  mode: 'draft' | 'proposed',
): PemantauanAnalisisTw4Validation {
  const min = PEMANTAUAN_LAPORAN_NARASI_MIN_CHARS
  const max = PEMANTAUAN_LAPORAN_NARASI_MAX_CHARS
  const label = PEMANTAUAN_RENCANA_TINDAK_LANJUT_LABEL
  const len = String(value ?? '').trim().length
  if (len > max) {
    return { ok: false, index: -1, message: `${label} melebihi ${max} karakter.` }
  }
  if (mode === 'proposed') {
    if (len < min) {
      return {
        ok: false,
        index: -1,
        message: `${label} wajib minimal ${min} karakter.`,
      }
    }
  } else if (len > 0 && len < min) {
    return {
      ok: false,
      index: -1,
      message: `${label} belum ${min} karakter — lengkapi atau kosongkan sebelum simpan draft.`,
    }
  }
  return { ok: true }
}

export type PemantauanAnalisaTriwulanFields = {
  analisaPencapaian: string
  analisaPermasalahan: string
  rencanaTindakLanjut: string
}

const ANALISA_TRIWULAN_META: ReadonlyArray<{ key: keyof PemantauanAnalisaTriwulanFields; label: string }> =
  [
    { key: 'analisaPencapaian', label: 'Analisa pencapaian' },
    { key: 'analisaPermasalahan', label: 'Analisa permasalahan' },
    { key: 'rencanaTindakLanjut', label: 'Rencana tindak lanjut' },
  ]

/** Draft: kolom terisi harus ≥ min; kosong diperbolehkan. Ajukan: ketiga kolom wajib ≥ min. */
export function validatePemantauanAnalisaTriwulan(
  fields: PemantauanAnalisaTriwulanFields,
  mode: 'draft' | 'proposed',
): PemantauanAnalisisTw4Validation {
  const min = PEMANTAUAN_LAPORAN_NARASI_MIN_CHARS
  const max = PEMANTAUAN_LAPORAN_NARASI_MAX_CHARS
  for (const { key, label } of ANALISA_TRIWULAN_META) {
    const len = String(fields[key] ?? '').trim().length
    if (len > max) {
      return { ok: false, index: -1, message: `${label} melebihi ${max} karakter.` }
    }
    if (mode === 'proposed') {
      if (len < min) {
        return {
          ok: false,
          index: -1,
          message: `${label} wajib minimal ${min} karakter.`,
        }
      }
    } else if (len > 0 && len < min) {
      return {
        ok: false,
        index: -1,
        message: `${label} belum ${min} karakter — lengkapi atau kosongkan sebelum simpan draft.`,
      }
    }
  }
  return { ok: true }
}