import type { UnitKerjaRow } from '@/utils/sasaranUnitFilter'

export function coalesceField(item: Record<string, unknown>, ...keys: string[]): string {
  for (const key of keys) {
    const v = item[key]
    if (v == null) continue
    const s = String(v).trim()
    if (s && s !== '-') return s
  }
  return ''
}

/** Samakan snake_case / camelCase dari API Java + isi unit dari master unit bila kosong. */
export function enrichSasaranKegiatanRow(
  item: Record<string, unknown>,
  units: UnitKerjaRow[] = [],
): Record<string, unknown> {
  const out = { ...item }

  const kodeIku = coalesceField(out, 'kode_iku', 'kodeIku', 'indikatorKode')
  if (kodeIku) {
    out.kode_iku = kodeIku
    out.kodeIku = kodeIku
    out.indikatorKode = kodeIku
  }

  const indNama = coalesceField(out, 'indikatorNama', 'nama_iku', 'indikator_kinerja')
  if (indNama) out.indikatorNama = indNama

  const spNama = coalesceField(out, 'spNama', 'sp_nama', 'nama_sp')
  if (spNama) {
    out.spNama = spNama
    out.sp_nama = spNama
  }

  let unitName = coalesceField(out, 'unit_kerja', 'unitKerjaNama', 'unit_nama')
  if (!unitName) {
    const uid = Number(out.unit_kerja_id ?? out.unitKerjaId ?? 0)
    if (uid) {
      const hit = units.find((u) => Number(u.id) === uid)
      unitName = hit?.nama?.trim() || ''
    }
  }
  if (!unitName) {
    unitName = coalesceField(out, 'pengampu')
  }
  if (unitName) {
    out.unit_kerja = unitName
    out.unitKerjaNama = unitName
  }

  return out
}

export function enrichSasaranProgramRow(
  item: Record<string, unknown>,
  units: UnitKerjaRow[] = [],
): Record<string, unknown> {
  const out = { ...item }

  const kodeIku = coalesceField(out, 'kode_iku', 'kodeIku', 'indikatorKode')
  if (kodeIku) {
    out.kode_iku = kodeIku
    out.kodeIku = kodeIku
    out.indikatorKode = kodeIku
  }

  const ssNama = coalesceField(out, 'ssNama', 'ss_nama', 'isNama')
  if (ssNama) out.ssNama = ssNama

  let unitName = coalesceField(out, 'unit_kerja', 'unitKerjaNama', 'unit_nama')
  if (!unitName) {
    const uid = Number(out.unit_kerja_id ?? out.unitKerjaId ?? 0)
    if (uid) {
      const hit = units.find((u) => Number(u.id) === uid)
      unitName = hit?.nama?.trim() || ''
    }
  }
  if (unitName) {
    out.unit_kerja = unitName
    out.unitKerjaNama = unitName
  }

  return out
}
