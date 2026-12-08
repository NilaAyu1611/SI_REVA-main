import type { KinerjaIntegrationLevel } from '@/utils/kinerjaIntegrationStore'
import { buildUnitPemantauanIndicators } from '@/utils/buildUnitPemantauanIndicators'
import {
  UNIT_PEMANTAUAN_LEVEL,
  type UnitPemantauanLevel,
} from '@/utils/unitPemantauanLevelConfig'

export type UnitDashboardPemantauanSlot = {
  level: KinerjaIntegrationLevel
  recordId: number | string
}

const INTEGRATION_TO_PEMANTAUAN: Record<KinerjaIntegrationLevel, UnitPemantauanLevel> = {
  strategis: 'strategis',
  program: 'program',
  kegiatan: 'kegiatan',
}

export async function loadUnitDashboardPemantauanSlots(options: {
  primaryLevel: KinerjaIntegrationLevel
  tahun: number
  unitName: string
  unitKerjaId: number | null
}): Promise<UnitDashboardPemantauanSlot[]> {
  const pemLevel = INTEGRATION_TO_PEMANTAUAN[options.primaryLevel]
  const cfg = UNIT_PEMANTAUAN_LEVEL[pemLevel]
  let masterRaw: unknown = []
  try {
    if (options.unitKerjaId != null && cfg.masterUnitApi) {
      masterRaw = await $fetch<unknown>(cfg.masterUnitApi(options.unitKerjaId))
    } else {
      masterRaw = await $fetch<unknown>(cfg.masterListApi)
    }
  } catch {
    masterRaw = []
  }
  const rows = buildUnitPemantauanIndicators(
    pemLevel,
    masterRaw,
    String(options.tahun),
    options.unitName.trim().toLowerCase(),
    options.unitKerjaId ?? undefined,
  )
  return rows.map((r) => ({
    level: options.primaryLevel,
    recordId: r.recordId,
  }))
}