import {
  ESELON_I_FALLBACK,
  ESELON_II_FALLBACK,
  eselonLabelForUnitLevel,
} from '@/utils/eselonDefaultPassword'

export type EselonPasswordTier = {
  label: string
  password: string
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
    if (level === 2) {
      return data.value?.eselon_ii?.password?.trim() || ESELON_II_FALLBACK
    }
    return data.value?.eselon_i?.password?.trim() || ESELON_I_FALLBACK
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
