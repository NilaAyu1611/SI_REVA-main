import type { LaporanTriwulan } from '@/utils/kinerjaIntegrationStore'
import { dispatchIntegrationChange } from '@/utils/kinerjaIntegrationStore'
import {
  defaultPemantauanTwCalendarYear,
  formatTwCalendarPeriodLabel,
  normalizeTwCalendarYear,
  PEMANTAUAN_TW_ORDER,
  type PemantauanTwCalendarYear,
} from '@/utils/pemantauanTwCalendar'

const LS_KEY = 'sireva_pemantauan_tw_kalender_v2'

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

function parseWindowsFromApi(raw: unknown): PemantauanTwCalendarYear | null {
  if (!raw || typeof raw !== 'object') return null
  const o = raw as Record<string, unknown>
  const windows = o.windows ?? o
  if (!windows || typeof windows !== 'object') return null
  const base = defaultPemantauanTwCalendarYear()
  const out = { ...base }
  for (const tw of PEMANTAUAN_TW_ORDER) {
    const w = (windows as Record<string, unknown>)[tw]
    if (!w || typeof w !== 'object') continue
    const row = w as Record<string, unknown>
    out[tw] = {
      capaianBulanMulai: Number(row.capaianBulanMulai ?? row.capaian_bulan_mulai ?? base[tw].capaianBulanMulai),
      capaianBulanAkhir: Number(row.capaianBulanAkhir ?? row.capaian_bulan_akhir ?? base[tw].capaianBulanAkhir),
      pengisianBulanMulai: Number(row.pengisianBulanMulai ?? row.pengisian_bulan_mulai ?? base[tw].pengisianBulanMulai),
      pengisianHariMulai: Number(row.pengisianHariMulai ?? row.pengisian_hari_mulai ?? base[tw].pengisianHariMulai),
      pengisianBulanAkhir: Number(row.pengisianBulanAkhir ?? row.pengisian_bulan_akhir ?? base[tw].pengisianBulanAkhir),
      pengisianHariAkhir: Number(row.pengisianHariAkhir ?? row.pengisian_hari_akhir ?? base[tw].pengisianHariAkhir),
    }
  }
  return out
}

export function getPemantauanTwCalendarCached(tahun: number): PemantauanTwCalendarYear {
  const mem = memoryCache.get(tahun)
  if (mem) return mem
  const local = readLocalAll()[String(tahun)]
  if (local) {
    const norm = normalizeTwCalendarYear(local, tahun)
    memoryCache.set(tahun, norm)
    return norm
  }
  const def = defaultPemantauanTwCalendarYear()
  memoryCache.set(tahun, def)
  return def
}

export async function loadPemantauanTwCalendar(tahun: number): Promise<PemantauanTwCalendarYear> {
  if (!Number.isFinite(tahun)) return defaultPemantauanTwCalendarYear()
  const pending = inflight.get(tahun)
  if (pending) return pending

  const promise = (async () => {
    try {
      const raw = await $fetch<unknown>(`/api/pemantauan-tw-kalender?tahun=${tahun}`)
      const parsed = parseWindowsFromApi(raw)
      if (parsed) {
        const norm = normalizeTwCalendarYear(parsed, tahun)
        memoryCache.set(tahun, norm)
        const all = readLocalAll()
        all[String(tahun)] = norm
        writeLocalAll(all)
        return norm
      }
    } catch {
      /* API / migrasi belum siap — pakai cache lokal atau default */
    }
    return getPemantauanTwCalendarCached(tahun)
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
): Promise<void> {
  const norm = normalizeTwCalendarYear(windows, tahun)
  memoryCache.set(tahun, norm)
  const all = readLocalAll()
  all[String(tahun)] = norm
  writeLocalAll(all)

  try {
    await $fetch('/api/pemantauan-tw-kalender', {
      method: 'PUT',
      body: { tahun, windows: norm },
    })
  } catch {
    /* Tetap simpan lokal bila backend belum tersedia */
  }

  dispatchIntegrationChange('pemantauan-tw-calendar')
}

export function resetPemantauanTwCalendarLocal(tahun: number) {
  const def = defaultPemantauanTwCalendarYear()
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
    map[tw] = formatTwCalendarPeriodLabel(tw, cal[tw])
  }
  return map
}