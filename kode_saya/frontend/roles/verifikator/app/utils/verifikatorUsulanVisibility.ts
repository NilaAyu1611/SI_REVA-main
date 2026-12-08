import type { PkUsulanStatus } from '@/utils/kinerjaTargetDisplay'
import type { VerifikatorPreviewUnitRow } from '@/utils/verifikatorLevelPreviewRows'
import type { VerifikatorPkQueueRow } from '@/utils/verifikatorPkQueue'

/** Sudah ada usulan PK di unit (bukan baris master «belum diusulkan»). */
export function pkUsulanPastEmpty(status?: PkUsulanStatus | null): boolean {
  return !!status && status !== 'empty'
}

export function verifikatorPreviewRowHasUsulan(row: VerifikatorPreviewUnitRow): boolean {
  return pkUsulanPastEmpty(row.pkStatus)
}

export function verifikatorPkQueueRowHasUsulan(row: VerifikatorPkQueueRow): boolean {
  return pkUsulanPastEmpty(row.status)
}
