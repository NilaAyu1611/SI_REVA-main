import { computed } from 'vue';
import { resolveRoleSlug } from '@/utils/roles';
import { navigateToPublicLogin } from '@/utils/authPublicLogin';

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

    const cookie = useCookie<AuthUser | null>('sireva_user', { path: '/' })
    try {
      cookie.value = null
    } catch (e) {
      console.warn('Failed to clear sireva_user cookie:', e)
    }
  };

  /** Hapus sesi lalu paksa ke halaman login (hindari nyangkut di layout dashboard). */
  const logout = async () => {
    try {
      await $fetch('/api/auth/logout', {
        method: 'POST',
        headers: { 'X-Requested-With': 'XMLHttpRequest' },
      })
    } catch (error) {
      console.error('Gagal mengakhiri sesi:', error)
      if (import.meta.client) window.alert('Gagal keluar. Periksa koneksi dan coba kembali.')
      return
    }
    clearAuthUser()
    if (import.meta.client) {
      await navigateToPublicLogin()
    }
  };

  const refreshAuthProfile = async () => {
    const id = authUser.value?.id;
    if (!id) return null;
    const data = await $fetch<{ success?: boolean; user?: AuthUser | null }>(
      '/api/auth/me',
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
    logout,
    refreshAuthProfile,
  };
}
