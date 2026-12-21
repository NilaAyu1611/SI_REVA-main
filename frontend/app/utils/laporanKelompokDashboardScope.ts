/** Selaras `DashboardService.unitNameContainsMember` — cocokkan nama unit laporan ke anggota kelompok dashboard. */
export function unitReportMatchesKelompokMember(
  reportUnit: string,
  memberName: string,
): boolean {
  if (!reportUnit || !memberName) return false
  if (reportUnit.trim().toLowerCase() === memberName.trim().toLowerCase()) return true
  for (const segment of reportUnit.split(',')) {
    if (segment.trim().toLowerCase() === memberName.trim().toLowerCase()) return true
  }
  return false
}

export function capaianUnitNamesFromDashboardStats(stats: unknown): string[] {
  if (!stats || typeof stats !== 'object') return []
  const rows = (stats as { capaianUnit?: { name?: string }[] }).capaianUnit
  if (!Array.isArray(rows)) return []
  const names = rows
    .map((r) => String(r?.name ?? '').trim())
    .filter(Boolean)
  return [...new Set(names)]
}

export function kelompokLabelFromDashboardStats(stats: unknown): string {
  const s = stats as { kelompokUnitKerjaNama?: string }
  return String(s?.kelompokUnitKerjaNama ?? '').trim()
}

export function filterLaporanByKelompokUnitNames<
  T extends { unitKerja?: string; unit_kerja?: string },
>(rows: T[], allowedNames: string[]): T[] {
  if (!allowedNames.length) return rows
  return rows.filter((row) => {
    const u = String(row.unitKerja ?? row.unit_kerja ?? '').trim()
    if (!u) return false
    return allowedNames.some((name) => unitReportMatchesKelompokMember(u, name))
  })
}

export type LaporanKelompokDisplayScope = {
  kelompokId: number
  kelompokName: string
}

export function resolveLaporanKelompokDisplayScope(
  authUnitKerjaId: number | undefined,
  stats: unknown,
): LaporanKelompokDisplayScope | null {
  const kelompokName = kelompokLabelFromDashboardStats(stats)
  if (!kelompokName) return null
  const id = Number(authUnitKerjaId)
  return {
    kelompokId: Number.isFinite(id) && id > 0 ? id : 0,
    kelompokName,
  }
}