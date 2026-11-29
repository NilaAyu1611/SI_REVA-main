import type { ProgramPkUsulanApiRow } from '@/utils/programPkUsulanApi'
import { levelPkStatusLabel } from '@/utils/kinerjaIntegrationStore'
import { pkUsulanApiMatchKey } from '@/utils/kinerjaPkRecordId'
import { resolveUnitKerjaIdFromLabel, type UnitKerjaRow } from '@/utils/sasaranUnitFilter'
import type { PkUsulanStatus } from '@/utils/kinerjaTargetDisplay'
import type {
  VerifikatorPreviewUnitGroup,
  VerifikatorPreviewUnitRow,
} from '@/utils/verifikatorLevelPreviewRows'

function numDisplay(status: PkUsulanStatus, targetUsulan: unknown, targetDisetujui: unknown): string {
  if (status === 'approved' && targetDisetujui != null && targetDisetujui !== '') {
    return String(targetDisetujui)
  }
  if (targetUsulan != null && targetUsulan !== '') return String(targetUsulan)
  return '—'
}

function statusLabelFor(status: PkUsulanStatus): string {
  if (status === 'proposed') return 'Menunggu verifikasi'
  if (status === 'draft') return 'Draft (belum diajukan)'
  return levelPkStatusLabel(status)
}

function linkFields(linkRaw: string) {
  const ok = linkRaw.length > 0 && !linkRaw.toLowerCase().startsWith('https://example.com')
  return {
    linkReferensi: linkRaw,
    linkDisplay: ok ? 'Ada' : 'Kosong',
    hasLink: ok,
  }
}

function applyApiRow(row: VerifikatorPreviewUnitRow, api: ProgramPkUsulanApiRow): VerifikatorPreviewUnitRow {
  const status = (api.status ?? 'draft') as PkUsulanStatus
  const link = linkFields(String(api.linkReferensi ?? '').trim())
  const blLink = linkFields(
    String(api.baselineReferensiUrl ?? api.baselineLinkReferensi ?? '').trim(),
  )
  const pkId = Number(api.pkUsulanId ?? api.id ?? 0)
  const baselineRaw = api.baselineNilai
  const baselineNilai =
    baselineRaw != null && baselineRaw !== '' && Number.isFinite(Number(baselineRaw))
      ? Number(baselineRaw)
      : null
  return {
    ...row,
    ...link,
    baselineLinkReferensi: blLink.linkReferensi,
    hasBaselineLink: blLink.hasLink,
    baselineNilai,
    baselineDisplay:
      baselineNilai != null && Number.isFinite(baselineNilai)
        ? String(baselineNilai)
        : row.baselineDisplay,
    usulanDisplay: numDisplay(status, api.targetUsulan, api.targetDisetujui),
    statusLabel: statusLabelFor(status),
    pkStatus: status,
    pkUsulanId: pkId > 0 ? pkId : row.pkUsulanId ?? null,
    unitKerjaId: row.unitKerjaId ?? api.unitKerjaId ?? null,
  }
}

/** Status & nilai usulan dari database (per unit + indikator), bukan cache global per indikator saja. */
export function overlayProgramPkFromApi(
  groups: VerifikatorPreviewUnitGroup[],
  apiRows: ProgramPkUsulanApiRow[],
  tahun: string,
  unitDirectory: UnitKerjaRow[] = [],
): VerifikatorPreviewUnitGroup[] {
  const y = Number(tahun)
  if (!Number.isFinite(y)) return groups

  const byIndUk = new Map<string, ProgramPkUsulanApiRow>()
  for (const r of apiRows) {
    if (Number(r.tahun) !== y) continue
    const ind = Number(r.indikatorProgramId ?? r.indikatorId ?? 0)
    const uk = Number(r.unitKerjaId ?? 0)
    if (ind > 0 && uk > 0) byIndUk.set(pkUsulanApiMatchKey(ind, uk), r)
  }

  return groups.map((g) => ({
    ...g,
    rows: g.rows.map((row) => {
      const ind = Number(row.recordId)
      const uk =
        row.unitKerjaId ??
        resolveUnitKerjaIdFromLabel(g.unitLabel, unitDirectory) ??
        resolveUnitKerjaIdFromLabel(row.unitLabel, unitDirectory) ??
        0
      if (!(ind > 0 && uk > 0)) return row
      const api = byIndUk.get(pkUsulanApiMatchKey(ind, uk))
      if (!api) {
        return row.unitKerjaId != null && row.unitKerjaId > 0
          ? row
          : { ...row, unitKerjaId: uk > 0 ? uk : row.unitKerjaId }
      }
      return applyApiRow(
        {
          ...row,
          unitKerjaId: row.unitKerjaId ?? uk,
        },
        api,
      )
    }),
  }))
}