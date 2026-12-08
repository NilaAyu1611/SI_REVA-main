import { computed } from 'vue'
import { useAuthUser } from '~/composables/useAuthUser'
import { resolveRoleSlug, type RoleSlug } from '@/utils/roles'

/** Peran dalam modul Perencanaan (lintas level SS / SP / SK / RA). */
export type PerencanaanRoleAccess = {
  role: RoleSlug
  /** CRUD master sasaran & indikator di menu Perencanaan. */
  canCrudMasterInPlanning: boolean
  /** Kelola / override usulan PK semua unit (super admin). */
  canManagePkUsulanAllUnits: boolean
  /** Ajukan usulan PK (unit kerja). */
  canSubmitPkUsulan: boolean
  /** Setuju / tolak & buka-tutup input (verifikator + super admin di SS). */
  canVerifyPk: boolean
  /** Lihat lintas unit. */
  canViewAllUnits: boolean
  isReadOnly: boolean
}

export function perencanaanAccessForRole(role: RoleSlug): PerencanaanRoleAccess {
  const isSuper = role === 'super_admin'
  const isVerifikator = role === 'verifikator'
  const isUnit = role === 'unit_kerja'
  const isPimpinan = role === 'pimpinan'

  return {
    role,
    canCrudMasterInPlanning: isSuper,
    canManagePkUsulanAllUnits: isSuper,
    canSubmitPkUsulan: isUnit,
    canVerifyPk: isSuper || isVerifikator,
    canViewAllUnits: isSuper || isVerifikator || isPimpinan,
    isReadOnly: isPimpinan,
  }
}

export function usePerencanaanAccess() {
  const { authUser } = useAuthUser()
  const role = computed(() => resolveRoleSlug(authUser.value))
  const access = computed(() => perencanaanAccessForRole(role.value))
  return { role, access }
}
