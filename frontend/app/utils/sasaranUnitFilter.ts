/** Pemetaan unit ↔ sasaran kinerja (Excel LAN: strategis / program / kegiatan). Rantai SS→SP→SK: lihat sasaranCascadeLinking.ts */

export type UnitKerjaRow = {
  id?: number
  parent_id?: number | null
  parentId?: number | null
  nama?: string | null
  level?: number | null
  kode?: string | null
}

/** Unit puncak — Kepala LAN (Excel: Sasaran Strategis). */
export const LAN_UNIT_KODE = 'LAN'
export const LAN_UNIT_DISPLAY_NAME = 'Lembaga Administrasi Negara'

/** Sasaran strategis — hanya Lembaga Administrasi Negara (level 0 / kode LAN). */
export function unitsForSasaranStrategis(units: UnitKerjaRow[]): UnitKerjaRow[] {
  const lan = units.filter((u) => String(u.kode || '').toUpperCase() === LAN_UNIT_KODE)
  if (lan.length) return lan
  return units.filter((u) => u.level === 0)
}

/** Sasaran program — Eselon I di bawah LAN: Setama & Deputi (level 1, bukan unit puncak). */
export function unitsForSasaranProgram(units: UnitKerjaRow[]): UnitKerjaRow[] {
  return units.filter((u) => u.level === 1)
}

/** Sasaran kegiatan — Eselon II (level 2). */
export function unitsForSasaranKegiatan(units: UnitKerjaRow[]): UnitKerjaRow[] {
  return units.filter((u) => u.level === 2)
}

export function findLanUnit(units: UnitKerjaRow[]): UnitKerjaRow | undefined {
  return units.find((u) => String(u.kode || '').toUpperCase() === LAN_UNIT_KODE)
    ?? units.find((u) => u.level === 0)
}

export function lanUnitDisplayName(units: UnitKerjaRow[]): string {
  return findLanUnit(units)?.nama?.trim() || LAN_UNIT_DISPLAY_NAME
}

export function lanUnitId(units: UnitKerjaRow[]): number | null {
  const id = findLanUnit(units)?.id
  return id != null ? Number(id) : null
}

/** Baris SS milik unit LAN (unit_kerja_id atau nama pengampu). */
export function isSasaranStrategisForLan(
  item: { unit_kerja_id?: number | null; unitKerjaId?: number | null; pengampu?: string | null; ownerUnitName?: string | null },
  units: UnitKerjaRow[],
): boolean {
  const lanId = lanUnitId(units)
  const rowUnitId = item.unit_kerja_id ?? item.unitKerjaId
  const lanName = lanUnitDisplayName(units).toLowerCase()
  const owner = (item.ownerUnitName || item.pengampu || '').trim().toLowerCase()
  const ownerIsLan =
    !!owner && (owner === lanName || owner.includes('lembaga administrasi negara'))

  if (ownerIsLan) return true
  if (lanId != null && rowUnitId != null) {
    return Number(rowUnitId) === lanId
  }
  if (!owner) return true
  return false
}

export function normalizeUnitList(raw: unknown): UnitKerjaRow[] {
  if (Array.isArray(raw)) return raw as UnitKerjaRow[]
  if (raw && typeof raw === 'object' && Array.isArray((raw as { data?: unknown }).data)) {
    return (raw as { data: UnitKerjaRow[] }).data
  }
  return []
}

const DEPUTI_SHORT: { test: RegExp; label: string }[] = [
  { test: /peningkatan kualitas kebijakan/i, label: 'Deputi PK KAN' },
  { test: /transformasi pembelajaran/i, label: 'Deputi TP ASN' },
  { test: /penyelenggaraan pengembangan kapasitas/i, label: 'Deputi PPK ASN' },
  { test: /penjaminan mutu pengembangan/i, label: 'Deputi PM PKP ASN' },
]

/** Label ringkas untuk tab filter (nama unit Eselon I panjang). */
export function shortenUnitNameForFilter(name: string): string {
  const n = name.trim()
  if (!n) return '—'
  if (/^sekretariat utama/i.test(n)) return 'Setama'
  for (const { test, label } of DEPUTI_SHORT) {
    if (test.test(n)) return label
  }
  const deputi = n.match(/^deputi bidang\s+(.+)/i)
  if (deputi) {
    const tail = deputi[1].trim()
    if (tail.length <= 22) return `Deputi · ${tail}`
    return `Deputi · ${tail.slice(0, 20)}…`
  }
  if (n.length <= 28) return n
  return `${n.slice(0, 26)}…`
}

/** Petakan nama unit di baris API ke unit Eselon I resmi (master unit level 1). */
/** Petakan label unit (master / tabel) ke id unit_kerja di database. */
export function resolveUnitKerjaIdFromLabel(
  label: string | null | undefined,
  units: UnitKerjaRow[],
): number | null {
  const raw = String(label ?? '').trim()
  if (!raw || !units.length) return null
  const parts = raw.split(/[,;]/).map((s) => s.trim()).filter(Boolean)
  const tryLabels = parts.length ? parts : [raw]
  const eselon1 = unitsForSasaranProgram(units)
  const eselon2 = unitsForSasaranKegiatan(units)
  const pools = [units, eselon1, eselon2]

  const idForName = (name: string): number | null => {
    const exact = units.find((u) => String(u.nama ?? '').trim().toLowerCase() === name.toLowerCase())
    if (exact?.id != null && Number.isFinite(Number(exact.id)) && Number(exact.id) > 0) {
      return Number(exact.id)
    }
    for (const pool of pools) {
      const resolved = resolveRowUnitToEselon1(name, pool)
      if (!resolved) continue
      const hit = units.find((u) => String(u.nama ?? '').trim() === resolved)
      if (hit?.id != null && Number.isFinite(Number(hit.id)) && Number(hit.id) > 0) {
        return Number(hit.id)
      }
    }
    return null
  }

  for (const part of tryLabels) {
    const id = idForName(part)
    if (id != null) return id
  }
  return idForName(raw)
}

export function resolveRowUnitToEselon1(
  rowUnitName: string | null | undefined,
  eselon1Units: UnitKerjaRow[],
): string | null {
  const row = String(rowUnitName ?? '').trim()
  if (!row) return null
  const names = eselon1Units
    .map((u) => String(u.nama ?? '').trim())
    .filter(Boolean)
    .sort((a, b) => b.length - a.length)
  for (const name of names) {
    if (row === name) return name
  }
  const rowLower = row.toLowerCase()
  for (const name of names) {
    const nl = name.toLowerCase()
    if (rowLower.startsWith(nl) || nl.startsWith(rowLower)) return name
    if (rowLower.includes(nl.slice(0, 18)) || nl.includes(rowLower.slice(0, 18))) return name
  }
  return null
}

/** Master sasaran kegiatan — unit baris harus Eselon II resmi. */
export function rowUnitIsEselon2Kegiatan(
  rowUnitName: string | null | undefined,
  eselon2Units: UnitKerjaRow[],
  allUnits: UnitKerjaRow[],
): boolean {
  const row = String(rowUnitName ?? '').trim()
  if (!row) return false
  const hit = allUnits.find((u) => String(u.nama ?? '').trim() === row)
  if (hit?.level != null) return hit.level === 2
  return eselon2Units.some((u) => String(u.nama ?? '').trim() === row)
}

/** Master sasaran program hanya pengampu Eselon I (Setama/Deputi) — bukan Politeknik (SK). */
export function rowUnitIsEselon1ProgramPengampu(
  rowUnitName: string | null | undefined,
  eselon1Units: UnitKerjaRow[],
  allUnits: UnitKerjaRow[],
): boolean {
  const row = String(rowUnitName ?? '').trim()
  if (!row) return false
  const hit = allUnits.find((u) => String(u.nama ?? '').trim() === row)
  if (hit?.level != null) return hit.level === 1
  return eselon1Units.some((u) => String(u.nama ?? '').trim() === row)
}

export function rowMatchesEselon1Filter(
  rowUnitName: string | null | undefined,
  selectedEselon1: string,
  eselon1Units: UnitKerjaRow[],
): boolean {
  const sel = selectedEselon1.trim()
  const row = String(rowUnitName ?? '').trim()
  if (row === sel) return true
  return resolveRowUnitToEselon1(row, eselon1Units) === sel
}

/** Urutan tampilan: Setama → Deputi → lainnya (abjad). */
export function compareUnitFilterNames(a: string, b: string): number {
  const rank = (s: string) => {
    if (/^sekretariat utama/i.test(s)) return 0
    if (/^deputi bidang/i.test(s)) return 1
    return 2
  }
  const ra = rank(a)
  const rb = rank(b)
  if (ra !== rb) return ra - rb
  return a.localeCompare(b, 'id', { sensitivity: 'base' })
}

export type PemantauanSasaranVariant = 'strategis' | 'program' | 'kegiatan'

/** Unit resmi di dropdown verifikator pemantauan (eselon sesuai SS / SP / SK). */
export function unitDirectoryNamesForPemantauanVariant(
  variant: PemantauanSasaranVariant,
  units: UnitKerjaRow[],
): string[] {
  const pool =
    variant === 'strategis'
      ? unitsForSasaranStrategis(units)
      : variant === 'program'
        ? unitsForSasaranProgram(units)
        : unitsForSasaranKegiatan(units)
  return pool
    .map((u) => String(u.nama ?? '').trim())
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b, 'id'))
}

/** Cocokkan label baris sasaran dengan nilai filter unit (nama master). */
export function unitLabelMatchesFilter(
  unitLabel: string,
  filterValue: string,
  units: UnitKerjaRow[],
): boolean {
  if (filterValue === 'all') return true
  const a = String(unitLabel ?? '').trim()
  const b = String(filterValue ?? '').trim()
  if (!b) return true
  if (!a) return false
  if (a.toLowerCase() === b.toLowerCase()) return true
  const idA = resolveUnitKerjaIdFromLabel(a, units)
  const idB = resolveUnitKerjaIdFromLabel(b, units)
  return idA != null && idB != null && idA === idB
}

export function unitFilterDropdownOptions(
  units: UnitKerjaRow[],
  filterFn: (list: UnitKerjaRow[]) => UnitKerjaRow[],
  allLabel = 'Semua Unit Kerja',
) {
  const filtered = filterFn(units).sort((a, b) =>
    String(a.nama || '').localeCompare(String(b.nama || ''), 'id', { sensitivity: 'base' }),
  )
  return [{ value: null as string | null, label: allLabel }, ...filtered.map((u) => ({
    value: u.nama as string,
    label: u.nama as string,
  }))]
}
