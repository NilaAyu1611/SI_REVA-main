import type { AuthUser } from '~/composables/useAuthUser'
import { isGlobalDashboardRole } from '@/utils/dashboardKelompokScope'
import { resolveRoleSlug } from '@/utils/roles'
import { resolveAuthUnitLevel } from '@/utils/unitKinerjaScope'
import {
  kelompokRootIdForUnitId,
  unitNamesForLaporanOrgBrowse,
} from '@/utils/laporanKinerjaOrgBrowse'
import { normalizeUnitList, type UnitKerjaRow } from '@/utils/sasaranUnitFilter'

/** Cara browse laporan kinerja TW/tahunan menurut peran & eselon penugasan. */
export type LaporanKinerjaBrowseMode = 'unit' | 'kelompok' | 'lan'

export function resolveLaporanKinerjaBrowseMode(
  user: AuthUser | null | undefined,
  roleSlug: string,
): LaporanKinerjaBrowseMode {
  if (isGlobalDashboardRole(roleSlug)) return 'lan'
  const slug = resolveRoleSlug({ role_kode: roleSlug })
  if (slug === 'user_admin') return 'kelompok'
  if (slug === 'pimpinan') {
    const lv = resolveAuthUnitLevel(user)
    if (lv === 0) return 'lan'
    if (lv === 1) return 'kelompok'
    return 'unit'
  }
  return 'unit'
}

export function isLaporanOrgBrowseMode(mode: LaporanKinerjaBrowseMode): boolean {
  return mode === 'kelompok' || mode === 'lan'
}

/** Pimpinan Eselon I / user admin — filter per kelompok penugasan. */
export function needsKelompokLaporanBrowseScope(
  user: AuthUser | null | undefined,
  roleSlug: string,
): boolean {
  return resolveLaporanKinerjaBrowseMode(user, roleSlug) === 'kelompok'
}

/** Pimpinan di unit Eselon II — hanya lihat, tanpa isi/edit. */
export function isPimpinanUnitLaporanReadOnly(
  user: AuthUser | null | undefined,
  roleSlug: string,
): boolean {
  const slug = resolveRoleSlug({ role_kode: roleSlug })
  return slug === 'pimpinan' && resolveLaporanKinerjaBrowseMode(user, roleSlug) === 'unit'
}

function unitsByIdMap(units: UnitKerjaRow[]): Map<number, UnitKerjaRow> {
  const map = new Map<number, UnitKerjaRow>()
  for (const u of units) {
    const id = Number(u.id)
    if (Number.isFinite(id) && id > 0) map.set(id, u)
  }
  return map
}

/** Semua unit laporan di bawah induk kelompok (mis. Setama → Biro Renkeu, Humas, …). */
export function unitNamesUnderKelompokRoot(unitsRaw: unknown, kelompokRootId: number): string[] {
  const rootId = Number(kelompokRootId)
  if (!Number.isFinite(rootId) || rootId <= 0) return []
  const units = normalizeUnitList(unitsRaw)
  const byId = unitsByIdMap(units)
  const seen = new Set<string>()
  const out: string[] = []
  for (const u of units) {
    const id = Number(u.id)
    if (!Number.isFinite(id) || id <= 0) continue
    const root = kelompokRootIdForUnitId(id, byId)
    if (root !== rootId) continue
    const lv = Number(u.level)
    if (lv !== 1 && lv !== 2) continue
    const name = String(u.nama ?? '').trim()
    if (!name) continue
    const key = name.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    out.push(name)
  }
  out.sort((a, b) => a.localeCompare(b, 'id', { sensitivity: 'base' }))
  return out
}

export function resolveLaporanBrowseUnitOptions(
  mode: LaporanKinerjaBrowseMode,
  unitsRaw: unknown,
  kelompokRootId?: number,
): string[] {
  if (mode === 'lan') return unitNamesForLaporanOrgBrowse(unitsRaw)
  if (mode === 'kelompok' && kelompokRootId) {
    return unitNamesUnderKelompokRoot(unitsRaw, kelompokRootId)
  }
  return []
}