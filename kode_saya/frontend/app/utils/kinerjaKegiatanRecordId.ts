/** Kunci integrasi usulan PK / laporan per baris indikator SK (bukan per sasaran SK saja). */

export function resolveKegiatanRecordId(
  row: Record<string, unknown>,
  lineIndex: number,
): number | string {
  const ind = Number(
    row.indikatorId ?? row.indikator_id ?? row.indikatorKinerjaId ?? 0,
  )
  const pkId = Number(row.pkUsulanId ?? row.pk_usulan_id ?? 0)
  const pkOnly =
    !(Number.isFinite(ind) && ind > 0) &&
    Number.isFinite(pkId) &&
    pkId > 0 &&
    (String(row.namaIkuUsulan ?? row.nama_iku_usulan ?? '').trim().length > 0 ||
      row.indikatorUsulanBaru === true ||
      row.indikator_usulan_baru === true)

  if (pkOnly) return `pk-${pkId}`
  if (Number.isFinite(ind) && ind > 0) return ind
  if (Number.isFinite(pkId) && pkId > 0) return `pk-${pkId}`
  const sk = Number(row.id ?? row.skId ?? 0)
  if (Number.isFinite(sk) && sk > 0) return `${sk}-L${lineIndex}`
  return `idx-${lineIndex}`
}

export function kegiatanIntegrationRowKey(recordId: number | string): string {
  return `sk-${recordId}`
}
