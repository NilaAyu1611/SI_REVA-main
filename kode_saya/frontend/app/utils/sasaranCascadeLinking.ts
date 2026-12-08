/** Aturan rantai SS → SP → SK (selaras impor Excel & peta organisasi LAN). */

import type { UnitKerjaRow } from './sasaranUnitFilter'

export type SasaranProgramOption = {
  id: number
  kode?: string
  text?: string
  namaSp?: string
  sasaran_program_text?: string
  unitKerjaId?: number | null
  ssId?: number | null
}

export function parentUnitOf(
  skUnit: UnitKerjaRow,
  allUnits: UnitKerjaRow[],
): UnitKerjaRow | undefined {
  const parentId = skUnit.parent_id ?? skUnit.parentId
  if (parentId != null) {
    return allUnits.find((u) => u.id === parentId)
  }
  const byName = new Map(allUnits.filter((u) => u.kode).map((u) => [u.kode!, u]))
  const parentKode = skUnit.kode ? PARENT_KODE[skUnit.kode] : undefined
  if (parentKode) return byName.get(parentKode)
  return undefined
}

/** Induk kode unit (mirror migration 0007). */
export const PARENT_KODE: Record<string, string> = {
  SETAMA: 'LAN',
  DEPUTI_PKKAN: 'LAN',
  DEPUTI_TPASN: 'LAN',
  DEPUTI_PPKASN: 'LAN',
  DEPUTI_PMPKPASN: 'LAN',
  BIRO_RENKEU: 'SETAMA',
  BIRO_HOSDM: 'SETAMA',
  BIRO_UMUM_KSHM: 'SETAMA',
  PUS_DATIN: 'SETAMA',
  INSPEKTORAT: 'SETAMA',
  DIT_STRATEGI_PKKAN: 'DEPUTI_PKKAN',
  DIT_ADVOKASI_KINERJA: 'DEPUTI_PKKAN',
  DIT_PENGUATAN_JF: 'DEPUTI_PKKAN',
  DIT_SISTEM_PEMBELAJARAN: 'DEPUTI_TPASN',
  DIT_TEKNOLOGI_DIGITAL: 'DEPUTI_TPASN',
  DIT_EKOSISTEM_PEMBELAJARAN: 'DEPUTI_TPASN',
  DIT_PEMBELAJARAN_MANAJERIAL: 'DEPUTI_PPKASN',
  DIT_PEMBELAJARAN_KARAKTER: 'DEPUTI_PPKASN',
  DIT_PEMBELAJARAN_TEKNIS: 'DEPUTI_PPKASN',
  DIT_PENJAMINAN_MUTU_PENGEMBANGAN: 'DEPUTI_PMPKPASN',
  DIT_PENJAMINAN_MUTU_PEMBELAJARAN: 'DEPUTI_PMPKPASN',
  PUSPEM_TALENTA_NASIONAL: 'LAN',
  PUSPEM_MANAJEMEN_PEMERINTAHAN: 'LAN',
  PUSPEM_PELAYANAN_PUBLIK: 'LAN',
  PUSPEM_MANAJEMEN_KINERJA: 'LAN',
  POLTEK_STIA_JAKARTA: 'LAN',
  POLTEK_STIA_BANDUNG: 'LAN',
  POLTEK_STIA_MAKASSAR: 'LAN',
}

function normName(value: string) {
  return value.toLowerCase().replace(/\s+/g, ' ').trim()
}

function isBridgeSp(kode?: string) {
  return !!kode && /SP-BRIDGE/i.test(kode)
}

function isPlaceholderSpNama(nama?: string) {
  const n = normName(nama ?? '')
  if (!n) return true
  if (/^sp[-.]?\d+$/i.test(n)) return true
  return false
}

/**
 * Filter daftar sasaran program saat user memilih unit SK (Eselon II):
 * utamakan SP di unit induk (Eselon I / LAN), termasuk SP jembatan EXCEL.
 */
export function filterSasaranProgramForSkUnit(
  programs: SasaranProgramOption[],
  skUnit: UnitKerjaRow | null | undefined,
  allUnits: UnitKerjaRow[],
): SasaranProgramOption[] {
  if (!skUnit?.kode && skUnit?.id == null) return programs

  const parent = skUnit ? parentUnitOf(skUnit, allUnits) : undefined
  if (!parent?.id) return programs

  const atParent = programs.filter(
    (sp) =>
      sp.unitKerjaId != null &&
      sp.unitKerjaId === parent.id &&
      !isPlaceholderSpNama(sp.text ?? sp.namaSp ?? sp.sasaran_program_text),
  )
  if (atParent.length > 0) return atParent

  if (parent.kode === 'LAN') {
    return programs.filter((sp) => !isBridgeSp(sp.kode))
  }

  return programs
}

export function spLabel(sp: SasaranProgramOption) {
  const kode = sp.kode ?? '-'
  const text = sp.text ?? sp.namaSp ?? sp.sasaran_program_text ?? ''
  return `[${kode}] ${text}`
}
