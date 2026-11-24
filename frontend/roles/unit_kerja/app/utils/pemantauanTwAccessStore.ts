import type { KinerjaIntegrationLevel, LaporanTriwulan } from '@/utils/kinerjaIntegrationStore'
import { dispatchIntegrationChange } from '@/utils/kinerjaIntegrationStore'

export type PemantauanTwAccessState = {
  /** Verifikator: paksa buka pengisian TW (termasuk masa lalu/depan). */
  twPaksaBuka: Partial<Record<LaporanTriwulan, boolean>>
  /** Verifikator: jendela revisi TW yang sudah ditutup (unit dengan status ditolak). */
  revBuka: Partial<Record<LaporanTriwulan, boolean>>
  /** Verifikator: kunci TW (tidak bisa dibuka unit). */
  twPaksaKunci: Partial<Record<LaporanTriwulan, boolean>>
}

const LS_KEY = 'sireva_pemantauan_tw_access_v1'
const API_PATH = '/api/pemantauan-tw-access'

const memoryCache = new Map<string, PemantauanTwAccessState>()
const inflight = new Map<string, Promise<PemantauanTwAccessState>>()

function scopeKey(level: KinerjaIntegrationLevel, tahun: number): string {
  return `${level}-${tahun}`
}

function readAll(): Record<string, PemantauanTwAccessState> {
  if (import.meta.server) return {}
  try {
    const raw = localStorage.getItem(LS_KEY)
    if (!raw) return {}
    return JSON.parse(raw) as Record<string, PemantauanTwAccessState>
  } catch {
    return {}
  }
}

function writeAll(data: Record<string, PemantauanTwAccessState>) {
  if (import.meta.server) return
  localStorage.setItem(LS_KEY, JSON.stringify(data))
}

const emptyState = (): PemantauanTwAccessState => ({
  twPaksaBuka: {},
  revBuka: {},
  twPaksaKunci: {},
})

function normalizeState(raw: unknown): PemantauanTwAccessState | null {
  if (!raw || typeof raw !== 'object') return null
  const o = raw as Record<string, unknown>
  const pick = (key: string): Partial<Record<LaporanTriwulan, boolean>> => {
    const m = o[key]
    if (!m || typeof m !== 'object') return {}
    return { ...(m as Partial<Record<LaporanTriwulan, boolean>>) }
  }
  return {
    twPaksaBuka: pick('twPaksaBuka'),
    revBuka: pick('revBuka'),
    twPaksaKunci: pick('twPaksaKunci'),
  }
}

function cacheKey(level: KinerjaIntegrationLevel, tahun: number): string {
  return scopeKey(level, tahun)
}

export function getPemantauanTwAccess(
  level: KinerjaIntegrationLevel,
  tahun: number,
): PemantauanTwAccessState {
  const key = cacheKey(level, tahun)
  const mem = memoryCache.get(key)
  if (mem) {
    return {
      twPaksaBuka: { ...mem.twPaksaBuka },
      revBuka: { ...mem.revBuka },
      twPaksaKunci: { ...mem.twPaksaKunci },
    }
  }
  const st = readAll()[key]
  return st
    ? {
        twPaksaBuka: { ...st.twPaksaBuka },
        revBuka: { ...st.revBuka },
        twPaksaKunci: { ...st.twPaksaKunci },
      }
    : emptyState()
}

export async function loadPemantauanTwAccess(
  level: KinerjaIntegrationLevel,
  tahun: number,
): Promise<PemantauanTwAccessState> {
  if (!Number.isFinite(tahun)) return emptyState()
  const key = cacheKey(level, tahun)
  const pending = inflight.get(key)
  if (pending) return pending

  const promise = (async () => {
    try {
      const raw = await $fetch<unknown>(`${API_PATH}?scope=${encodeURIComponent(key)}`)
      const norm = normalizeState(raw) ?? emptyState()
      memoryCache.set(key, norm)
      const all = readAll()
      all[key] = norm
      writeAll(all)
      return norm
    } catch {
      return getPemantauanTwAccess(level, tahun)
    }
  })()

  inflight.set(key, promise)
  try {
    return await promise
  } finally {
    inflight.delete(key)
  }
}

export async function savePemantauanTwAccess(
  level: KinerjaIntegrationLevel,
  tahun: number,
  patch: Partial<PemantauanTwAccessState>,
): Promise<void> {
  const key = cacheKey(level, tahun)
  const prev = getPemantauanTwAccess(level, tahun)
  const next: PemantauanTwAccessState = {
    twPaksaBuka: { ...prev.twPaksaBuka, ...patch.twPaksaBuka },
    revBuka: { ...prev.revBuka, ...patch.revBuka },
    twPaksaKunci: { ...prev.twPaksaKunci, ...patch.twPaksaKunci },
  }
  memoryCache.set(key, next)
  const all = readAll()
  all[key] = next
  writeAll(all)

  try {
    await $fetch(API_PATH, {
      method: 'PUT',
      body: {
        scopeKey: key,
        twPaksaBuka: next.twPaksaBuka,
        revBuka: next.revBuka,
        twPaksaKunci: next.twPaksaKunci,
      },
    })
  } catch {
    /* cache lokal jika backend belum siap */
  }

  dispatchIntegrationChange('pemantauan-tw')
}

export function togglePemantauanTwFlag(
  level: KinerjaIntegrationLevel,
  tahun: number,
  field: keyof PemantauanTwAccessState,
  tw: LaporanTriwulan,
) {
  const st = getPemantauanTwAccess(level, tahun)
  const map = { ...st[field] }
  const turningOn = !map[tw]
  map[tw] = turningOn
  const patch: Partial<PemantauanTwAccessState> = { [field]: map }
  if (turningOn) {
    if (field === 'twPaksaKunci') {
      patch.twPaksaBuka = { ...st.twPaksaBuka, [tw]: false }
      patch.revBuka = { ...st.revBuka, [tw]: false }
    } else if (field === 'twPaksaBuka') {
      patch.twPaksaKunci = { ...st.twPaksaKunci, [tw]: false }
    }
  }
  void savePemantauanTwAccess(level, tahun, patch)
}