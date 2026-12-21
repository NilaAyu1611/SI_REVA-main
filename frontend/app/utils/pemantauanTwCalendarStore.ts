import type { LaporanTriwulan } from '@/utils/kinerjaIntegrationStore'
import { dispatchIntegrationChange } from '@/utils/kinerjaIntegrationStore'
import {
  defaultPemantauanTwCalendarYear,
  formatTwCalendarPeriodLabel,
  migrateLegacyTwWindow,
  normalizeTwCalendarYear,
  PEMANTAUAN_TW_ORDER,
  type PemantauanTwCalendarYear,
} from '@/utils/pemantauanTwCalendar'

const LS_KEY = 'sireva_pemantauan_tw_kalender_v4'

const memoryCache = new Map<number, PemantauanTwCalendarYear>()
const inflight = new Map<number, Promise<PemantauanTwCalendarYear>>()

function readLocalAll(): Record<string, PemantauanTwCalendarYear> {
  if (import.meta.server) return {}
  try {
    const raw = localStorage.getItem(LS_KEY)
    if (!raw) return {}
    return JSON.parse(raw) as Record<string, PemantauanTwCalendarYear>
  } catch {
    return {}
  }
}

function writeLocalAll(data: Record<string, PemantauanTwCalendarYear>) {
  if (import.meta.server) return
  localStorage.setItem(LS_KEY, JSON.stringify(data))
}

function parseWindowsFromApi(raw: unknown, tahun: number): PemantauanTwCalendarYear | null {
  if (!raw || typeof raw !== 'object') return null
  const o = raw as Record<string, unknown>
  const windows = o.windows ?? o
  if (!windows || typeof windows !== 'object') return null
  const base = defaultPemantauanTwCalendarYear(tahun)
  const out = { ...base }
  for (const tw of PEMANTAUAN_TW_ORDER) {
    const w = (windows as Record<string, unknown>)[tw]
    if (!w || typeof w !== 'object') continue
    out[tw] = migrateLegacyTwWindow(w as Record<string, unknown>, tahun, base[tw])
  }
  return out
}

export function getPemantauanTwCalendarCached(tahun: number): PemantauanTwCalendarYear {
  const mem = memoryCache.get(tahun)
  if (mem) return mem
  return defaultPemantauanTwCalendarYear(tahun)
}

function calendarFromLocal(tahun: number): PemantauanTwCalendarYear | null {
  const row = readLocalAll()[String(tahun)]
  if (!row) return null
  try {
    return normalizeTwCalendarYear(row, tahun)
  } catch {
    return null
  }
}

export async function loadPemantauanTwCalendar(tahun: number): Promise<PemantauanTwCalendarYear> {
  if (!Number.isFinite(tahun)) return defaultPemantauanTwCalendarYear()
  const pending = inflight.get(tahun)
  if (pending) return pending

  const promise = (async () => {
    try {
      const raw = await $fetch<unknown>(`/api/pemantauan-tw-kalender?tahun=${tahun}`)
      const parsed = parseWindowsFromApi(raw, tahun)
      if (parsed) {
        const norm = normalizeTwCalendarYear(parsed, tahun)
        memoryCache.set(tahun, norm)
        const all = readLocalAll()
        all[String(tahun)] = norm
        writeLocalAll(all)
        return norm
      }
    } catch {
      const local = calendarFromLocal(tahun)
      if (local) {
        memoryCache.set(tahun, local)
        return local
      }
    }
    return defaultPemantauanTwCalendarYear(tahun)
  })()

  inflight.set(tahun, promise)
  try {
    return await promise
  } finally {
    inflight.delete(tahun)
  }
}

export async function savePemantauanTwCalendar(
  tahun: number,
  windows: PemantauanTwCalendarYear,
): Promise<PemantauanTwCalendarYear> {
  const norm = normalizeTwCalendarYear(windows, tahun)
  let persisted = norm

  try {
    const raw = await $fetch<unknown>('/api/pemantauan-tw-kalender', {
      method: 'PUT',
      body: { tahun, windows: norm },
    })
    const parsed = parseWindowsFromApi(raw, tahun)
    if (parsed) persisted = normalizeTwCalendarYear(parsed, tahun)
  } catch (err: unknown) {
    const hint =
      'Kalender tidak tersimpan di server (tanggal akan kembali ke pola standar setelah muat ulang). ' +
      'Pastikan backend (8081) aktif dan migrasi database `0025_pemantauan_tw_kalender.sql` sudah dijalankan.'
    const msg =
      err && typeof err === 'object' && 'message' in err
        ? String((err as { message?: string }).message)
        : ''
    throw new Error(msg ? `${hint} (${msg})` : hint)
  }

  memoryCache.set(tahun, persisted)
  const all = readLocalAll()
  all[String(tahun)] = persisted
  writeLocalAll(all)
  inflight.delete(tahun)

  dispatchIntegrationChange('pemantauan-tw-calendar')
  return persisted
}

export function resetPemantauanTwCalendarLocal(tahun: number) {
  const def = defaultPemantauanTwCalendarYear(tahun)
  memoryCache.set(tahun, def)
  const all = readLocalAll()
  delete all[String(tahun)]
  writeLocalAll(all)
  dispatchIntegrationChange('pemantauan-tw-calendar')
}

export function getTwPeriodLabelsForYear(tahun: number): Record<LaporanTriwulan, string> {
  const cal = getPemantauanTwCalendarCached(tahun)
  const map = {} as Record<LaporanTriwulan, string>
  for (const tw of PEMANTAUAN_TW_ORDER) {
    map[tw] = formatTwCalendarPeriodLabel(tw, cal[tw], tahun)
  }
  return map
}