/** Waktu aplikasi — zona Indonesia (WIB) & tahun kalender berjalan. */

export const APP_TIMEZONE = 'Asia/Jakarta'

export function appNow(): Date {
  return new Date()
}

export function currentCalendarYear(): number {
  return appNow().getFullYear()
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