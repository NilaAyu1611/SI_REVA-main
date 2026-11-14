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

export const PEMANTAUAN_ANALISIS_TW4_COUNT = PEMANTAUAN_ANALISIS_TW4_LABELS.length

export function emptyAnalisisTw4Payload(): string[] {
  return Array.from({ length: PEMANTAUAN_ANALISIS_TW4_COUNT }, () => '')
}