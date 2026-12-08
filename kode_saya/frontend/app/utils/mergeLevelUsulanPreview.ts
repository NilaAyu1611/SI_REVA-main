import type { KinerjaIntegrationLevel } from '@/utils/kinerjaIntegrationStore'
import { getLevelPkUsulan, levelPkStatusLabel } from '@/utils/kinerjaIntegrationStore'
import { pkUsulanStoreRecordId } from '@/utils/kinerjaPkRecordId'
import type { VerifikatorPreviewUnitRow } from '@/utils/verifikatorLevelPreviewRows'

function usulanForPreviewRow(
  level: KinerjaIntegrationLevel,
  row: VerifikatorPreviewUnitRow,
  tahun: number,
) {
  const scopedId = pkUsulanStoreRecordId(level, row.recordId, row.unitKerjaId)
  let usulan = getLevelPkUsulan(level, scopedId, tahun)
  if (!usulan && scopedId !== row.recordId) {
    usulan = getLevelPkUsulan(level, row.recordId, tahun)
  }
  return usulan
}

export function mergeLevelUsulanIntoRows(
  level: KinerjaIntegrationLevel,
  rows: VerifikatorPreviewUnitRow[],
  tahun: string,
): VerifikatorPreviewUnitRow[] {
  const y = Number(tahun)
  if (!Number.isFinite(y)) return rows
  return rows.map((row) => {
    const usulan = usulanForPreviewRow(level, row, y)
    if (!usulan) {
      return {
        ...row,
        linkDisplay: 'Kosong',
        hasLink: false,
        statusLabel: row.statusLabel || 'Belum ada usulan',
      }
    }
    const usulanDisplay =
      usulan.status === 'approved' && usulan.targetDisetujui != null
        ? String(usulan.targetDisetujui)
        : usulan.targetUsulan != null
          ? String(usulan.targetUsulan)
          : '—'
    const statusLabel =
      usulan.status === 'proposed'
        ? 'Menunggu verifikasi'
        : usulan.status === 'draft'
          ? 'Draft (belum diajukan)'
          : levelPkStatusLabel(usulan.status)
    const linkRaw = String(usulan.linkReferensi ?? '').trim()
    const linkOk =
      linkRaw.length > 0 &&
      !linkRaw.toLowerCase().startsWith('https://example.com')
    return {
      ...row,
      usulanDisplay,
      statusLabel,
      pkStatus: usulan.status,
      linkReferensi: linkRaw,
      linkDisplay: linkOk ? 'Ada' : 'Kosong',
      hasLink: linkOk,
    }
  })
}

export type LevelUsulanStats = {
  menunggu: number
  disetujui: number
  ditolak: number
  draft: number
}

export function computeLevelUsulanStats(
  level: KinerjaIntegrationLevel,
  rows: VerifikatorPreviewUnitRow[],
  tahun: string,
): LevelUsulanStats {
  const y = Number(tahun)
  const out: LevelUsulanStats = { menunggu: 0, disetujui: 0, ditolak: 0, draft: 0 }
  if (!Number.isFinite(y)) return out
  for (const row of rows) {
    const u = usulanForPreviewRow(level, row, y)
    if (!u) continue
    if (u.status === 'proposed') out.menunggu++
    else if (u.status === 'approved') out.disetujui++
    else if (u.status === 'rejected') out.ditolak++
    else if (u.status === 'draft') out.draft++
  }
  return out
}

export function countLevelUsulanMenunggu(
  level: KinerjaIntegrationLevel,
  rows: VerifikatorPreviewUnitRow[],
  tahun: string,
): number {
  const y = Number(tahun)
  if (!Number.isFinite(y)) return 0
  let n = 0
  for (const row of rows) {
    const u = usulanForPreviewRow(level, row, y)
    if (u?.status === 'proposed') n++
  }
  return n
}
