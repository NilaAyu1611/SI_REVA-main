import type { KegiatanPkUsulanApiRow } from '@/utils/kegiatanPkUsulanApi'
import {
  previewSkIndikatorKodeForPendingUsulan,
} from '@/utils/masterSasaranKegiatanApi'
import type { PkUsulanStatus } from '@/utils/kinerjaTargetDisplay'

export function lookupKegiatanPkApiRow(
  rows: KegiatanPkUsulanApiRow[],
  tahun: number,
  unitKerjaId: number | null | undefined,
  indikatorKinerjaId: number | null | undefined,
  pkUsulanId: number | null | undefined,
): KegiatanPkUsulanApiRow | undefined {
  for (const r of rows) {
    if (Number(r.tahun) !== tahun) continue
    if (
      unitKerjaId != null &&
      r.unitKerjaId != null &&
      Number(r.unitKerjaId) !== unitKerjaId
    ) {
      continue
    }
    const pk = Number(r.pkUsulanId ?? r.id ?? 0)
    const ind = Number(r.indikatorKinerjaId ?? r.indikatorId ?? 0)
    if (pkUsulanId != null && pkUsulanId > 0 && pk === pkUsulanId) return r
    if (indikatorKinerjaId != null && indikatorKinerjaId > 0 && ind === indikatorKinerjaId) return r
  }
  return undefined
}

/** Indikator baru unit — kode master hanya setelah status PK disetujui. */
export function isKegiatanCustomUsulanFlow(
  masterRow: Record<string, unknown> | undefined,
  api: KegiatanPkUsulanApiRow | undefined,
  pkStatus: PkUsulanStatus,
): boolean {
  if (pkStatus === 'approved') return false
  if (api?.indikatorUsulanBaru) return true
  const namaUsulan = String(api?.namaIkuUsulan ?? '').trim()
  if (namaUsulan.length > 0) return true
  const sumber = String(masterRow?.sumber ?? masterRow?.indikator_sumber ?? '').trim()
  if (sumber === 'usulan_unit') return true
  const ind = Number(
    masterRow?.indikatorId ??
      masterRow?.indikator_id ??
      masterRow?.indikatorKinerjaId ??
      api?.indikatorKinerjaId ??
      0,
  )
  return !(Number.isFinite(ind) && ind > 0)
}

export function previewKodeForKegiatanCustomUsulan(
  skMasterFlat: unknown,
  skId: number,
  pkUsulanId: number | null,
  pendingSameSk: { pkUsulanId: number }[],
): string {
  return previewSkIndikatorKodeForPendingUsulan(skMasterFlat, skId, pkUsulanId, pendingSameSk)
}