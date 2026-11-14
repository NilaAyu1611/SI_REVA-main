export type RoleSlug = 'super_admin' | 'pimpinan' | 'unit_kerja' | 'user_admin' | 'verifikator'

export function getRoleHomePath(role: RoleSlug): string {
  if (role === 'user_admin') return '/master-unit-kerja'
  if (role === 'verifikator') return '/verifikasi-usulan/strategis'
  return '/dashboard'
}

export const ROLE_ID_BY_SLUG: Record<RoleSlug, number> = {
  super_admin: 1,
  pimpinan: 2,
  unit_kerja: 3,
  user_admin: 4,
  verifikator: 5,
}

const ROLE_SLUG_BY_ID: Record<number, RoleSlug> = {
  1: 'super_admin',
  2: 'pimpinan',
  3: 'unit_kerja',
  4: 'user_admin',
  5: 'verifikator',
}

const LEGACY_ROLE_SLUG: Record<string, RoleSlug> = {
  user: 'unit_kerja',
  admin: 'user_admin',
  kepala: 'pimpinan',
  user_verifikator: 'verifikator',
}

const ROLE_PRECEDENCE: RoleSlug[] = ['super_admin', 'user_admin', 'verifikator', 'pimpinan', 'unit_kerja']

function primaryRoleKode(user: { role_kode?: string | null; roles?: { role_kode?: string | null }[] | null } | null | undefined): string {
  const fromRoles = (user?.roles ?? [])
    .map((assignment) => String(assignment?.role_kode || '').trim())
    .filter(Boolean) as RoleSlug[]
  if (fromRoles.length) {
    for (const slug of ROLE_PRECEDENCE) {
      if (fromRoles.includes(slug)) return slug
    }
    return fromRoles[0]
  }
  return String(user?.role_kode || '').trim()
}

export function resolveRoleSlug(user: { role?: string | null; role_id?: number | string | null; role_kode?: string | null; roles?: { role_kode?: string | null }[] | null } | null | undefined): RoleSlug {
  const fromAccess = primaryRoleKode(user)
  if (fromAccess && Object.values(ROLE_SLUG_BY_ID).includes(fromAccess as RoleSlug)) {
    return fromAccess as RoleSlug
  }

  const byId = ROLE_SLUG_BY_ID[Number(user?.role_id)]
  if (byId) return byId

  const text = String(user?.role || '').trim().toLowerCase().replace(/[-\s]+/g, '_')
  if (text in LEGACY_ROLE_SLUG) return LEGACY_ROLE_SLUG[text] as RoleSlug
  if (Object.values(ROLE_SLUG_BY_ID).includes(text as RoleSlug)) return text as RoleSlug
  return 'unit_kerja'
}

export const ROLE_SLUGS = Object.values(ROLE_SLUG_BY_ID)

/** Lima peran resmi SI-REVA (filter & label UI) */
export const CANONICAL_ROLE_OPTIONS: { value: RoleSlug; label: string }[] = [
  { value: 'super_admin', label: 'Super Admin' },
  { value: 'pimpinan', label: 'Pimpinan' },
  { value: 'unit_kerja', label: 'Unit Kerja' },
  { value: 'user_admin', label: 'User Admin' },
  { value: 'verifikator', label: 'Verifikator' },
]

export function roleLabelFromSlug(slug: RoleSlug): string {
  return CANONICAL_ROLE_OPTIONS.find((o) => o.value === slug)?.label ?? slug
}
