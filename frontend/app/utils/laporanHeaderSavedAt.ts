/** Waktu terakhir disimpan — dari ringkasan API laporan (camel/snake, ISO atau array Jackson). */

function coerceToIsoString(value: unknown): string | null {
  if (value == null) return null
  if (typeof value === 'string') {
    let raw = value.trim()
    if (!raw) return null
    if (raw.includes(' ') && !raw.includes('T')) {
      raw = raw.replace(' ', 'T')
    }
    const d = new Date(raw)
    return Number.isNaN(d.getTime()) ? null : d.toISOString()
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    const d = new Date(value)
    return Number.isNaN(d.getTime()) ? null : d.toISOString()
  }
  if (Array.isArray(value) && value.length >= 3) {
    const [y, m, d, h = 0, mi = 0, s = 0, nano = 0] = value.map((x) => Number(x))
    if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d)) return null
    const ms = Number.isFinite(nano) ? Math.floor(nano / 1_000_000) : 0
    const dt = new Date(y, m - 1, d, h, mi, s, ms)
    return Number.isNaN(dt.getTime()) ? null : dt.toISOString()
  }
  if (typeof value === 'object') {
    const o = value as Record<string, unknown>
    const year = Number(o.year)
    const month = Number(o.monthValue ?? o.month)
    const day = Number(o.dayOfMonth ?? o.day)
    if (Number.isFinite(year) && Number.isFinite(month) && Number.isFinite(day)) {
      const h = Number(o.hour ?? 0)
      const mi = Number(o.minute ?? 0)
      const s = Number(o.second ?? 0)
      const nano = Number(o.nano ?? 0)
      const ms = Number.isFinite(nano) ? Math.floor(nano / 1_000_000) : 0
      const dt = new Date(year, month - 1, day, h, mi, s, ms)
      return Number.isNaN(dt.getTime()) ? null : dt.toISOString()
    }
  }
  return null
}

/** Normalisasi baris ringkasan laporan dari API (unit + waktu simpan). */
export function normalizeLaporanSummaryHeader<T extends Record<string, unknown>>(row: T) {
  const unitKerja = String(row.unitKerja ?? row.unit_kerja ?? '').trim()
  const savedAt = resolveLaporanHeaderSavedAt(row)
  return {
    ...row,
    unitKerja: unitKerja || String(row.unitKerja ?? ''),
    ...(savedAt ? { savedAt, createdAt: savedAt } : {}),
  }
}

export function resolveLaporanHeaderSavedAt(row: unknown): string | null {
  if (!row || typeof row !== 'object') return null
  const r = row as Record<string, unknown>
  for (const key of [
    'savedAt',
    'saved_at',
    'updatedAt',
    'updated_at',
    'createdAt',
    'created_at',
  ]) {
    const iso = coerceToIsoString(r[key])
    if (iso) return iso
  }
  return null
}