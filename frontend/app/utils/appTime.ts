/** Waktu aplikasi — zona Indonesia (WIB) & tahun kalender berjalan. */

export const APP_TIMEZONE = 'Asia/Jakarta'

export function appNow(): Date {
  return new Date()
}

/** Komponen tanggal kalender menurut WIB (satu sumber untuk triwulan & jendela pengisian). */
export function jakartaCalendarParts(date: Date = appNow()): {
  year: number
  month: number
  day: number
} {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: APP_TIMEZONE,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  })
  const parts: { year?: number; month?: number; day?: number } = {}
  for (const p of fmt.formatToParts(date)) {
    if (p.type === 'year') parts.year = Number(p.value)
    else if (p.type === 'month') parts.month = Number(p.value)
    else if (p.type === 'day') parts.day = Number(p.value)
  }
  return {
    year: parts.year ?? date.getFullYear(),
    month: parts.month ?? date.getMonth() + 1,
    day: parts.day ?? date.getDate(),
  }
}

export function currentCalendarYear(): number {
  return jakartaCalendarParts().year
}

export function formatAppDateTime(
  input: string | number | Date,
  options?: { withSeconds?: boolean },
): string {
  const d = input instanceof Date ? input : new Date(input)
  if (Number.isNaN(d.getTime())) return String(input)
  return (
    d.toLocaleString('id-ID', {
      timeZone: APP_TIMEZONE,
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: options?.withSeconds === false ? undefined : '2-digit',
    }) + ' WIB'
  )
}