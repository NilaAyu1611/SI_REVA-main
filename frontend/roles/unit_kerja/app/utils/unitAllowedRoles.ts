import { CANONICAL_ROLE_OPTIONS, type RoleSlug } from '@/utils/roles'

/** Default untuk sebagian besar unit (kolom User Level di Excel) */
export const DEFAULT_UNIT_ROLES: RoleSlug[] = ['pimpinan', 'unit_kerja']

/** Biro Perencanaan dan Keuangan — Excel + operasional User Admin */
export const BIRO_RENKEU_ROLES: RoleSlug[] = [
  'pimpinan',
  'unit_kerja',
  'super_admin',
  'verifikator',
  'user_admin',
]

/** Kepala LAN — kelola lintas unit */
export const LAN_ROLES: RoleSlug[] = [...BIRO_RENKEU_ROLES]

const BY_KODE: Record<string, RoleSlug[]> = {
  BIRO_RENKEU: BIRO_RENKEU_ROLES,
  LAN: LAN_ROLES,
}

function normalizeName(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ')
}

function fromApiList(raw: unknown): RoleSlug[] {
  if (!Array.isArray(raw)) return []
  return raw
    .map((k) => String(k).trim().toLowerCase().replace(/[\s-]+/g, '_'))
    .filter((k): k is RoleSlug => CANONICAL_ROLE_OPTIONS.some((o) => o.value === k))
}

export function resolveAllowedRolesForUnit(input: {
  kode?: string | null
  nama?: string | null
  allowed_role_kodes?: unknown
}): RoleSlug[] {
  const fromApi = fromApiList(input.allowed_role_kodes)
  if (fromApi.length >= 3) {
    return fromApi
  }

  const kode = String(input.kode || '')
    .trim()
    .toUpperCase()
  if (kode && BY_KODE[kode]) {
    return BY_KODE[kode]
  }

  const nama = normalizeName(String(input.nama || ''))
  if (nama === 'biro perencanaan dan keuangan' || nama.includes('biro perencanaan')) {
    return BIRO_RENKEU_ROLES
  }
  if (nama === 'lembaga administrasi negara' || nama.includes('lembaga administrasi')) {
    return LAN_ROLES
  }

  return fromApi.length ? fromApi : DEFAULT_UNIT_ROLES
}
