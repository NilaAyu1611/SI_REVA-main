import { computed } from 'vue'
import { useAuthUser } from '@/composables/useAuthUser'
import { resolveRoleSlug } from '@/utils/roles'

/** Super Admin memakai layar verifikator (lintas unit) + panel CRUD, bukan tabel master ramai. */
export function useSuperAdminVerifikatorPlanningUi() {
  const { authUser } = useAuthUser()
  return computed(() => resolveRoleSlug(authUser.value) === 'super_admin')
}