import type { KinerjaNavKey } from '@/constants/kinerjaModuleNav'
import { SIDEBAR_MENU_ROUTES } from '@/constants/sidebarMenuRoutes'

export type VerifikatorPerencanaanLevelKey = KinerjaNavKey

export type VerifikatorPerencanaanLevelMeta = {
  key: VerifikatorPerencanaanLevelKey
  pageTitle: string
  verifyObjectLabel: string
  verifyUsulanActive: boolean
  fetchPath: string | null
  unitPlanningPath: string
  integrationNote: string
}

export const VERIFIKATOR_PERENCANAAN_LEVEL: Record<
  VerifikatorPerencanaanLevelKey,
  VerifikatorPerencanaanLevelMeta
> = {
  strategis: {
    key: 'strategis',
    pageTitle: 'Verifikasi usulan · Sasaran strategis',
    verifyObjectLabel: 'Target PK per indikator sasaran strategis (SS)',
    verifyUsulanActive: true,
    fetchPath: '/api/perencanaan/strategis/pk-usulan',
    unitPlanningPath: SIDEBAR_MENU_ROUTES.sasaranStrategis,
    integrationNote:
      'Setelah disetujui, Target PK tersimpan dan menjadi acuan pemantauan capaian SS.',
  },
  program: {
    key: 'program',
    pageTitle: 'Verifikasi usulan · Sasaran program',
    verifyObjectLabel: 'Target / usulan indikator sasaran program (IKSP)',
    verifyUsulanActive: true,
    fetchPath: '/api/sasaran-program',
    unitPlanningPath: SIDEBAR_MENU_ROUTES.sasaranProgram,
    integrationNote:
      'Setelah disetujui, Target PK program tersimpan dan menjadi acuan pemantauan sasaran program.',
  },
  kegiatan: {
    key: 'kegiatan',
    pageTitle: 'Verifikasi usulan · Sasaran kegiatan',
    verifyObjectLabel: 'Target sasaran kegiatan (SK) & indikator unit',
    verifyUsulanActive: true,
    fetchPath: '/api/sasaran-kegiatan',
    unitPlanningPath: SIDEBAR_MENU_ROUTES.sasaranKegiatan,
    integrationNote: 'Penjabaran dari program/SS yang sudah disetujui.',
  },
  'rencana-aksi': {
    key: 'rencana-aksi',
    pageTitle: 'Verifikasi usulan · Rencana aksi',
    verifyObjectLabel:
      'Setelah target PK sasaran kegiatan disetujui, unit mengisi aktivitas lalu mengajukan ke verifikator per indikator — tinjau, setujui, atau tolak.',
    verifyUsulanActive: true,
    fetchPath: '/api/sasaran-kegiatan',
    unitPlanningPath: SIDEBAR_MENU_ROUTES.perencanaanRencanaAksi,
    integrationNote:
      'Indikator SS/SP/SK dengan PK disetujui. Aktivitas dari API rencana aksi; status ajuan paket dari database (`/api/perencanaan/rencana-aksi/paket-usulan`).',
  },
}
