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

/** Rute yang boleh diakses akun pimpinan (read-only institusi). */
export const PIMPINAN_ALLOWED_RELATIVE_PATHS = [
  '/dashboard',
  '/cascading',
  '/laporan',
] as const