import type { UseFetchOptions } from '#app'

/** Opsi useFetch untuk cascading di beranda (tamu tanpa sesi). */
export function cascadingPublicUseFetchOptions<T>(
  defaultValue: () => T,
): Pick<UseFetchOptions<T>, 'lazy' | 'server' | 'credentials' | 'default'> {
  return {
    lazy: true,
    server: false,
    credentials: 'include',
    default: defaultValue,
  }
}

export function cascadingApiErrorMessage(err: unknown): string | null {
  if (!err || typeof err !== 'object') return null
  const code = (err as { statusCode?: number }).statusCode
  const msg = String((err as { statusMessage?: string }).statusMessage ?? '').trim()
  if (code === 401) {
    return 'Data cascading tidak bisa dimuat: API masih meminta login. Deploy backend terbaru ke server API lalu restart layanan (filter baca publik cascading).'
  }
  if (code === 500 && msg) return msg
  if (code === 500) {
    return 'Server API tidak siap. Periksa database PostgreSQL dan migrasi di lingkungan backend.'
  }
  if (msg) return msg
  if (code) return `Gagal memuat data cascading (HTTP ${code}).`
  return 'Gagal memuat data cascading. Periksa koneksi ke API backend.'
}