import type { KinerjaIntegrationLevel } from '@/utils/kinerjaIntegrationStore'

/** Kunci penyimpanan usulan PK lintas program/kegiatan — satu indikator per unit. */
export function pkUsulanStoreRecordId(
  level: KinerjaIntegrationLevel,
  recordId: number | string,
  unitKerjaId?: number | null,
): number | string {
  const uk = unitKerjaId != null && Number.isFinite(Number(unitKerjaId)) && Number(unitKerjaId) > 0
    ? Number(unitKerjaId)
    : null
  if (uk == null || (level !== 'program' && level !== 'kegiatan')) {
    return recordId
  }
  const base = Number(recordId)
  if (Number.isFinite(base) && base > 0) return `${base}@${uk}`
  return recordId
}

export function pkUsulanApiMatchKey(indikatorId: number, unitKerjaId: number): string {
  return `${indikatorId}@${unitKerjaId}`
}