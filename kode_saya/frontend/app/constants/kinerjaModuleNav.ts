import { SIDEBAR_MENU_ROUTES } from '@/constants/sidebarMenuRoutes'

export type KinerjaNavKey = 'strategis' | 'program' | 'kegiatan' | 'rencana-aksi'
export type KinerjaNavMode = 'perencanaan' | 'pemantauan' | 'verifikasi' | 'verifikasi-laporan'

const PERENCANAAN: Record<KinerjaNavKey, { label: string; path: string; hint: string }> = {
  strategis: {
    label: 'Sasaran Strategis',
    path: SIDEBAR_MENU_ROUTES.sasaranStrategis,
    hint: 'Target Renstra tingkat lembaga',
  },
  program: {
    label: 'Sasaran Program',
    path: SIDEBAR_MENU_ROUTES.sasaranProgram,
    hint: 'Penjabaran program & IKSP',
  },
  kegiatan: {
    label: 'Sasaran Kegiatan',
    path: SIDEBAR_MENU_ROUTES.sasaranKegiatan,
    hint: 'SK & indikator kegiatan unit',
  },
  'rencana-aksi': {
    label: 'Rencana Aksi',
    path: SIDEBAR_MENU_ROUTES.perencanaanRencanaAksi,
    hint: 'Aktivitas operasional Renstra',
  },
}

const PEMANTAUAN: Record<KinerjaNavKey, { label: string; path: string; hint: string }> = {
  strategis: {
    label: 'Sasaran Strategis',
    path: SIDEBAR_MENU_ROUTES.pemantauanSasaranStrategis,
    hint: 'Capaian & analisa SS',
  },
  program: {
    label: 'Sasaran Program',
    path: SIDEBAR_MENU_ROUTES.pemantauanSasaranProgram,
    hint: 'Realisasi vs target program',
  },
  kegiatan: {
    label: 'Sasaran Kegiatan',
    path: SIDEBAR_MENU_ROUTES.pemantauanSasaranKegiatan,
    hint: 'Capaian indikator & realisasi rencana aksi per TW',
  },
  'rencana-aksi': {
    label: 'Rencana Aksi',
    path: SIDEBAR_MENU_ROUTES.pemantauanRencanaAksi,
    hint: 'Capaian aktivitas RA',
  },
}

const VERIFIKASI: Record<
  KinerjaNavKey,
  { label: string; path: string; hint: string; verifyUsulanActive: boolean }
> = {
  strategis: {
    label: 'Sasaran Strategis',
    path: SIDEBAR_MENU_ROUTES.verifikatorVerifikasiUsulanStrategis,
    hint: '',
    verifyUsulanActive: true,
  },
  program: {
    label: 'Sasaran Program',
    path: SIDEBAR_MENU_ROUTES.verifikatorVerifikasiUsulanProgram,
    hint: '',
    verifyUsulanActive: true,
  },
  kegiatan: {
    label: 'Sasaran Kegiatan',
    path: SIDEBAR_MENU_ROUTES.verifikatorVerifikasiUsulanKegiatan,
    hint: '',
    verifyUsulanActive: true,
  },
  'rencana-aksi': {
    label: 'Rencana Aksi',
    path: SIDEBAR_MENU_ROUTES.verifikatorVerifikasiUsulanRencanaAksi,
    hint: '',
    verifyUsulanActive: true,
  },
}

const VERIFIKASI_LAPORAN: Record<
  KinerjaNavKey,
  { label: string; path: string; hint: string; verifyUsulanActive?: boolean }
> = {
  strategis: {
    label: 'Sasaran Strategis',
    path: SIDEBAR_MENU_ROUTES.verifikatorVerifikasiLaporanStrategis,
    hint: 'Verifikasi laporan capaian SS',
    verifyUsulanActive: true,
  },
  program: {
    label: 'Sasaran Program',
    path: SIDEBAR_MENU_ROUTES.verifikatorVerifikasiLaporanProgram,
    hint: 'Verifikasi laporan program',
    verifyUsulanActive: true,
  },
  kegiatan: {
    label: 'Sasaran Kegiatan',
    path: SIDEBAR_MENU_ROUTES.verifikatorVerifikasiLaporanKegiatan,
    hint: 'Indikator, capaian, RA — per triwulan',
    verifyUsulanActive: true,
  },
  'rencana-aksi': {
    label: 'Rencana Aksi',
    path: SIDEBAR_MENU_ROUTES.verifikatorVerifikasiLaporanRencanaAksi,
    hint: 'Verifikasi capaian RA',
    verifyUsulanActive: true,
  },
}

const PEMANTAUAN_NAV_KEYS: KinerjaNavKey[] = ['strategis', 'program', 'kegiatan']
const VERIFIKASI_LAPORAN_NAV_KEYS: KinerjaNavKey[] = ['strategis', 'program', 'kegiatan']
const FULL_NAV_KEYS: KinerjaNavKey[] = ['strategis', 'program', 'kegiatan', 'rencana-aksi']

export function kinerjaModuleNavItems(mode: KinerjaNavMode, slug: string) {
  const map =
    mode === 'perencanaan'
      ? PERENCANAAN
      : mode === 'pemantauan'
        ? PEMANTAUAN
        : mode === 'verifikasi-laporan'
          ? VERIFIKASI_LAPORAN
          : VERIFIKASI
  const keys =
    mode === 'pemantauan'
      ? PEMANTAUAN_NAV_KEYS
      : mode === 'verifikasi-laporan'
        ? VERIFIKASI_LAPORAN_NAV_KEYS
        : FULL_NAV_KEYS
  return keys.map((key) => ({
    key,
    ...map[key],
    href: `/${slug}${map[key].path}`,
    verifyUsulanActive:
      'verifyUsulanActive' in map[key]
        ? (map[key] as { verifyUsulanActive?: boolean }).verifyUsulanActive
        : undefined,
  }))
}
