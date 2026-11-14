import { computed } from 'vue'
import { useAuthUser } from '~/composables/useAuthUser'
import { resolveRoleSlug, type RoleSlug } from '@/utils/roles'

/** Hak akses modul Perencanaan Sasaran Strategis (bukan master). */
export type PerencanaanSsAccess = {
  role: RoleSlug
  /** Melihat daftar lintas unit. */
  canViewAllUnits: boolean
  /** Unit: ajub / ubah usulan Target PK. */
  canSubmitPkUsulan: boolean
  /** Super admin & verifikator: setujui / tolak usulan. */
  canVerifyPk: boolean
  /** Master SS/IK: hanya di menu Master, bukan di sini. */
  canManageMasterSs: boolean
  /** Hapus record master dari perencanaan (tidak dipakai — gunakan master). */
  canDeleteMasterFromPlanning: boolean
  /** Ubah target Renstra (master). */
  canEditRenstraTarget: boolean
  isReadOnlyPlanning: boolean
}

export function perencanaanSsAccessForRole(role: RoleSlug): PerencanaanSsAccess {
  const isSuper = role === 'super_admin'
  const isVerifikator = role === 'verifikator'
  const isUnit = role === 'unit_kerja'
  const isPimpinan = role === 'pimpinan'

  return {
    role,
    canViewAllUnits: isSuper || isVerifikator || isPimpinan,
    canSubmitPkUsulan: isUnit,
    canVerifyPk: isSuper || isVerifikator,
    canManageMasterSs: isSuper,
    canDeleteMasterFromPlanning: false,
    canEditRenstraTarget: isSuper,
    isReadOnlyPlanning: isPimpinan,
  }
}

export function usePerencanaanSsAccess() {
  const { authUser } = useAuthUser()
  const role = computed(() => resolveRoleSlug(authUser.value))
  const access = computed(() => perencanaanSsAccessForRole(role.value))
  return { role, access }
}

/** Usulan PK masih bisa diedit unit. */
export function pkUsulanEditable(status: string | undefined): boolean {
  return !status || status === 'empty' || status === 'draft' || status === 'rejected'
}
