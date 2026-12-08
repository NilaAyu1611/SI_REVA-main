import { SIDEBAR_MENU_ROUTES } from '@/constants/sidebarMenuRoutes'

/** Rute khusus role verifikator (terpisah dari tampilan unit). */
export const VERIFIKATOR_ROUTES = {
  verifikasiUsulanStrategis: SIDEBAR_MENU_ROUTES.verifikatorVerifikasiUsulanStrategis,
  /** @deprecated */
  verifikasiUsulanTargetPk: SIDEBAR_MENU_ROUTES.verifikatorVerifikasiUsulanTargetPk,
  verifikasiLaporanCapaian: SIDEBAR_MENU_ROUTES.verifikatorVerifikasiLaporan,
} as const
