/** Kunci integrasi usulan PK / laporan per baris indikator program (IKSP). */

export function resolveProgramRecordId(
  row: Record<string, unknown>,
  lineIndex: number,
): number | string {
  const rawRecord = row.recordId
  if (typeof rawRecord === 'string' && rawRecord.startsWith('pk-')) return rawRecord
  const pkId = Number(row.pkUsulanId ?? row.id ?? 0)
  const ind = Number(row.indikatorId ?? row.indikator_id ?? row.indikatorProgramId ?? 0)
  if (Number.isFinite(ind) && ind > 0) return ind
  if (Number.isFinite(pkId) && pkId > 0) return `pk-${pkId}`
  const sp = Number(row.id ?? row.spId ?? 0)
  if (Number.isFinite(sp) && sp > 0) return `${sp}-L${lineIndex}`
  return `idx-${lineIndex}`
}

export function programIntegrationRowKey(recordId: number | string): string {
  return `sp-${recordId}`
}
