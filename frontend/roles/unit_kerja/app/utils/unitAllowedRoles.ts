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

/** Lembaga Administrasi Negara (unit puncak) — sama seperti unit Eselon umum */
export const LAN_ROLES: RoleSlug[] = ['pimpinan', 'unit_kerja']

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

function isLanUnit(kode: string, nama: string): boolean {
  if (kode === 'LAN') return true
  const n = normalizeName(nama)
  return n === 'lembaga administrasi negara' || n.includes('lembaga administrasi')
}

function isBiroRenkeuUnit(kode: string, nama: string): boolean {
  if (kode === 'BIRO_RENKEU') return true
  const n = normalizeName(nama)
  return n === 'biro perencanaan dan keuangan' || n.includes('biro perencanaan')
}

export function resolveAllowedRolesForUnit(input: {
  kode?: string | null
  nama?: string | null
  allowed_role_kodes?: unknown
}): RoleSlug[] {
  const kode = String(input.kode || '')
    .trim()
    .toUpperCase()
  const nama = String(input.nama || '')

  if (isBiroRenkeuUnit(kode, nama)) {
    return BIRO_RENKEU_ROLES
  }
  if (isLanUnit(kode, nama)) {
    return LAN_ROLES
  }
  if (kode && BY_KODE[kode]) {
    return BY_KODE[kode]
  }

  const fromApi = fromApiList(input.allowed_role_kodes)
  if (fromApi.length >= 3) {
    return fromApi
  }

  return fromApi.length ? fromApi : DEFAULT_UNIT_ROLES
}
