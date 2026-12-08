import { resolveRoleSlug, type RoleSlug } from '@/utils/roles'

/** Role yang melihat capaian/cascading/laporan **seluruh LAN**, bukan panel progres unit. */
export function isOrgWideKinerjaRole(roleOrUser: string | null | undefined | { role_kode?: string | null }): boolean {
  const slug =
    typeof roleOrUser === 'object' && roleOrUser != null
      ? resolveRoleSlug(roleOrUser as Parameters<typeof resolveRoleSlug>[0])
      : (String(roleOrUser ?? '').toLowerCase().replace(/\s+/g, '_') as RoleSlug)
  return slug === 'super_admin' || slug === 'pimpinan' || slug === 'verifikator'
}

/** Hanya akun operator unit yang memakai dashboard & query API per unit. */
export function isUnitKerjaDashboardRole(roleOrUser: string | null | undefined | { role_kode?: string | null }): boolean {
  const slug =
    typeof roleOrUser === 'object' && roleOrUser != null
      ? resolveRoleSlug(roleOrUser as Parameters<typeof resolveRoleSlug>[0])
      : (String(roleOrUser ?? '').toLowerCase().replace(/\s+/g, '_') as RoleSlug)
  return slug === 'unit_kerja'
}

/**
 * Hanya `unit_kerja` yang memakai dashboard satu unit.
 */
export function isKelompokDashboardRole(
  roleOrUser: string | null | undefined | { role_kode?: string | null },
): boolean {
  const slug =
    typeof roleOrUser === 'object' && roleOrUser != null
      ? resolveRoleSlug(roleOrUser as Parameters<typeof resolveRoleSlug>[0])
      : (String(roleOrUser ?? '').toLowerCase().replace(/\s+/g, '_') as RoleSlug)
  return (
    slug === 'super_admin' ||
    slug === 'pimpinan' ||
    slug === 'verifikator' ||
    slug === 'user_admin'
  )
}

/** Rute yang boleh diakses akun pimpinan (read-only institusi). */
export const PIMPINAN_ALLOWED_RELATIVE_PATHS = [
  '/dashboard',
  '/cascading',
  '/laporan',
] as const