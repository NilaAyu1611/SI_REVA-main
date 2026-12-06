import type { AuthUser } from '~/composables/useAuthUser'
import { SIDEBAR_MENU_ROUTES } from '@/constants/sidebarMenuRoutes'

/** 0 = Kepala LAN (unit puncak) · SS saja, 1 = Setama/Deputi · SP, 2 = Eselon II · SK. */
export type UnitEselonLevel = 0 | 1 | 2

export type KinerjaMenuKey =
  | 'visi'
  | 'strategis'
  | 'program'
  | 'kegiatan'
  | 'rencana-aksi'

const PERENCANAAN_HREF: Record<KinerjaMenuKey, string> = {
  visi: SIDEBAR_MENU_ROUTES.visiMisiTujuan,
  strategis: SIDEBAR_MENU_ROUTES.sasaranStrategis,
  program: SIDEBAR_MENU_ROUTES.sasaranProgram,
  kegiatan: SIDEBAR_MENU_ROUTES.sasaranKegiatan,
  'rencana-aksi': SIDEBAR_MENU_ROUTES.perencanaanRencanaAksi,
}

const PEMANTAUAN_HREF: Record<Exclude<KinerjaMenuKey, 'visi' | 'rencana-aksi'>, string> = {
  strategis: SIDEBAR_MENU_ROUTES.pemantauanSasaranStrategis,
  program: SIDEBAR_MENU_ROUTES.pemantauanSasaranProgram,
  kegiatan: SIDEBAR_MENU_ROUTES.pemantauanSasaranKegiatan,
}

export type UnitKinerjaScope = {
  level: UnitEselonLevel | null
  perencanaanKeys: KinerjaMenuKey[]
  pemantauanKeys: Array<Exclude<KinerjaMenuKey, 'visi' | 'rencana-aksi'>>
  /** Halaman kerja utama per eselon (perencanaan); bukan menu Dashboard. */
  homePath: string
  label: string
}

function clampLevel(n: unknown): UnitEselonLevel | null {
  const v = Number(n)
  if (v === 0 || v === 1 || v === 2) return v
  return null
}

/** Level organisasi dari profil login (role assignment / permission). */
export function resolveAuthUnitLevel(user: AuthUser | null | undefined): UnitEselonLevel | null {
  if (!user) return null

  const ukKode = String(user.unit_kerja_kode ?? user.roles?.[0]?.unit_kerja_kode ?? '')
    .trim()
    .toUpperCase()
  if (ukKode === 'LAN') return 0

  const directLv = clampLevel(user.unit_level)
  if (directLv != null) return directLv

  for (const r of user.roles ?? []) {
    const kode = String(r.role_kode ?? '')
      .trim()
      .toLowerCase()
      .replace(/[\s-]+/g, '_')
    if (kode === 'unit_kerja' || kode === 'pimpinan') {
      const lv = clampLevel(r.unit_level)
      if (lv != null) return lv
    }
  }

  for (const p of user.permissions ?? []) {
    const lv = clampLevel(p.unit_level)
    if (lv != null) return lv
  }

  const uk = String(user.unit_kerja ?? '').trim().toLowerCase()
  if (uk.includes('deputi') || uk.includes('setama') || uk.includes('sekretariat utama')) return 1
  if (uk.includes('lembaga administrasi negara') || uk === 'lan' || uk === 'lembaga administrasi negara (lan)') {
    return 0
  }
  if (uk.includes('biro') || uk.includes('pusat') || uk.includes('balai')) return 2

  return null
}

const SCOPE_BY_LEVEL: Record<UnitEselonLevel, UnitKinerjaScope> = {
  0: {
    level: 0,
    label: 'Kepala LAN · Sasaran Strategis',
    homePath: SIDEBAR_MENU_ROUTES.sasaranStrategis,
    /** SS untuk sasaran kinerja; Rencana Aksi tetap di semua level (anchor SS). */
    perencanaanKeys: ['visi', 'strategis', 'rencana-aksi'],
    pemantauanKeys: ['strategis'],
  },
  1: {
    level: 1,
    label: 'Eselon I · Sasaran Program',
    homePath: SIDEBAR_MENU_ROUTES.sasaranProgram,
    /** VMT + SP; rencana aksi satu pola UI (hanya isi/anchor level beda). SK hanya Eselon II. */
    perencanaanKeys: ['visi', 'program', 'rencana-aksi'],
    pemantauanKeys: ['program'],
  },
  2: {
    level: 2,
    label: 'Eselon II · Sasaran Kegiatan',
    homePath: SIDEBAR_MENU_ROUTES.sasaranKegiatan,
    /** SK (usulan PK) terpisah dari menu Rencana Aksi perencanaan. */
    perencanaanKeys: ['visi', 'kegiatan', 'rencana-aksi'],
    /** Capaian RA tetap dalam kartu pemantauan SK. */
    pemantauanKeys: ['kegiatan'],
  },
}

/** Cakupan menu & home untuk role unit kerja / pimpinan di unit assigned. */
export function resolveUnitKinerjaScope(user: AuthUser | null | undefined): UnitKinerjaScope {
  const level = resolveAuthUnitLevel(user)
  if (level != null) return SCOPE_BY_LEVEL[level]

  return {
    level: null,
    label: 'Unit kerja',
    homePath: SIDEBAR_MENU_ROUTES.sasaranKegiatan,
    perencanaanKeys: ['visi', 'strategis', 'program', 'kegiatan', 'rencana-aksi'],
    /** RA pemantauan pakai route terpisah (bukan key PEMANTAUAN_HREF). */
    pemantauanKeys: ['strategis', 'program', 'kegiatan'],
  }
}

export function perencanaanHrefForKey(key: KinerjaMenuKey): string {
  return PERENCANAAN_HREF[key]
}

export function pemantauanHrefForKey(
  key: Exclude<KinerjaMenuKey, 'visi' | 'rencana-aksi'>,
): string {
  return PEMANTAUAN_HREF[key]
}

/** Path relatif (tanpa /[slug]) yang boleh diakses unit sesuai eselon. */
export function allowedRelativePathsForUnitScope(scope: UnitKinerjaScope): string[] {
  const base = [
    '/dashboard',
    '/cascading',
    '/laporan/kinerja-triwulan',
    '/laporan/kinerja-tahunan',
    '/laporan/rencana-aksi',
    '/laporan/perjanjian-kinerja',
    '/perjanjian-kinerja',
    '/pemantauan-kinerja/riwayat-laporan',
    '/pemantauan-kinerja/riwayat-laporan/versi',
    '/pemantauan-kinerja/riwayat-laporan/bandingkan',
    '/ubah-password',
    '/ganti-password',
  ]

  for (const key of scope.perencanaanKeys) {
    base.push(PERENCANAAN_HREF[key])
    if (key === 'kegiatan' || key === 'program' || key === 'strategis') {
      base.push(`${PERENCANAAN_HREF[key]}/add`)
      base.push(`${PERENCANAAN_HREF[key]}/edit`)
      base.push(`${PERENCANAAN_HREF[key]}/view`)
    }
  }
  if (scope.perencanaanKeys.includes('rencana-aksi')) {
    base.push('/perencanaan/rencana-aksi')
  }

  for (const key of scope.pemantauanKeys) {
    const href = PEMANTAUAN_HREF[key]
    if (!href) continue
    base.push(href)
    base.push(`${href}/add`)
    base.push(`${href}/edit`)
    base.push(`${href}/view`)
  }

  return [...new Set(base)]
}

const PERENCANAAN_CHILD: Record<
  KinerjaMenuKey,
  { label: string; icon: string }
> = {
  visi: { label: 'Visi, Misi, Tujuan', icon: 'IconFlag' },
  strategis: { label: 'Sasaran Strategis', icon: 'IconTargetArrow' },
  program: { label: 'Sasaran Program', icon: 'IconFocus2' },
  kegiatan: { label: 'Sasaran Kegiatan', icon: 'IconListDetails' },
  'rencana-aksi': { label: 'Rencana Aksi', icon: 'IconClipboardList' },
}

const PEMANTAUAN_CHILD: Record<
  Exclude<KinerjaMenuKey, 'visi' | 'rencana-aksi'>,
  { label: string; icon: string }
> = {
  strategis: { label: 'Sasaran Strategis', icon: 'IconTargetArrow' },
  program: { label: 'Sasaran Program', icon: 'IconFocus2' },
  kegiatan: { label: 'Sasaran Kegiatan', icon: 'IconListDetails' },
}

export function buildScopedPerencanaanChildren(scope: UnitKinerjaScope) {
  return scope.perencanaanKeys.map((key) => ({
    label: PERENCANAAN_CHILD[key].label,
    href: PERENCANAAN_HREF[key],
    icon: PERENCANAAN_CHILD[key].icon,
  }))
}

type PemantauanMenuKey = keyof typeof PEMANTAUAN_CHILD

function isPemantauanMenuKey(key: string): key is PemantauanMenuKey {
  return key in PEMANTAUAN_CHILD
}

export function buildScopedPemantauanChildren(scope: UnitKinerjaScope) {
  return scope.pemantauanKeys.filter(isPemantauanMenuKey).map((key) => ({
    label: PEMANTAUAN_CHILD[key].label,
    href: PEMANTAUAN_HREF[key],
    icon: PEMANTAUAN_CHILD[key].icon,
  }))
}

/** Tab KinerjaModuleNav pemantauan — sama cakupan dengan submenu sidebar. */
export function pemantauanNavKeysForScope(
  scope: UnitKinerjaScope,
): Array<Exclude<KinerjaMenuKey, 'visi' | 'rencana-aksi'>> {
  return scope.pemantauanKeys
}

/** Indeks pemantauan SS/SP/SK boleh dibuka semua role unit (konten difilter unit). */
export const PEMANTAUAN_SASARAN_INDEX_PATHS: string[] = [
  PEMANTAUAN_HREF.strategis,
  PEMANTAUAN_HREF.program,
  PEMANTAUAN_HREF.kegiatan,
]