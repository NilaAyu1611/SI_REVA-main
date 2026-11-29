/**
 * Peta kepemilikan pengembangan frontend per role.
 * Dipakai dokumentasi, CI (opsional), dan asisten kode — bukan runtime RBAC.
 */
import type { RoleSlug } from '@/utils/roles'

/** Root pengembangan: layer `roles/*` atau route group `app/pages/(…)/`. */
export type TeamFolder =
  | 'superAdmin'
  | 'userAdmin'
  | 'common'
  | 'verifikator'
  | 'unit_kerja'

export interface RoleDevelopmentZone {
  slug: RoleSlug
  label: string
  teamFolder: TeamFolder
  /** Path halaman relatif ke `pages/[slug]/` (tanpa `(team-*)`) */
  pagePathPrefixes: string[]
  componentDirs: string[]
  composables: string[]
  alsoUsedBy?: RoleSlug[]
}

export const ROLE_DEVELOPMENT_ZONES: RoleDevelopmentZone[] = [
  {
    slug: 'super_admin',
    label: 'Super Admin',
    teamFolder: 'superAdmin',
    pagePathPrefixes: [
      '/master-visi-misi-tujuan',
      '/master-sasaran-strategis',
      '/master-sasaran-program',
      '/master-sasaran-kegiatan',
      '/master-rencana-aksi',
      '/pengaturan-password-eselon',
      '/verifikasi-usulan',
      '/verifikasi-laporan',
      '/verifikasi-usulan-target-pk',
      '/verifikator/verifikasi-usulan',
      '/verifikator/verifikasi-laporan',
    ],
    componentDirs: ['components/superadmin', 'components/master'],
    composables: [
      'composables/useEselonPasswordSettings.ts',
      'composables/usePerencanaanSsAccess.ts',
      'composables/usePerencanaanSsBaseline.ts',
      'composables/usePerencanaanSsPkTargets.ts',
    ],
    alsoUsedBy: ['verifikator'],
  },
  {
    slug: 'user_admin',
    label: 'User Admin',
    teamFolder: 'userAdmin',
    pagePathPrefixes: [
      '/master-user',
      '/master-unit-kerja',
      '/kelola-periode',
      '/kelola-periode-tahunan',
      '/kelola-kalender-triwulan',
    ],
    componentDirs: ['components/user'],
    composables: [],
  },
  {
    slug: 'verifikator',
    label: 'Verifikator',
    teamFolder: 'verifikator',
    pagePathPrefixes: [
      '/visi-misi-tujuan',
      '/verifikasi-usulan',
      '/verifikasi-laporan',
      '/verifikasi-usulan-target-pk',
      '/verifikator/verifikasi-usulan',
      '/verifikator/verifikasi-laporan',
      '/verifikator/verifikasi-usulan-target-pk',
      '/laporan',
    ],
    componentDirs: ['roles/verifikator', 'components/kinerja'],
    composables: [
      'roles/verifikator/app/composables/useVerifikatorLevelInputAccess.ts',
      'roles/verifikator/app/composables/useVerifikatorLaporanUsulan.ts',
      'roles/verifikator/app/composables/useVerifikatorPkInputAccess.ts',
      'roles/verifikator/app/composables/useVerifikatorLevelUsulan.ts',
      'roles/verifikator/app/composables/useVerifikatorVerifyPage.ts',
      'composables/useVisiMisiTujuanReadonly.ts',
    ],
    alsoUsedBy: ['super_admin'],
  },
  {
    slug: 'unit_kerja',
    label: 'Unit Kerja',
    teamFolder: 'unit_kerja',
    pagePathPrefixes: [
      '/perencanaan',
      '/pemantauan-kinerja',
      '/sasaran-strategis',
      '/sasaran-program',
      '/sasaran-kegiatan',
      '/rencana-aksi',
      '/perjanjian-kinerja',
      '/visi-misi-tujuan',
      '/laporan',
    ],
    componentDirs: ['roles/unit_kerja', 'components/kinerja'],
    composables: [
      'roles/unit_kerja/app/composables/usePerencanaanAccess.ts',
      'roles/unit_kerja/app/composables/useKinerjaIntegrationSync.ts',
      'roles/unit_kerja/app/composables/useRencanaAksiModule.ts',
      'roles/unit_kerja/app/composables/useVisiMisiTujuanReadonly.ts',
    ],
    alsoUsedBy: ['pimpinan'],
  },
  {
    slug: 'pimpinan',
    label: 'Pimpinan',
    teamFolder: 'unit_kerja',
    pagePathPrefixes: [
      '/perencanaan',
      '/pemantauan-kinerja',
      '/sasaran-strategis',
      '/sasaran-program',
      '/sasaran-kegiatan',
      '/rencana-aksi',
      '/perjanjian-kinerja',
      '/visi-misi-tujuan',
      '/laporan',
    ],
    componentDirs: ['roles/unit_kerja', 'components/kinerja'],
    composables: [
      'roles/unit_kerja/app/composables/usePerencanaanAccess.ts',
      'roles/unit_kerja/app/composables/useKinerjaIntegrationSync.ts',
      'roles/unit_kerja/app/composables/useVisiMisiTujuanReadonly.ts',
    ],
    alsoUsedBy: ['unit_kerja'],
  },
]

export const SHARED_SHELL_PATHS = {
  teamFolder: 'common' as const,
  pages: ['/dashboard', '/', '/cascading', '/ganti-password', '/ubah-password'],
  componentDirs: [
    'components/UI',
    'components/kinerja',
    'roles/unit_kerja/app/components/pemantauan',
    'components/Sidebar.vue',
    'components/Header.vue',
    'components/Topbar.vue',
  ],
  composables: ['composables/useSidebarMenu.ts', 'composables/useAuthUser.ts'],
  middleware: ['middleware/auth.global.ts'],
  utils: ['utils/roles.ts', 'utils/unitKinerjaScope.ts'],
}

export function teamFolderForRole(slug: RoleSlug): TeamFolder {
  const zone = ROLE_DEVELOPMENT_ZONES.find((z) => z.slug === slug)
  return zone?.teamFolder ?? 'unit_kerja'
}

/** Path file halaman relatif ke `frontend/`. */
export function pagesRootForTeam(team: TeamFolder): string {
  if (team === 'verifikator') return 'roles/verifikator/app/pages/[slug]/'
  if (team === 'unit_kerja') return 'roles/unit_kerja/app/pages/[slug]/'
  return `app/pages/[slug]/(${team})/`
}
