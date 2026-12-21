import type { AuthUser } from '~/composables/useAuthUser'
import {
  normalizeUnitList,
  resolveUnitKerjaIdFromLabel,
  type UnitKerjaRow,
} from '@/utils/sasaranUnitFilter'
import type { LaporanTahunanSnapshot } from '@/utils/laporanTahunanSnapshot'
import type { LaporanTriwulanSnapshot } from '@/utils/laporanTriwulanSnapshot'

function unitNamesMatch(a: string, b: string): boolean {
  const x = a.trim().toLowerCase()
  const y = b.trim().toLowerCase()
  if (!x || !y) return false
  return x === y || x.includes(y) || y.includes(x)
}

/** ID unit untuk kompilasi PK/capaian saat pratinjau laporan unit lain (pimpinan / verifikator). */
export function resolveUnitKerjaIdForLaporanPreview(opts: {
  unitKerja: string
  report?: Record<string, unknown> | null
  authUser: AuthUser | null | undefined
  units?: UnitKerjaRow[] | unknown
}): number | null {
  const unitLabel = String(opts.unitKerja ?? '').trim()
  const fromReport = Number(
    opts.report?.unitKerjaId ?? opts.report?.unit_kerja_id ?? 0,
  )
  if (Number.isFinite(fromReport) && fromReport > 0) return fromReport

  const authId = Number(opts.authUser?.unit_kerja_id ?? 0)
  const authName = String(opts.authUser?.unit_kerja ?? '').trim()
  if (authId > 0 && unitLabel && authName && unitNamesMatch(authName, unitLabel)) {
    return authId
  }

  if (!unitLabel) return null
  const units = Array.isArray(opts.units)
    ? (opts.units as UnitKerjaRow[])
    : normalizeUnitList(opts.units)
  return resolveUnitKerjaIdFromLabel(unitLabel, units)
}

export function laporanTahunanSnapshotHasTables(snap: LaporanTahunanSnapshot | null): boolean {
  if (!snap) return false
  return snap.pkRows.length > 0 || snap.capaianTw4Rows.length > 0
}

export function laporanTriwulanSnapshotHasTables(snap: LaporanTriwulanSnapshot | null): boolean {
  if (!snap) return false
  return snap.pkRows.length > 0 || snap.capaianRows.length > 0
}

/**
 * Gunakan snapshot tersimpan di DB jika ada isi tabel — termasuk status Draft/Tersimpan
 * (penting untuk pimpinan yang tidak boleh mengompilasi ulang dengan unit login).
 */
export function preferSavedCapaianSnapshotTahunan(
  status: string | null | undefined,
  snap: LaporanTahunanSnapshot | null,
  usesFrozen: (s: string | null | undefined) => boolean,
): boolean {
  if (laporanTahunanSnapshotHasTables(snap)) return true
  return usesFrozen(status) && snap != null
}

export function preferSavedCapaianSnapshotTriwulan(
  status: string | null | undefined,
  snap: LaporanTriwulanSnapshot | null,
  usesFrozen: (s: string | null | undefined) => boolean,
): boolean {
  if (laporanTriwulanSnapshotHasTables(snap)) return true
  return usesFrozen(status) && snap != null
}