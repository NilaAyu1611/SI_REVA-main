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

export function getPemantauanTwAccess(
  level: KinerjaIntegrationLevel,
  tahun: number,
): PemantauanTwAccessState {
  const key = scopeKey(level, tahun)
  const st = readAll()[key]
  return st
    ? {
        twPaksaBuka: { ...st.twPaksaBuka },
        revBuka: { ...st.revBuka },
        twPaksaKunci: { ...st.twPaksaKunci },
      }
    : emptyState()
}

export function savePemantauanTwAccess(
  level: KinerjaIntegrationLevel,
  tahun: number,
  patch: Partial<PemantauanTwAccessState>,
) {
  const key = scopeKey(level, tahun)
  const all = readAll()
  const prev = all[key] ?? emptyState()
  all[key] = {
    twPaksaBuka: { ...prev.twPaksaBuka, ...patch.twPaksaBuka },
    revBuka: { ...prev.revBuka, ...patch.revBuka },
    twPaksaKunci: { ...prev.twPaksaKunci, ...patch.twPaksaKunci },
  }
  writeAll(all)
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
  map[tw] = !map[tw]
  savePemantauanTwAccess(level, tahun, { [field]: map })
}