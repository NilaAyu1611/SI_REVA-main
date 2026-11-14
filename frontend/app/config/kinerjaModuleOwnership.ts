/**
 * Pemilik sub-modul di `components/kinerja/` (lintas tim).
 * File masih satu folder; peta ini untuk review PR & CODEOWNERS.
 */
import type { TeamFolder } from '@/config/roleDevelopmentMap'

export type KinerjaModuleKey = 'rencana_aksi' | 'sasaran_strategis' | 'sasaran_program_kegiatan' | 'shell'

export interface KinerjaModuleZone {
  key: KinerjaModuleKey
  label: string
  primaryTeam: TeamFolder
  reviewerTeams: TeamFolder[]
  files: string[]
}

const KINERJA = 'components/kinerja'

export const KINERJA_MODULE_OWNERSHIP: KinerjaModuleZone[] = [
  {
    key: 'rencana_aksi',
    label: 'Rencana Aksi (unit + verifikator)',
    primaryTeam: 'unit_kerja',
    reviewerTeams: ['verifikator', 'team-super-admin'],
    files: [
      `${KINERJA}/RencanaAksiListPage.vue`,
      `${KINERJA}/RencanaAksiDetailPage.vue`,
      `${KINERJA}/PerencanaanRaPaketWorkflowPanel.vue`,
    ],
  },
  {
    key: 'sasaran_strategis',
    label: 'Perencanaan Sasaran Strategis & PK usulan',
    primaryTeam: 'unit_kerja',
    reviewerTeams: ['verifikator'],
    files: [
      `${KINERJA}/PerencanaanSsUsulanPkForm.vue`,
      `${KINERJA}/PerencanaanSsLegend.vue`,
    ],
  },
  {
    key: 'sasaran_program_kegiatan',
    label: 'PK usulan program/kegiatan',
    primaryTeam: 'unit_kerja',
    reviewerTeams: ['verifikator'],
    files: [`${KINERJA}/KegiatanPkUsulanRiwayat.vue`],
  },
  {
    key: 'shell',
    label: 'Navigasi & metrik bersama modul kinerja',
    primaryTeam: 'team-shared',
    reviewerTeams: ['unit_kerja'],
    files: [
      `${KINERJA}/KinerjaModuleNav.vue`,
      `${KINERJA}/KinerjaModuleNotice.vue`,
      `${KINERJA}/KinerjaTargetMetric.vue`,
    ],
  },
]
