import { nextTick } from 'vue'
import type { AuthUser } from '~/composables/useAuthUser'
import { getRoleHomePath, resolveRoleSlug, type RoleSlug } from '@/utils/roles'
import { resolveUnitKinerjaScope } from '@/utils/unitKinerjaScope'

export function resolvePostLoginPath(user: AuthUser | null | undefined): string {
  if (!user?.id) return '/login'
  const slug = resolveRoleSlug(user)
  if (user.must_change_password) {
    return `/${slug}/ubah-password`
  }
  if (slug === 'unit_kerja' || slug === 'pimpinan') {
    return `/${slug}${resolveUnitKinerjaScope(user).homePath}`
  }
  return `/${slug}${getRoleHomePath(slug as RoleSlug)}`
}

/** Simpan sesi + masuk dashboard (full navigation agar cookie terbaca middleware). */
export async function completeLoginSession(user: AuthUser | null | undefined) {
  if (!user?.id) {
    throw new Error('Data user login tidak valid.')
  }

  const { setAuthUser } = useAuthUser()
  setAuthUser(user)

  const target = resolvePostLoginPath(user)

  if (import.meta.client) {
    await nextTick()
    window.location.assign(target)
    return
  }

  await navigateTo(target, { replace: true })
}
