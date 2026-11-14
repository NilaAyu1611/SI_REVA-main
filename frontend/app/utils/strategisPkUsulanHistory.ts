import { STRATEGIS_PK_USULAN_API } from '@/utils/strategisPkUsulanApi'

export type PkUsulanHistoryEvent = 'draft_saved' | 'submitted' | 'approved' | 'rejected'

export type StrategisPkHistoryRow = {
  id?: number | string
  eventType: PkUsulanHistoryEvent
  actorRole: 'unit' | 'verifikator' | string
  baselineNilai?: number | null
  targetUsulan?: number | null
  targetDisetujui?: number | null
  linkReferensi?: string
  catatan?: string | null
  createdAt: string
}

const LS_RIWAYAT = 'sireva-pk-strategis-riwayat'

function num(v: unknown): number | null {
  if (v == null || v === '') return null
  const n = Number(typeof v === 'string' ? v.trim() : v)
  return Number.isFinite(n) ? n : null
}

function riwayatKey(indikatorStrategisId: number, unitKerjaId: number, tahun: number) {
  return `${indikatorStrategisId}:${unitKerjaId}:${tahun}`
}

function readAllLocal(): Record<string, StrategisPkHistoryRow[]> {
  if (import.meta.server) return {}
  try {
    const raw = localStorage.getItem(LS_RIWAYAT)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as Record<string, StrategisPkHistoryRow[]>
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function writeAllLocal(all: Record<string, StrategisPkHistoryRow[]>) {
  if (import.meta.server) return
  localStorage.setItem(LS_RIWAYAT, JSON.stringify(all))
}

export function appendLocalStrategisPkHistory(
  indikatorStrategisId: number,
  unitKerjaId: number,
  tahun: number,
  entry: Omit<StrategisPkHistoryRow, 'id' | 'createdAt'> & { createdAt?: string },
) {
  const key = riwayatKey(indikatorStrategisId, unitKerjaId, tahun)
  const all = readAllLocal()
  const list = all[key] ?? []
  list.push({
    ...entry,
    id: `local-${Date.now()}-${list.length}`,
    createdAt: entry.createdAt ?? new Date().toISOString(),
  })
  all[key] = list
  writeAllLocal(all)
}

export function listLocalStrategisPkHistory(
  indikatorStrategisId: number,
  unitKerjaId: number,
  tahun: number,
): StrategisPkHistoryRow[] {
  const key = riwayatKey(indikatorStrategisId, unitKerjaId, tahun)
  return readAllLocal()[key] ?? []
}

function mapApiHistoryRow(row: Record<string, unknown>): StrategisPkHistoryRow {
  const event = String(row.eventType ?? row.event_type ?? 'draft_saved') as PkUsulanHistoryEvent
  return {
    id: row.id as number | string | undefined,
    eventType: event,
    actorRole: String(row.actorRole ?? row.actor_role ?? 'unit'),
    baselineNilai: num(row.baselineNilai ?? row.baseline_nilai),
    targetUsulan: num(row.targetUsulan ?? row.target_usulan),
    targetDisetujui: num(row.targetDisetujui ?? row.target_disetujui),
    linkReferensi: String(row.linkReferensi ?? row.link_referensi ?? '').trim(),
    catatan:
      row.catatan != null && String(row.catatan).trim() !== ''
        ? String(row.catatan).trim()
        : null,
    createdAt: String(row.createdAt ?? row.created_at ?? new Date().toISOString()),
  }
}

export async function fetchStrategisPkHistory(options: {
  indikatorStrategisId: number
  unitKerjaId: number
  tahun: number
}): Promise<StrategisPkHistoryRow[]> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 20_000)
  try {
    const rows = await $fetch<Record<string, unknown>[]>(`${STRATEGIS_PK_USULAN_API}/riwayat`, {
      query: {
        indikator_strategis_id: options.indikatorStrategisId,
        unit_kerja_id: options.unitKerjaId,
        tahun: options.tahun,
      },
      signal: ctrl.signal,
    })
    return (rows ?? []).map(mapApiHistoryRow)
  } finally {
    clearTimeout(timer)
  }
}

export function mergeStrategisPkHistory(
  apiRows: StrategisPkHistoryRow[],
  localRows: StrategisPkHistoryRow[],
): StrategisPkHistoryRow[] {
  const merged = [...apiRows, ...localRows]
  merged.sort((a, b) => {
    const ta = new Date(a.createdAt).getTime()
    const tb = new Date(b.createdAt).getTime()
    if (ta !== tb) return ta - tb
    return String(a.id ?? '').localeCompare(String(b.id ?? ''))
  })
  return merged
}

export {
  historyEventLabel,
  historyEventTone,
  formatHistoryWhen,
  historyLinkDisplay,
} from '@/utils/kegiatanPkUsulanHistory'
