/** Fallback jika API pengaturan belum dimuat (seed awal sistem). */

export const ESELON_I_FALLBACK = 'veteran'
export const ESELON_II_FALLBACK = 'Pejompongan'

/** @deprecated gunakan {@link useEselonPasswordSettings} */
export const ESELON_I_PASSWORD = ESELON_I_FALLBACK
/** @deprecated gunakan {@link useEselonPasswordSettings} */
export const ESELON_II_PASSWORD = ESELON_II_FALLBACK

export function defaultPasswordForUnitLevel(level: number | null | undefined): string {
  if (level === 2) return ESELON_II_FALLBACK
  return ESELON_I_FALLBACK
}

export function eselonLabelForUnitLevel(level: number | null | undefined): string {
  if (level === 2) return 'Eselon II'
  return 'Eselon I'
}
