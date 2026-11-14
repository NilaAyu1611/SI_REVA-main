import { formatAppDateTime } from '@/utils/appTime'
import { getLevelPkUsulan } from '@/utils/kinerjaIntegrationStore'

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

function riwayatKey(indikatorKinerjaId: number, tahun: number) {
  return `${indikatorKinerjaId}:${tahun}`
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
) {
  if (!indikatorKinerjaId || !Number.isFinite(tahun)) return
  const key = riwayatKey(indikatorKinerjaId, tahun)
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

export function listRaPaketHistory(indikatorKinerjaId: number, tahun: number): RaPaketHistoryRow[] {
  if (!indikatorKinerjaId || !Number.isFinite(tahun)) return []
  const key = riwayatKey(indikatorKinerjaId, tahun)
  return [...(readAllLocal()[key] ?? [])].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  )
}

/** Backfill satu entri dari status paket bila riwayat masih kosong (data lama). */
export function seedRaPaketHistoryFromStore(indikatorKinerjaId: number, tahun: number) {
  if (import.meta.server) return
  const existing = listRaPaketHistory(indikatorKinerjaId, tahun)
  if (existing.length) return
  const pkg = getLevelPkUsulan('rencana-aksi', indikatorKinerjaId, tahun)
  if (!pkg?.updatedAt) return
  const at = pkg.updatedAt
  if (pkg.status === 'proposed') {
    appendRaPaketHistory(indikatorKinerjaId, tahun, {
      eventType: 'submitted',
      actorRole: 'unit',
      createdAt: at,
    })
    return
  }
  if (pkg.status === 'approved') {
    appendRaPaketHistory(indikatorKinerjaId, tahun, {
      eventType: 'submitted',
      actorRole: 'unit',
      createdAt: at,
    })
    appendRaPaketHistory(indikatorKinerjaId, tahun, {
      eventType: 'approved',
      actorRole: 'verifikator',
      createdAt: at,
    })
    return
  }
  if (pkg.status === 'rejected') {
    appendRaPaketHistory(indikatorKinerjaId, tahun, {
      eventType: 'submitted',
      actorRole: 'unit',
      createdAt: at,
    })
    appendRaPaketHistory(indikatorKinerjaId, tahun, {
      eventType: 'rejected',
      actorRole: 'verifikator',
      catatan: pkg.catatanVerifikator ?? null,
      createdAt: at,
    })
  }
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
