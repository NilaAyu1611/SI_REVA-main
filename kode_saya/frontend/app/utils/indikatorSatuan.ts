/**
 * Satuan indikator master Renstra — hanya PRESENTASE atau NILAI.
 * Jika teks tidak mengandung kata persentase (dan variasinya), masuk NILAI.
 */

export function normalizeIndikatorKey(nama: string): string {
  return String(nama || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export type SatuanPresentaseNilai = 'PRESENTASE' | 'NILAI'

export function normalizeSatuanPresentaseNilai(
  namaIndikator: string,
  dbSatuan?: string | null,
): SatuanPresentaseNilai {
  const combined = `${dbSatuan || ''} ${namaIndikator || ''}`.toLowerCase()
  if (
    combined.includes('persentase')
    || combined.includes('prosentase')
    || combined.includes('percent')
    || combined.includes('%')
  ) {
    return 'PRESENTASE'
  }
  return 'NILAI'
}

/** @deprecated gunakan normalizeSatuanPresentaseNilai */
export function inferSatuanFromIndikatorNama(namaIndikator: string): string {
  return normalizeSatuanPresentaseNilai(namaIndikator, null)
}

export function displaySatuanIndikator(namaIndikator: string, dbSatuan?: string | null): string {
  return normalizeSatuanPresentaseNilai(namaIndikator, dbSatuan)
}

export const SATUAN_OPTIONS: SatuanPresentaseNilai[] = ['PRESENTASE', 'NILAI']
