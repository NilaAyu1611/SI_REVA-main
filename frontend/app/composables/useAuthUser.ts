import { computed } from 'vue';
import { resolveRoleSlug } from '@/utils/roles';

export interface AuthUserRoleAssignment {
  role_id?: number;
  role_kode?: string;
  role_name?: string;
  unit_kerja_id?: number;
  unit_kerja_nama?: string;
  unit_kerja_kode?: string;
  unit_level?: number;
}

export interface AuthUserPermission {
  kode?: string;
  modul?: string;
  aksi?: string;
  data_scope?: string;
  unit_level?: number | null;
}

export interface AuthUser {
  id?: number;
  username?: string;
  email?: string;
  role?: string;
  role_id?: number;
  role_kode?: string;
  alias?: string;
  unit_kerja?: string;
  unit_kerja_id?: number;
  roles?: AuthUserRoleAssignment[];
  permissions?: AuthUserPermission[];
  must_change_password?: boolean;
}

export function useAuthUser() {
  const authUser = useCookie<AuthUser | null>('sireva_user', {
    default: () => null,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7, 
  });

  const role = computed(() => (authUser.value ? resolveRoleSlug(authUser.value) : ''));

  const setAuthUser = (user: AuthUser | null) => {
    authUser.value = user ?? null;
  };

  const clearAuthUser = () => {
    authUser.value = null;
   
    const cookie = useCookie('sireva_user')
    try {
      cookie.value = null
    } catch (e) {
      console.warn('Failed to clear sireva_user cookie:', e)
    }
  };

  const refreshAuthProfile = async () => {
    const id = authUser.value?.id;
    if (!id) return null;
    const data = await $fetch<{ success?: boolean; user?: AuthUser | null }>(
      '/api/auth/me',
      { query: { user_id: id } },
    );
    if (data?.success && data.user) {
      setAuthUser(data.user);
      return data.user;
    }
    return null;
  };

  return {
    authUser,
    role,
    setAuthUser,
    clearAuthUser,
    refreshAuthProfile,
  };
}
