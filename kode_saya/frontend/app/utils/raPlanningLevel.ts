import type { RaPlanningLevel } from '@/utils/raPaketUsulanApi'

export type RaPreviewRowLike = {
  planningLevel?: RaPlanningLevel
  rowKey?: string
  indikatorKode?: string
  sasaranKode?: string
}

/** Id indikator #1 bentrok antar SS/SP/SK — tebak level dari kode & rowKey bila field hilang. */
export function resolveRaPlanningLevelFromPreviewRow(row: RaPreviewRowLike): RaPlanningLevel {
  const raw = row.planningLevel
  if (raw === 'strategis' || raw === 'program' || raw === 'kegiatan') return raw
  const key = String(row.rowKey ?? '')
  if (key.startsWith('ss-ra-') || key.startsWith('ss-')) return 'strategis'
  if (key.startsWith('sp-')) return 'program'
  const code = String(row.indikatorKode ?? row.sasaranKode ?? '').trim().toUpperCase()
  if (code.startsWith('SS.')) return 'strategis'
  if (code.startsWith('SP.')) return 'program'
  if (code.startsWith('SK.')) return 'kegiatan'
  return 'kegiatan'
}