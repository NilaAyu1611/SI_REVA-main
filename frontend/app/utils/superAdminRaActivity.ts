import {
  rencanaAksiAnchorKind,
  rencanaAksiIndikatorKinerjaIdKegiatan,
  rencanaAksiIndikatorProgramId,
  rencanaAksiIndikatorStrategisId,
  type RawRencanaAksiRow,
} from '@/utils/masterRencanaAksiRows'
import type { RaPlanningLevel } from '@/utils/raPaketUsulanApi'

export function adminRaActivityMatchesScope(
  activity: RawRencanaAksiRow,
  scope: { level: RaPlanningLevel; indicatorId: number; unitId: number; year: number },
): boolean {
  if (rencanaAksiAnchorKind(activity) !== scope.level) return false
  const indicator = scope.level === 'strategis'
    ? rencanaAksiIndikatorStrategisId(activity)
    : scope.level === 'program'
      ? rencanaAksiIndikatorProgramId(activity)
      : rencanaAksiIndikatorKinerjaIdKegiatan(activity)
  return indicator === scope.indicatorId &&
    Number(activity.unitKerjaId ?? activity.unit_kerja_id) === scope.unitId &&
    Number(activity.tahun) === scope.year
}

export function adminRaPackageEditable(status: string | null | undefined): boolean {
  return status == null || status === 'draft' || status === 'rejected'
}
