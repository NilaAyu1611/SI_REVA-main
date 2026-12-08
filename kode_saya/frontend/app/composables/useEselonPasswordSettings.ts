import {
  ESELON_I_FALLBACK,
  ESELON_II_FALLBACK,
  eselonLabelForUnitLevel,
} from '@/utils/eselonDefaultPassword'

export type EselonPasswordTier = {
  label: string
  password?: string
  password_configured?: boolean
  description: string
}

export type EselonPasswordSettingsDto = {
  eselon_i: EselonPasswordTier
  eselon_ii: EselonPasswordTier
}

export function useEselonPasswordSettings() {
  const { data, pending, error, refresh } = useFetch<EselonPasswordSettingsDto>(
    '/api/settings/eselon-passwords',
    { key: 'eselon-password-settings', default: () => null },
  )

  function defaultPasswordForUnitLevel(level: number | null | undefined): string {
    // Password operasional tidak lagi dikirim dari API; reset/kosongkan field memakai nilai server saat simpan.
    if (level === 2) {
      return ESELON_II_FALLBACK
    }
    return ESELON_I_FALLBACK
  }

  return {
    settings: data,
    pending,
    error,
    refresh,
    defaultPasswordForUnitLevel,
    eselonLabelForUnitLevel,
  }
}
