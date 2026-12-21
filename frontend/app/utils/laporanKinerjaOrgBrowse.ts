import type { LaporanTriwulan } from '@/utils/kinerjaIntegrationStore'
import {
  compareUnitFilterNames,
  normalizeUnitList,
  resolveUnitKerjaIdFromLabel,
  shortenUnitNameForFilter,
  unitsForSasaranKegiatan,
  unitsForSasaranProgram,
  type UnitKerjaRow,
} from '@/utils/sasaranUnitFilter'
import {
  LAPORAN_KINERJA_TW_TRIWULAN,
  mapLaporanHeaderStatusLabel,
  type LaporanTriwulanHeaderRecord,
} from '@/utils/laporanTriwulanIndexSlots'
import { triwulanLabelToRoman } from '@/utils/laporanTriwulanCompile'
import { resolveLaporanHeaderSavedAt } from '@/utils/laporanHeaderSavedAt'
import { unitReportMatchesKelompokMember } from '@/utils/laporanKelompokDashboardScope'

export type LaporanOrgTwCell = {
  tw: LaporanTriwulan
  laporanId: number | string | null
  statusLabel: string
  hasReport: boolean
  /** ISO timestamp — waktu simpan terakhir dari server. */
  savedAt: string | null
}

export type LaporanOrgTriwulanUnitRow = {
  unitKerja: string
  unitKerjaId: number | null
  kelompokId: number
  kelompokName: string
  cells: LaporanOrgTwCell[]
  filledCount: number
}

export type LaporanOrgKelompokTriwulan = {
  kelompokId: number
  kelompokName: string
  kelompokShort: string
  units: LaporanOrgTriwulanUnitRow[]
  reportCount: number
  unitCount: number
}

export type LaporanOrgTahunanUnitRow = {
  unitKerja: string
  unitKerjaId: number | null
  kelompokId: number
  kelompokName: string
  laporanId: number | null
  hasReport: boolean
  statusLabel: string
  savedAt: string | null
}

export type LaporanOrgKelompokTahunan = {
  kelompokId: number
  kelompokName: string
  kelompokShort: string
  units: LaporanOrgTahunanUnitRow[]
}

function unitParentId(u: UnitKerjaRow): number | null {
  const raw = u.parentId ?? u.parent_id
  if (raw == null || raw === '') return null
  const n = Number(raw)
  return Number.isFinite(n) && n > 0 ? n : null
}

/** Selaras `DashboardRepository.resolveKelompokRootId` — induk kelompok dashboard. */
export function kelompokRootIdForUnitId(unitId: number, unitsById: Map<number, UnitKerjaRow>): number {
  const u = unitsById.get(unitId)
  if (!u) return unitId
  if (u.level === 2) {
    const parentId = unitParentId(u)
    if (parentId != null) {
      const parent = unitsById.get(parentId)
      if (parent?.level === 1) return parentId
    }
  }
  return unitId
}

export function kelompokNameForRootId(rootId: number, unitsById: Map<number, UnitKerjaRow>): string {
  const root = unitsById.get(rootId)
  return String(root?.nama ?? '').trim() || `Kelompok #${rootId}`
}

export function laporanRecordUnitName(row: LaporanTriwulanHeaderRecord | { unitKerja?: string; unit_kerja?: string }): string {
  return String(row.unitKerja ?? row.unit_kerja ?? '').trim()
}

function normalizeUnitKey(name: string): string {
  return name.trim().toLowerCase()
}

function tahunanHeaderUnitName(row: TahunanHeaderLike): string {
  return String(row.unitKerja ?? (row as { unit_kerja?: string }).unit_kerja ?? '').trim()
}

function findTahunanHeaderForUnit(
  unitLabel: string,
  headerByUnit: Map<string, TahunanHeaderLike>,
  yearRows: TahunanHeaderLike[],
): TahunanHeaderLike | undefined {
  const exact = headerByUnit.get(normalizeUnitKey(unitLabel))
  if (exact) return exact
  for (const row of yearRows) {
    const name = tahunanHeaderUnitName(row)
    if (!name) continue
    if (
      unitReportMatchesKelompokMember(name, unitLabel) ||
      unitReportMatchesKelompokMember(unitLabel, name)
    ) {
      return row
    }
  }
  return undefined
}

function unitsByIdMap(units: UnitKerjaRow[]): Map<number, UnitKerjaRow> {
  const map = new Map<number, UnitKerjaRow>()
  for (const u of units) {
    const id = Number(u.id)
    if (Number.isFinite(id) && id > 0) map.set(id, u)
  }
  return map
}

/** Semua unit penanggung jawab laporan (Eselon I + II) — untuk browse super admin / verifikator. */
export function unitNamesForLaporanOrgBrowse(unitsRaw: unknown): string[] {
  const units = normalizeUnitList(unitsRaw)
  const pool = [...unitsForSasaranProgram(units), ...unitsForSasaranKegiatan(units)]
  const seen = new Set<string>()
  const out: string[] = []
  for (const u of pool) {
    const name = String(u.nama ?? '').trim()
    if (!name) continue
    const key = normalizeUnitKey(name)
    if (seen.has(key)) continue
    seen.add(key)
    out.push(name)
  }
  out.sort((a, b) => a.localeCompare(b, 'id', { sensitivity: 'base' }))
  return out
}

export function resolveKelompokForUnitLabel(
  unitLabel: string,
  units: UnitKerjaRow[],
): { kelompokId: number; kelompokName: string; unitKerjaId: number | null } {
  const byId = unitsByIdMap(units)
  const unitKerjaId = resolveUnitKerjaIdFromLabel(unitLabel, units)
  const anchorId = unitKerjaId != null ? kelompokRootIdForUnitId(unitKerjaId, byId) : 0
  if (anchorId > 0) {
    return {
      kelompokId: anchorId,
      kelompokName: kelompokNameForRootId(anchorId, byId),
      unitKerjaId,
    }
  }
  return { kelompokId: 0, kelompokName: 'Lainnya', unitKerjaId: null }
}

function laporanRecordSavedAt(row: LaporanTriwulanHeaderRecord | undefined): string | null {
  return resolveLaporanHeaderSavedAt(row)
}

export function buildKelompokTriwulanDirectory(
  records: LaporanTriwulanHeaderRecord[],
  tahun: number,
  unitsRaw: unknown,
  fixedKelompok?: LaporanOrgBrowseKelompokScope | null,
  scopeUnitNames?: string[] | null,
  includeAllMasterUnits = false,
): LaporanOrgKelompokTriwulan[] {
  const units = normalizeUnitList(unitsRaw)
  const byId = unitsByIdMap(units)
  const y = Number(tahun)
  const yearRows = records.filter((r) => Number(r.tahun) === y)

  const unitKeys = new Map<string, string>()
  for (const r of yearRows) {
    const name = laporanRecordUnitName(r)
    if (!name) continue
    unitKeys.set(normalizeUnitKey(name), name)
  }
  for (const seed of scopeUnitNames ?? []) {
    const name = String(seed ?? '').trim()
    if (!name) continue
    unitKeys.set(normalizeUnitKey(name), name)
  }
  if (includeAllMasterUnits) {
    for (const name of unitNamesForLaporanOrgBrowse(units)) {
      unitKeys.set(normalizeUnitKey(name), name)
    }
  }

  const rows: LaporanOrgTriwulanUnitRow[] = []
  for (const unitKerja of unitKeys.values()) {
    const resolved = fixedKelompok?.kelompokName
      ? {
          kelompokId: fixedKelompok.kelompokId || 0,
          kelompokName: fixedKelompok.kelompokName,
          unitKerjaId: resolveUnitKerjaIdFromLabel(unitKerja, units),
        }
      : resolveKelompokForUnitLabel(unitKerja, units)
    const { kelompokId, kelompokName, unitKerjaId } = resolved
    const cells: LaporanOrgTwCell[] = LAPORAN_KINERJA_TW_TRIWULAN.map((tw) => {
      const hit = yearRows.find((r) => {
        if (normalizeUnitKey(laporanRecordUnitName(r)) !== normalizeUnitKey(unitKerja)) return false
        return triwulanLabelToRoman(String(r.triwulan ?? '')) === tw
      })
      const hasReport = hit?.id != null && String(hit.id).trim() !== ''
      return {
        tw,
        laporanId: hasReport ? hit!.id! : null,
        statusLabel: hasReport ? mapLaporanHeaderStatusLabel(hit?.status) : 'Belum Ada Laporan',
        hasReport,
        savedAt: hasReport ? laporanRecordSavedAt(hit) : null,
      }
    })
    rows.push({
      unitKerja,
      unitKerjaId,
      kelompokId: kelompokId || 0,
      kelompokName,
      cells,
      filledCount: cells.filter((c) => c.hasReport).length,
    })
  }

  const groupMap = new Map<number, LaporanOrgKelompokTriwulan>()
  for (const row of rows) {
    const kid = row.kelompokId || 0
    let g = groupMap.get(kid)
    if (!g) {
      const name = row.kelompokName || 'Lainnya'
      g = {
        kelompokId: kid,
        kelompokName: name,
        kelompokShort: shortenUnitNameForFilter(name),
        units: [],
        reportCount: 0,
        unitCount: 0,
      }
      groupMap.set(kid, g)
    }
    g.units.push(row)
    g.reportCount += row.filledCount
    g.unitCount += 1
  }

  const out = [...groupMap.values()]
  for (const g of out) {
    g.units.sort((a, b) => a.unitKerja.localeCompare(b.unitKerja, 'id', { sensitivity: 'base' }))
  }
  out.sort((a, b) => compareUnitFilterNames(a.kelompokName, b.kelompokName))
  return out
}

export type TahunanHeaderLike = {
  id?: number
  unitKerja: string
  status?: string
  tahun: number
  createdAt?: string
  savedAt?: string
}

function tahunanHeaderSavedAt(row: TahunanHeaderLike | undefined): string | null {
  return resolveLaporanHeaderSavedAt(row)
}

/** Satu kartu kelompok (mis. penugasan pimpinan) — selaras label dashboard. */
export type LaporanOrgBrowseKelompokScope = {
  kelompokId: number
  kelompokName: string
}

export function buildKelompokTahunanDirectory(
  headers: TahunanHeaderLike[],
  tahun: number,
  unitsRaw: unknown,
  fixedKelompok?: LaporanOrgBrowseKelompokScope | null,
  scopeUnitNames?: string[] | null,
  includeAllMasterUnits = false,
): LaporanOrgKelompokTahunan[] {
  const units = normalizeUnitList(unitsRaw)
  const y = Number(tahun)
  const yearRows = headers.filter((r) => Number(r.tahun) === y)

  const headerByUnit = new Map<string, TahunanHeaderLike>()
  const unitKeys = new Map<string, string>()
  for (const row of yearRows) {
    const name = String(
      row.unitKerja ?? (row as { unit_kerja?: string }).unit_kerja ?? '',
    ).trim()
    if (!name) continue
    unitKeys.set(normalizeUnitKey(name), name)
    headerByUnit.set(normalizeUnitKey(name), row)
  }
  for (const seed of scopeUnitNames ?? []) {
    const name = String(seed ?? '').trim()
    if (!name) continue
    unitKeys.set(normalizeUnitKey(name), name)
  }
  if (includeAllMasterUnits) {
    for (const name of unitNamesForLaporanOrgBrowse(units)) {
      unitKeys.set(normalizeUnitKey(name), name)
    }
  }

  const rows: LaporanOrgTahunanUnitRow[] = []
  for (const unitKerja of unitKeys.values()) {
    const hit = findTahunanHeaderForUnit(unitKerja, headerByUnit, yearRows)
    const hasReport = hit?.id != null && Number(hit.id) > 0
    const resolved = fixedKelompok?.kelompokName
      ? {
          kelompokId: fixedKelompok.kelompokId || 0,
          kelompokName: fixedKelompok.kelompokName,
          unitKerjaId: resolveUnitKerjaIdFromLabel(unitKerja, units),
        }
      : resolveKelompokForUnitLabel(unitKerja, units)
    rows.push({
      unitKerja,
      unitKerjaId: resolved.unitKerjaId ?? null,
      kelompokId: resolved.kelompokId || 0,
      kelompokName: resolved.kelompokName,
      laporanId: hasReport ? Number(hit!.id) : null,
      hasReport,
      statusLabel: hasReport ? mapLaporanHeaderStatusLabel(hit?.status) : 'Belum Ada Laporan',
      savedAt: hasReport ? tahunanHeaderSavedAt(hit) : null,
    })
  }

  const groupMap = new Map<number, LaporanOrgKelompokTahunan>()
  for (const row of rows) {
    const kid = row.kelompokId || 0
    let g = groupMap.get(kid)
    if (!g) {
      const name = row.kelompokName || 'Lainnya'
      g = {
        kelompokId: kid,
        kelompokName: name,
        kelompokShort: shortenUnitNameForFilter(name),
        units: [],
      }
      groupMap.set(kid, g)
    }
    g.units.push(row)
  }

  const out = [...groupMap.values()]
  for (const g of out) {
    g.units.sort((a, b) => a.unitKerja.localeCompare(b.unitKerja, 'id', { sensitivity: 'base' }))
  }
  out.sort((a, b) => compareUnitFilterNames(a.kelompokName, b.kelompokName))
  return out
}

export function filterKelompokBySearch<T extends { kelompokName: string; units: { unitKerja: string }[] }>(
  groups: T[],
  query: string,
): T[] {
  const q = query.trim().toLowerCase()
  if (!q) return groups
  return groups
    .map((g) => {
      const kelompokHit = g.kelompokName.toLowerCase().includes(q)
      const units = kelompokHit ? g.units : g.units.filter((u) => u.unitKerja.toLowerCase().includes(q))
      if (!units.length) return null
      return { ...g, units }
    })
    .filter((g): g is T => g != null)
}