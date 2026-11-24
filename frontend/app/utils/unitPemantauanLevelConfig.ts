import type { KinerjaIntegrationLevel } from '@/utils/kinerjaIntegrationStore'
import type { SasaranLevel } from '@/utils/masterSasaranDisplay'
import type { KinerjaPlanningLevel } from '@/utils/kinerjaMasterBridge'

export type UnitPemantauanLevel = 'strategis' | 'program' | 'kegiatan'

export type UnitPemantauanLevelMeta = {
  integrationLevel: KinerjaIntegrationLevel
  planningLevel: KinerjaPlanningLevel
  sasaranLevel: SasaranLevel
  title: string
  emptyPerencanaanHint: string
  masterListApi: string
  masterUnitApi: (unitKerjaId: number) => string
  layerTag: 'ss' | 'sp' | 'sk'
  defaultSasaranKode: string
  showRencanaAksi: boolean
  filterByLoggedUnit: boolean
  /** GET daftar laporan pemantauan tahun Renstra */
  pemantauanApi: string
}

export const UNIT_PEMANTAUAN_LEVEL: Record<UnitPemantauanLevel, UnitPemantauanLevelMeta> = {
  strategis: {
    integrationLevel: 'strategis',
    planningLevel: 'strategis',
    sasaranLevel: 'SS',
    title: 'Pemantauan Sasaran Strategis',
    emptyPerencanaanHint:
      'Setujui Target PK dan paket Rencana Aksi (verifikator) di Perencanaan → Sasaran Strategis, lalu muat ulang halaman ini.',
    masterListApi: '/api/sasaran-strategis',
    masterUnitApi: () => '/api/sasaran-strategis',
    layerTag: 'ss',
    defaultSasaranKode: 'SS',
    showRencanaAksi: true,
    filterByLoggedUnit: false,
    pemantauanApi: '/api/pemantauan-sasaran-strategis',
  },
  program: {
    integrationLevel: 'program',
    planningLevel: 'program',
    sasaranLevel: 'SP',
    title: 'Pemantauan Sasaran Program',
    emptyPerencanaanHint:
      'Setujui Target PK dan paket Rencana Aksi di Perencanaan → Sasaran Program, lalu muat ulang halaman ini.',
    masterListApi: '/api/sasaran-program',
    masterUnitApi: (uid) => `/api/sasaran-program/unit-kerja/${uid}`,
    layerTag: 'sp',
    defaultSasaranKode: 'SP',
    showRencanaAksi: true,
    filterByLoggedUnit: true,
    pemantauanApi: '/api/pemantauan-program',
  },
  kegiatan: {
    integrationLevel: 'kegiatan',
    planningLevel: 'kegiatan',
    sasaranLevel: 'SK',
    title: 'Pemantauan Sasaran Kegiatan',
    emptyPerencanaanHint:
      'Setujui usulan Target PK di Perencanaan → Sasaran Kegiatan terlebih dahulu.',
    masterListApi: '/api/sasaran-kegiatan',
    masterUnitApi: (uid) => `/api/sasaran-kegiatan/unit-kerja/${uid}`,
    layerTag: 'sk',
    defaultSasaranKode: 'SK',
    showRencanaAksi: true,
    filterByLoggedUnit: true,
    pemantauanApi: '/api/pemantauan-kegiatan',
  },
}