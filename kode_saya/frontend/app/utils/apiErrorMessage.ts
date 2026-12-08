/** Ambil pesan error dari respons API Nuxt/$fetch (409, 400, dll.). */
export function extractApiErrorMessage(err: unknown, fallback = 'Terjadi kesalahan.'): string {
  if (!err || typeof err !== 'object') return fallback
  const o = err as {
    data?: { statusMessage?: string; message?: string }
    response?: { _data?: { statusMessage?: string; message?: string } }
    statusMessage?: string
    message?: string
  }
  return (
    o.data?.statusMessage ||
    o.data?.message ||
    o.response?._data?.statusMessage ||
    o.response?._data?.message ||
    o.statusMessage ||
    (typeof o.message === 'string' && !o.message.startsWith('[POST]') && !o.message.startsWith('[PUT]')
      ? o.message
      : '') ||
    fallback
  )
}
