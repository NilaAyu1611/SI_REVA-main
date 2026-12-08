import { formatAppDateTime } from '@/utils/appTime'
import { raPaketStoreRecordId } from '@/utils/raPaketRecordId'
import type { RaPlanningLevel } from '@/utils/raPaketUsulanApi'

export type RaPaketHistoryEvent =
  | 'activity_saved'
  | 'submitted'
  | 'resubmitted'
  | 'approved'
  | 'rejected'

export type RaPaketHistoryRow = {
  id?: number | string
  eventType: RaPaketHistoryEvent
  actorRole: 'unit' | 'verifikator' | string
  catatan?: string | null
  detail?: string | null
  createdAt: string
}

const LS_RIWAYAT = 'sireva-ra-paket-riwayat-v1'

export type RaHistoryScope = { planningLevel: RaPlanningLevel; unitKerjaId: number | null }

function riwayatKey(indikatorKinerjaId: number, tahun: number, scope: RaHistoryScope) {
  if (!scope.unitKerjaId || scope.unitKerjaId <= 0) return null
  return `${raPaketStoreRecordId(scope.planningLevel, indikatorKinerjaId, scope.unitKerjaId)}:${tahun}`
}

function readAllLocal(): Record<string, RaPaketHistoryRow[]> {
  if (import.meta.server) return {}
  try {
    const raw = localStorage.getItem(LS_RIWAYAT)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as Record<string, RaPaketHistoryRow[]>
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function writeAllLocal(all: Record<string, RaPaketHistoryRow[]>) {
  if (import.meta.server) return
  localStorage.setItem(LS_RIWAYAT, JSON.stringify(all))
}

export function appendRaPaketHistory(
  indikatorKinerjaId: number,
  tahun: number,
  entry: Omit<RaPaketHistoryRow, 'id' | 'createdAt'> & { createdAt?: string },
  scope: RaHistoryScope,
) {
  if (!indikatorKinerjaId || !Number.isFinite(tahun)) return
  const key = riwayatKey(indikatorKinerjaId, tahun, scope)
  if (!key) {
    console.warn('[ra-history] Riwayat tidak disimpan: unit kerja tidak diketahui.')
    return
  }
  const all = readAllLocal()
  const list = all[key] ?? []
  list.push({
    ...entry,
    id: `ra-${Date.now()}-${list.length}`,
    createdAt: entry.createdAt ?? new Date().toISOString(),
  })
  all[key] = list
  writeAllLocal(all)
}

export function listRaPaketHistory(indikatorKinerjaId: number, tahun: number, scope: RaHistoryScope): RaPaketHistoryRow[] {
  if (!indikatorKinerjaId || !Number.isFinite(tahun)) return []
  const key = riwayatKey(indikatorKinerjaId, tahun, scope)
  if (!key) return []
  return [...(readAllLocal()[key] ?? [])].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  )
}

export function raPaketHistoryEventLabel(event: RaPaketHistoryEvent): string {
  switch (event) {
    case 'activity_saved':
      return 'Revisi aktivitas disimpan'
    case 'submitted':
      return 'Aktivitas diajukan ke verifikator'
    case 'resubmitted':
      return 'Aktivitas diajukan ulang'
    case 'approved':
      return 'Disetujui verifikator'
    case 'rejected':
      return 'Ditolak verifikator'
    default:
      return event
  }
}

export function raPaketHistoryEventTone(event: RaPaketHistoryEvent): string {
  switch (event) {
    case 'submitted':
    case 'resubmitted':
      return 'warn'
    case 'approved':
      return 'ok'
    case 'rejected':
      return 'bad'
    default:
      return 'muted'
  }
}

export function formatRaPaketHistoryWhen(iso: string): string {
  return formatAppDateTime(iso, { withSeconds: false })
}
