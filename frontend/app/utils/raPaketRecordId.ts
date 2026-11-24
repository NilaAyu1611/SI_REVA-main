import type { LevelPkUsulanRecord } from '@/utils/kinerjaIntegrationStore'
import { getLevelPkUsulan } from '@/utils/kinerjaIntegrationStore'
import { pkUsulanStoreRecordId } from '@/utils/kinerjaPkRecordId'
import type { RaPlanningLevel } from '@/utils/raPaketUsulanApi'

/** Kunci cache paket RA per level — hindari bentrok id SS/SP/SK (mis. indikator #2). */
export function raPaketStoreRecordId(
  level: RaPlanningLevel,
  indikatorId: number | string,
  unitKerjaId?: number | null,
): string {
  const prefix = level === 'strategis' ? 'ss' : level === 'program' ? 'sp' : 'sk'
  const base = String(indikatorId)
  const uk =
    unitKerjaId != null && Number.isFinite(Number(unitKerjaId)) && Number(unitKerjaId) > 0
      ? Number(unitKerjaId)
      : null
  if (uk != null) {
    if (level === 'strategis') return `${prefix}:${base}@${uk}`
    const scoped = pkUsulanStoreRecordId(
      level === 'program' ? 'program' : 'kegiatan',
      indikatorId,
      uk,
    )
    return `${prefix}:${scoped}`
  }
  return `${prefix}:${base}`
}

function raPaketRecordIdCandidates(
  level: RaPlanningLevel,
  indikatorId: number | string,
  unitKerjaId?: number | null,
): (number | string)[] {
  const out: (number | string)[] = []
  const add = (id: number | string) => {
    if (!out.some((x) => String(x) === String(id))) out.push(id)
  }
  add(raPaketStoreRecordId(level, indikatorId, unitKerjaId))
  if (unitKerjaId != null && Number(unitKerjaId) > 0) return out
  if (level === 'kegiatan') {
    if (unitKerjaId != null && unitKerjaId > 0) {
      add(pkUsulanStoreRecordId('kegiatan', indikatorId, unitKerjaId))
    }
    add(indikatorId)
    const n = Number(indikatorId)
    if (Number.isFinite(n) && n > 0) add(n)
  } else if (level === 'program') {
    add(indikatorId)
  } else {
    add(indikatorId)
  }
  return out
}

export function getRaPaketUsulanFromStore(
  level: RaPlanningLevel,
  indikatorId: number | string,
  tahun: number,
  unitKerjaId?: number | null,
): LevelPkUsulanRecord | null {
  for (const id of raPaketRecordIdCandidates(level, indikatorId, unitKerjaId)) {
    const hit = getLevelPkUsulan('rencana-aksi', id, tahun)
    if (hit) return hit
  }
  return null
}