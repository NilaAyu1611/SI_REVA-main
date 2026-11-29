import type { KegiatanPkUsulanApiRow } from '@/utils/kegiatanPkUsulanApi'
import { kegiatanIntegrationRowKey } from '@/utils/kinerjaKegiatanRecordId'
import type { PkUsulanStatus } from '@/utils/kinerjaTargetDisplay'
import { levelPkStatusLabel } from '@/utils/kinerjaIntegrationStore'
import {
  isKegiatanCustomUsulanFlow,
  previewKodeForKegiatanCustomUsulan,
} from '@/utils/kegiatanPkUsulanDisplay'
import { resolveSkDisplayKode } from '@/utils/masterSasaranKegiatanApi'
import { mergeLevelUsulanIntoRows } from '@/utils/mergeLevelUsulanPreview'
import type {
  VerifikatorPreviewUnitGroup,
  VerifikatorPreviewUnitRow,
} from '@/utils/verifikatorLevelPreviewRows'
import { pkUsulanApiMatchKey } from '@/utils/kinerjaPkRecordId'
import { unitInputAccessKey } from '@/utils/verifikatorInputAccessKeys'

function positivePkId(raw: unknown): number | null {
  const n = Number(raw ?? 0)
  return Number.isFinite(n) && n > 0 ? n : null
}

function recordKeyForApiRow(row: KegiatanPkUsulanApiRow): string {
  const indId = Number(row.indikatorKinerjaId ?? row.indikatorId ?? 0)
  const pkId = Number(row.pkUsulanId ?? row.id ?? 0)
  if (Number.isFinite(indId) && indId > 0) return String(indId)
  if (Number.isFinite(pkId) && pkId > 0) return `pk-${pkId}`
  return ''
}

function linkFields(linkRaw: string) {
  const ok = linkRaw.length > 0 && !linkRaw.toLowerCase().startsWith('https://example.com')
  return {
    linkReferensi: linkRaw,
    linkDisplay: ok ? 'Ada' : 'Kosong',
    hasLink: ok,
  }
}

function statusFields(status: PkUsulanStatus, targetUsulan: unknown, targetDisetujui: unknown) {
  const usulanDisplay =
    status === 'approved' && targetDisetujui != null
      ? String(targetDisetujui)
      : targetUsulan != null
        ? String(targetUsulan)
        : '—'
  const statusLabel =
    status === 'proposed'
      ? 'Menunggu verifikasi'
      : status === 'draft'
        ? 'Draft (belum diajukan)'
        : levelPkStatusLabel(status)
  return { pkStatus: status, usulanDisplay, statusLabel }
}

/** Sinkronkan status/link dari database (bukan hanya cache browser unit). */
export function overlayKegiatanPkFromApi(
  groups: VerifikatorPreviewUnitGroup[],
  apiRows: KegiatanPkUsulanApiRow[],
  tahun: string,
  skMasterRaw?: unknown,
): VerifikatorPreviewUnitGroup[] {
  const y = Number(tahun)
  if (!Number.isFinite(y) || !apiRows.length) return groups

  const byKey = new Map<string, KegiatanPkUsulanApiRow>()
  const byIndUk = new Map<string, KegiatanPkUsulanApiRow>()
  for (const r of apiRows) {
    if (Number(r.tahun) !== y) continue
    const key = recordKeyForApiRow(r)
    if (key) byKey.set(key, r)
    const ind = Number(r.indikatorKinerjaId ?? r.indikatorId ?? 0)
    const uk = Number(r.unitKerjaId ?? 0)
    if (ind > 0 && uk > 0) byIndUk.set(pkUsulanApiMatchKey(ind, uk), r)
  }

  const pendingBySk = new Map<number, { pkUsulanId: number }[]>()
  for (const r of apiRows) {
    if (Number(r.tahun) !== y) continue
    const skId = Number(r.skId ?? 0)
    if (!(skId > 0)) continue
    const indId = Number(r.indikatorKinerjaId ?? r.indikatorId ?? 0)
    if (indId > 0) continue
    const pkId = Number(r.pkUsulanId ?? r.id ?? 0)
    if (!(pkId > 0)) continue
    const list = pendingBySk.get(skId) ?? []
    list.push({ pkUsulanId: pkId })
    pendingBySk.set(skId, list)
  }

  return groups.map((g) => ({
    ...g,
    rows: g.rows.map((row) => {
      if (row.planningLevel && row.planningLevel !== 'kegiatan') return row
      const ind = Number(
        row.indikatorKinerjaId ?? (typeof row.recordId === 'number' ? row.recordId : Number(row.recordId)),
      )
      const uk = row.unitKerjaId ?? 0
      const api =
        (ind > 0 && uk > 0 ? byIndUk.get(pkUsulanApiMatchKey(ind, uk)) : undefined) ??
        byKey.get(String(row.recordId)) ??
        (row.indikatorKinerjaId != null && row.indikatorKinerjaId > 0
          ? byKey.get(String(row.indikatorKinerjaId))
          : undefined) ??
        (row.pkUsulanId != null && row.pkUsulanId > 0
          ? byKey.get(`pk-${row.pkUsulanId}`)
          : undefined)
      if (!api) return row
      if (uk > 0 && Number(api.unitKerjaId ?? 0) > 0 && uk !== Number(api.unitKerjaId)) return row
      const status = (api.status ?? 'draft') as PkUsulanStatus
      const st = statusFields(status, api.targetUsulan, api.targetDisetujui)
      const link = linkFields(String(api.linkReferensi ?? '').trim())
      const baselineUrl = String(
        api.baselineReferensiUrl ?? api.baselineLinkReferensi ?? '',
      ).trim()
      const baselineLink = linkFields(baselineUrl)
      const baselineNum = api.baselineNilai != null ? Number(api.baselineNilai) : null
      const skId = Number(api.skId ?? row.sasaranRecordId ?? 0)
      const pkId = positivePkId(api.pkUsulanId ?? api.id)
      const custom = isKegiatanCustomUsulanFlow(
        { indikatorKinerjaId: row.indikatorKinerjaId },
        api,
        status,
      )
      let indikatorKode = row.indikatorKode
      let indikatorKodeIsPreview = row.indikatorKodeIsPreview ?? false
      if (custom && skId > 0) {
        indikatorKode = previewKodeForKegiatanCustomUsulan(
          skMasterRaw,
          skId,
          pkId,
          pendingBySk.get(skId) ?? (pkId ? [{ pkUsulanId: pkId }] : []),
        )
        indikatorKodeIsPreview = true
      }
      const recordId =
        row.indikatorKinerjaId != null && row.indikatorKinerjaId > 0
          ? row.indikatorKinerjaId
          : pkId
            ? `pk-${pkId}`
            : row.recordId
      return {
        ...row,
        ...st,
        ...link,
        baselineNilai:
          baselineNum != null && Number.isFinite(baselineNum) ? baselineNum : row.baselineNilai,
        baselineLinkReferensi: baselineLink.linkReferensi,
        hasBaselineLink: baselineLink.hasLink,
        baselineDisplay:
          baselineNum != null && Number.isFinite(baselineNum)
            ? String(baselineNum)
            : row.baselineDisplay,
        recordId,
        rowKey: kegiatanIntegrationRowKey(recordId),
        indikatorKode,
        indikatorKodeIsPreview,
        unitKerjaId: row.unitKerjaId ?? api.unitKerjaId ?? null,
        pkUsulanId: row.pkUsulanId ?? pkId,
      }
    }),
  }))
}

/** Usulan indikator unit baru (belum ada baris master) — tetap muncul untuk verifikator. */
export function injectKegiatanPkOrphansIntoGroups(
  groups: VerifikatorPreviewUnitGroup[],
  tahun: string,
  apiRows: KegiatanPkUsulanApiRow[],
  skMasterRaw: unknown,
): VerifikatorPreviewUnitGroup[] {
  const y = Number(tahun)
  if (!Number.isFinite(y) || !apiRows.length) return groups

  const known = new Set<string>()
  for (const g of groups) {
    for (const r of g.rows) known.add(String(r.recordId))
  }

  const orphans: VerifikatorPreviewUnitRow[] = []
  for (const apiRow of apiRows) {
    if (Number(apiRow.tahun) !== y) continue
    const key = recordKeyForApiRow(apiRow)
    if (!key || known.has(key)) continue

    const unit = String(apiRow.unitKerja ?? '—').trim() || '—'
    const skId = Number(apiRow.skId ?? 0)
    const skKode =
      resolveSkDisplayKode(skMasterRaw, skId, {
        kode_sk: apiRow.kodeSk,
        kodeSk: apiRow.kodeSk,
      }) || String(apiRow.kodeSk ?? 'SK')
    const pkId = Number(apiRow.pkUsulanId ?? apiRow.id ?? 0)
    const isPendingInd = !(Number(apiRow.indikatorKinerjaId ?? apiRow.indikatorId ?? 0) > 0)
    const raw = apiRow as Record<string, unknown>
    const indLabel = String(
      raw.indikatorKinerja ?? raw.indikator_kinerja ?? raw.namaIkuUsulan ?? 'Indikator usulan unit',
    ).trim()

    let indKode = String(apiRow.kodeIku ?? '').trim()
    if (!indKode || indKode.toUpperCase() === 'USULAN') {
      if (isPendingInd && skId > 0 && pkId > 0) {
        const pendingList = apiRows
          .filter(
            (r) =>
              Number(r.tahun) === y &&
              Number(r.skId) === skId &&
              !(Number(r.indikatorKinerjaId ?? r.indikatorId ?? 0) > 0),
          )
          .map((r) => ({ pkUsulanId: Number(r.pkUsulanId ?? r.id ?? 0) }))
        indKode = previewKodeForKegiatanCustomUsulan(skMasterRaw, skId, pkId, pendingList)
      } else {
        indKode = '—'
      }
    }

    orphans.push({
      rowKey: kegiatanIntegrationRowKey(key),
      recordId: key,
      sasaranRecordId: skId,
      unitLabel: unit,
      unitKerjaId: apiRow.unitKerjaId ?? null,
      indikatorKinerjaId: isPendingInd ? null : Number(apiRow.indikatorKinerjaId ?? apiRow.indikatorId),
      pkUsulanId: pkId > 0 ? pkId : null,
      sasaranKode: skKode,
      sasaranTitle: String(raw.sasaranKegiatanText ?? raw.sasaran_kegiatan_text ?? '—'),
      indikatorKode: indKode,
      indikatorKodeIsPreview: isPendingInd,
      indikatorLabel: indLabel,
      baselineDisplay: '—',
      targetDisplay: '—',
      usulanDisplay: '—',
      statusLabel: '—',
    })
  }

  if (!orphans.length) return groups

  let mergedOrphans = mergeLevelUsulanIntoRows('kegiatan', orphans, tahun)
  mergedOrphans = overlayKegiatanPkFromApi(
    [{ groupKey: '_', unitLabel: '_', rows: mergedOrphans }],
    apiRows,
    tahun,
    skMasterRaw,
  )[0].rows
  const byKey = new Map(groups.map((g) => [g.groupKey, { ...g, rows: [...g.rows] }]))
  for (const row of mergedOrphans) {
    const gk = unitInputAccessKey(row.unitKerjaId, row.unitLabel)
    let g = byKey.get(gk)
    if (!g) {
      g = { groupKey: gk, unitLabel: row.unitLabel, rows: [] }
      byKey.set(gk, g)
    }
    g.rows.push(row)
  }

  return [...byKey.values()].sort((a, b) => a.unitLabel.localeCompare(b.unitLabel, 'id'))
}