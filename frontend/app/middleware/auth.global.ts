import { useAuthUser } from '~/composables/useAuthUser'
import { getRoleHomePath, resolveRoleSlug, ROLE_SLUGS, type RoleSlug } from '~/utils/roles'
import {
  allowedRelativePathsForUnitScope,
  PEMANTAUAN_SASARAN_INDEX_PATHS,
  resolveUnitKinerjaScope,
} from '@/utils/unitKinerjaScope'
import { PIMPINAN_ALLOWED_RELATIVE_PATHS } from '@/utils/kinerjaOrgAudience'
import { resolvePostLoginPath } from '@/utils/authPostLogin'
import { navigateToPublicLogin } from '@/utils/authPublicLogin'

export default defineNuxtRouteMiddleware((to, from) => {
  const { authUser } = useAuthUser()

  // 1. Rute publik — tetap bisa diakses tanpa login, kecuali sudah punya sesi
  const publicRoutes = [
    '/login',
    '/',
    '/visi-misi',
    '/produk-hukum',
    '/cascading-kinerja',
    '/dokumen',
    '/berita',
  ]
  if (publicRoutes.includes(to.path) || to.path.startsWith('/berita/')) {
    if (to.path === '/login') {
      if (authUser.value?.id) {
        return navigateTo(resolvePostLoginPath(authUser.value))
      }
      return navigateToPublicLogin()
    }
    // Jangan biarkan user login "nyangkut" di beranda (layout publik + toast dobel).
    if (to.path === '/' && authUser.value?.id) {
      return navigateTo(resolvePostLoginPath(authUser.value), { replace: true })
    }
    return
  }

  // 2. If no user, redirect to login
  if (!authUser.value) {
    return navigateToPublicLogin()
  }

  const userRole = resolveRoleSlug(authUser.value)

  if (authUser.value.must_change_password) {
    const parts = to.path.split('/').filter(Boolean)
    const slug = parts[0]?.toLowerCase()
    const relative =
      parts.length > 1 && slug && ROLE_SLUGS.includes(slug)
        ? '/' + parts.slice(1).join('/')
        : to.path
    const changePasswordPath = `/${userRole}/ubah-password`
    if (relative !== '/ubah-password' && relative !== '/ganti-password' && to.path !== changePasswordPath) {
      return navigateTo(changePasswordPath)
    }
    return
  }

  // 4. Role-based path protection (Slug validation and specific path RBAC)
  // Our URLs are structured as /[role]/[page]
  const pathParts = to.path.split('/').filter(Boolean)
  if (pathParts.length > 0 && pathParts[0]) {
    const slug = pathParts[0].toLowerCase()
    
    // List of known system roles to check
    const roles: string[] = ROLE_SLUGS
    
    if (roles.includes(slug)) {
      // User must only access routes matching their own normalized role slug
      if (slug !== userRole) {
        return navigateTo(`/${userRole}${getRoleHomePath(userRole)}`)
      }
      
      // Get the relative path after the role slug
      // e.g. /super_admin/master-user -> /master-user
      const relativePath = '/' + pathParts.slice(1).join('/')
      
      if (relativePath === '/ubah-password' || relativePath === '/ganti-password') {
        return
      }

      // Allow the slug root index route (Peta Kinerja)
      if (relativePath === '/' || relativePath === '') {
        if (userRole === 'user_admin') {
          return navigateTo(`/${userRole}${getRoleHomePath(userRole)}`)
        }
        return
      }
      
      // Define specific allowed paths for each role
      let allowedPaths: string[] = []
      if (userRole === 'super_admin') {
        if (relativePath === '/master-user' || relativePath.startsWith('/master-user/')) {
          return navigateTo(`/${userRole}/master-unit-kerja`)
        }
        allowedPaths = [
          '/dashboard',
          '/master-unit-kerja',
          '/master-visi-misi-tujuan',
          '/master-sasaran-strategis',
          '/master-sasaran-program',
          '/master-sasaran-kegiatan',
          '/master-rencana-aksi',
          '/sasaran-strategis',
          '/sasaran-program',
          '/sasaran-kegiatan',
          '/visi-misi-tujuan',
          '/rencana-aksi',
          '/perencanaan',
          '/perjanjian-kinerja',
          '/pemantauan-kinerja',
          '/verifikasi-usulan',
          '/verifikasi-usulan-target-pk',
          '/verifikator/verifikasi-usulan',
          '/verifikator/verifikasi-laporan',
          '/verifikasi-laporan',
          '/cascading',
          '/laporan',
          '/indikator-kinerja',
          '/manajemen-baseline',
          '/manajemen-dokumen',
          '/manajemen-berita',
          '/pengaturan-password-eselon',
        ]
      } else if (userRole === 'user_admin') {
        if (relativePath === '/dashboard') {
          return navigateTo(`/${userRole}/master-unit-kerja`)
        }
        allowedPaths = [
          '/master-user',
          '/master-unit-kerja',
          '/kelola-periode',
          '/kelola-periode-tahunan',
          '/kelola-kalender-triwulan',
        ]
      } else if (userRole === 'verifikator') {
        if (relativePath.startsWith('/pemantauan-kinerja/rencana-aksi')) {
          return navigateTo(`/${userRole}/verifikasi-laporan/kegiatan`)
        }
        if (relativePath.startsWith('/pemantauan-kinerja/')) {
          const laporanLevel = relativePath.includes('sasaran-program')
            ? 'program'
            : relativePath.includes('sasaran-kegiatan')
              ? 'kegiatan'
              : 'strategis'
          return navigateTo(`/${userRole}/verifikasi-laporan/${laporanLevel}`)
        }
        if (relativePath.startsWith('/verifikasi-laporan/rencana-aksi')) {
          return navigateTo(`/${userRole}/verifikasi-laporan/kegiatan`)
        }
        allowedPaths = [
          '/dashboard',
          '/visi-misi-tujuan',
          '/verifikasi-usulan-target-pk',
          '/verifikasi-usulan',
          '/verifikasi-laporan',
          '/verifikasi-laporan/riwayat-laporan',
          '/verifikator/verifikasi-usulan-target-pk',
          '/verifikator/verifikasi-usulan',
          '/verifikator/verifikasi-laporan',
          '/laporan',
          '/cascading',
        ]
      } else if (userRole === 'pimpinan') {
        allowedPaths = [...PIMPINAN_ALLOWED_RELATIVE_PATHS]
      } else if (userRole === 'unit_kerja') {
        const scope = resolveUnitKinerjaScope(authUser.value)
        const pathOnly = relativePath.split('?')[0] ?? relativePath
        if (PEMANTAUAN_SASARAN_INDEX_PATHS.some((p) => pathOnly === p || pathOnly === `${p}/`)) {
          return
        }
        allowedPaths = allowedRelativePathsForUnitScope(scope)
        if (relativePath.startsWith('/pemantauan-kinerja/rencana-aksi')) {
          return navigateTo(`/${userRole}/pemantauan-kinerja/sasaran-kegiatan`)
        }
      } else {
        allowedPaths = [
          '/dashboard',
          '/visi-misi-tujuan',
          '/sasaran-strategis',
          '/sasaran-program',
          '/sasaran-kegiatan',
          '/rencana-aksi',
          '/perencanaan/rencana-aksi',
          '/perjanjian-kinerja',
          '/pemantauan-kinerja/sasaran-kegiatan',
          '/pemantauan-kinerja/rencana-aksi',
          '/cascading',
          '/laporan/kinerja-triwulan',
          '/laporan/rencana-aksi',
          '/laporan/perjanjian-kinerja'
        ]
      }
      
      // Validate the route against the allowed paths list using startsWith for sub-pages
      const isAllowed = allowedPaths.some(allowed => {
        return relativePath === allowed || relativePath.startsWith(allowed + '/')
      })
      
      if (!isAllowed) {
        const fallback =
          userRole === 'unit_kerja'
            ? resolveUnitKinerjaScope(authUser.value).homePath
            : getRoleHomePath(userRole as RoleSlug)
        return navigateTo(`/${userRole}${fallback}`)
      }
    }
  }
})
