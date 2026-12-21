/** Ambil pesan error dari respons API Nuxt/$fetch (409, 400, dll.). */
export function extractApiErrorMessage(err: unknown, fallback = 'Terjadi kesalahan.'): string {
  if (!err || typeof err !== 'object') return fallback
  const o = err as {
    data?: { statusMessage?: string; message?: string }
    response?: { _data?: { statusMessage?: string; message?: string } }
    statusMessage?: string
    message?: string
  }
  const dataMsg = o.data?.message || o.response?._data?.message
  if (typeof dataMsg === 'string' && dataMsg.trim()) return dataMsg.trim()

  const statusMsg =
    o.data?.statusMessage || o.response?._data?.statusMessage || o.statusMessage
  if (
    typeof statusMsg === 'string' &&
    statusMsg.trim() &&
    !/^(not found|bad request|unauthorized|forbidden|internal server error)$/i.test(statusMsg.trim())
  ) {
    return statusMsg.trim()
  }

  if (typeof dataMsg === 'string' && dataMsg.trim()) return dataMsg.trim()

  return (
    (typeof o.message === 'string' && !o.message.startsWith('[POST]') && !o.message.startsWith('[PUT]')
      ? o.message
      : '') ||
    (typeof statusMsg === 'string' ? statusMsg.trim() : '') ||
    fallback
  )
}
