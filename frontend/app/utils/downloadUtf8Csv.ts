/** Unduh CSV UTF-8 dengan BOM (bisa dibuka di Excel). */
export function downloadUtf8Csv(
  filename: string,
  headers: string[],
  rows: string[][],
  delimiter = ';',
): void {
  const escape = (cell: string) => {
    const s = String(cell ?? '')
    if (new RegExp(`[${delimiter}"\\n\\r]`).test(s)) {
      return `"${s.replace(/"/g, '""')}"`
    }
    return s
  }
  const lines = [
    headers.map(escape).join(delimiter),
    ...rows.map((r) => r.map(escape).join(delimiter)),
  ]
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.rel = 'noopener'
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}