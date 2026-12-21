import type { LaporanTriwulan } from '@/utils/kinerjaIntegrationStore'
import type {
  LaporanOrgKelompokTahunan,
  LaporanOrgKelompokTriwulan,
  LaporanOrgTriwulanUnitRow,
  LaporanOrgTahunanUnitRow,
} from '@/utils/laporanKinerjaOrgBrowse'

export type LaporanOrgStatusFilter =
  | 'all'
  | 'ada_laporan'
  | 'belum_lapor'
  | 'menunggu'
  | 'disetujui'
  | 'revisi'

/** Filter kelengkapan laporan (bukan alur verifikasi). */
export type LaporanOrgFillFilter = 'all' | 'ada_laporan' | 'belum_lapor'

export const LAPORAN_ORG_FILL_FILTER_OPTIONS: { value: LaporanOrgFillFilter; label: string }[] = [
  { value: 'all', label: 'Semua kelengkapan' },
  { value: 'ada_laporan', label: 'Sudah ada laporan' },
  { value: 'belum_lapor', label: 'Belum ada laporan' },
]

export function laporanStatusBucket(label: string): LaporanOrgStatusFilter {
  const t = label.trim().toLowerCase()
  if (/belum/.test(t)) return 'belum_lapor'
  if (/revisi|tolak|ditolak/.test(t)) return 'revisi'
  if (/disetujui|setujui/.test(t)) return 'disetujui'
  if (/diajukan|menunggu|verifikasi/.test(t)) return 'menunggu'
  if (/tersimpan|draft|simpan/.test(t)) return 'ada_laporan'
  return 'ada_laporan'
}

export function statusLabelMatchesFilter(
  hasReport: boolean,
  statusLabel: string,
  filter: LaporanOrgStatusFilter,
): boolean {
  if (filter === 'all') return true
  if (filter === 'belum_lapor') return !hasReport
  if (filter === 'ada_laporan') return hasReport
  if (!hasReport) return false
  return laporanStatusBucket(statusLabel) === filter
}

export function collectUnitNamesFromTriwulanGroups(groups: LaporanOrgKelompokTriwulan[]): string[] {
  const set = new Set<string>()
  for (const g of groups) {
    for (const u of g.units) {
      const n = u.unitKerja.trim()
      if (n) set.add(n)
    }
  }
  return [...set].sort((a, b) => a.localeCompare(b, 'id', { sensitivity: 'base' }))
}

export function collectUnitNamesFromTahunanGroups(groups: LaporanOrgKelompokTahunan[]): string[] {
  const set = new Set<string>()
  for (const g of groups) {
    for (const u of g.units) {
      const n = u.unitKerja.trim()
      if (n) set.add(n)
    }
  }
  return [...set].sort((a, b) => a.localeCompare(b, 'id', { sensitivity: 'base' }))
}

export function triwulanUnitMatchesFilters(
  unit: LaporanOrgTriwulanUnitRow,
  opts: {
    unitFilter: string
    statusFilter: LaporanOrgStatusFilter
    twOrder: LaporanTriwulan[]
  },
): boolean {
  const unitSel = opts.unitFilter.trim()
  if (unitSel && unit.unitKerja !== unitSel) return false
  const cells = unit.cells.filter((c) => opts.twOrder.includes(c.tw))
  if (opts.statusFilter === 'all') return true
  if (opts.statusFilter === 'belum_lapor') {
    return cells.every((c) => !c.hasReport)
  }
  if (opts.statusFilter === 'ada_laporan') {
    return cells.some((c) => c.hasReport)
  }
  return cells.some((c) => statusLabelMatchesFilter(c.hasReport, c.statusLabel, opts.statusFilter))
}

export function filterTriwulanGroupsByUnitStatus(
  groups: LaporanOrgKelompokTriwulan[],
  opts: {
    unitFilter: string
    statusFilter: LaporanOrgStatusFilter
    twOrder: LaporanTriwulan[]
  },
): LaporanOrgKelompokTriwulan[] {
  const out: LaporanOrgKelompokTriwulan[] = []
  for (const g of groups) {
    const units = g.units.filter((u) => triwulanUnitMatchesFilters(u, opts))
    if (!units.length) continue
    out.push({ ...g, units, unitCount: units.length })
  }
  return out
}

export function filterTahunanGroupsByUnitStatus(
  groups: LaporanOrgKelompokTahunan[],
  opts: { unitFilter: string; statusFilter: LaporanOrgStatusFilter },
): LaporanOrgKelompokTahunan[] {
  const out: LaporanOrgKelompokTahunan[] = []
  for (const g of groups) {
    const units = g.units.filter((u) => {
      const unitSel = opts.unitFilter.trim()
      if (unitSel && u.unitKerja !== unitSel) return false
      return statusLabelMatchesFilter(u.hasReport, u.statusLabel, opts.statusFilter)
    })
    if (!units.length) continue
    out.push({ ...g, units })
  }
  return out
}