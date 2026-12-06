import type { LevelLaporanRecord } from '@/utils/kinerjaIntegrationStore'
import { mapApiRowToLevelLaporanRecord } from '@/utils/levelLaporanApi'
import type { LaporanTriwulan } from '@/utils/kinerjaIntegrationStore'

const API = '/api/pemantauan-laporan-versi'

export type PemantauanVersiSummary = {
  id: number
  tahun: number
  unitKerjaId: number
  triwulan: string
  versiNo: number
  isFinal: boolean
  rowCount: number
  createdAt: string
}

export type PemantauanRiwayatRow = {
  id: number
  tahun: number
  unitKerjaId: number
  triwulan: string
  level?: string
  recordId?: string
  eventType: string
  versiId?: number | null
  versiNo?: number | null
  actorRole: string
  label: string
  status?: string
  catatan?: string | null
  createdAt: string
}

export function summarizePemantauanRiwayat(rows: PemantauanRiwayatRow[]): PemantauanRiwayatRow[] {
  const allowedEvents = new Set(['submitted', 'resubmitted', 'rejected', 'approved'])
  const events = rows
    .filter((row) => allowedEvents.has(row.eventType.trim().toLowerCase()))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  const groups: { row: PemantauanRiwayatRow; key: string; type: string; notes: Set<string> }[] = []

  for (const row of events) {
    const type = row.eventType.trim().toLowerCase()
    const key = [
      type,
      row.actorRole.trim().toLowerCase(),
      row.status?.trim().toLowerCase() ?? '',
    ].join('|')
    const previous = groups[groups.length - 1]
    if (previous?.key === key) {
      if (row.catatan?.trim()) previous.notes.add(row.catatan.trim())
      if (!previous.row.versiId && row.versiId && row.versiNo) {
        previous.row.versiId = row.versiId
        previous.row.versiNo = row.versiNo
      }
      continue
    }

    const validTransition =
      type === 'submitted'
        ? !previous || previous.type === 'approved'
        : type === 'resubmitted'
          ? previous?.type === 'rejected'
          : previous?.type === 'submitted' || previous?.type === 'resubmitted'
    if (!validTransition) continue

    groups.push({
      row: { ...row },
      key,
      type,
      notes: new Set(row.catatan?.trim() ? [row.catatan.trim()] : []),
    })
  }

  return groups.map(({ row, notes }) => ({
    ...row,
    catatan: notes.size ? [...notes].join('\n') : null,
  }))
}

export type PemantauanVersiDetail = PemantauanVersiSummary & {
  snapshot: PemantauanVersiSnapshot | null
  lampiran?: unknown
  found?: boolean
}

export type PemantauanVersiSnapshot = {
  schemaVersion?: number
  tahun?: number
  triwulan?: string
  unitKerjaId?: number
  unitKerjaNama?: string
  capturedAt?: string
  rows?: Record<string, unknown>[]
}

export type PemantauanVersiDiffChange = {
  path: string
  kind: 'added' | 'removed' | 'modified' | 'unchanged'
  left: string | null
  right: string | null
}

function num(raw: unknown): number {
  const n = Number(raw)
  return Number.isFinite(n) ? n : 0
}

function parseVersiSummary(row: Record<string, unknown>): PemantauanVersiSummary {
  return {
    id: num(row.id),
    tahun: num(row.tahun),
    unitKerjaId: num(row.unitKerjaId ?? row.unit_kerja_id),
    triwulan: String(row.triwulan ?? 'I'),
    versiNo: num(row.versiNo ?? row.versi_no),
    isFinal: Boolean(row.isFinal ?? row.is_final),
    rowCount: num(row.rowCount ?? row.row_count),
    createdAt: String(row.createdAt ?? row.created_at ?? ''),
  }
}

function parseRiwayatRow(row: Record<string, unknown>): PemantauanRiwayatRow {
  return {
    id: num(row.id),
    tahun: num(row.tahun),
    unitKerjaId: num(row.unitKerjaId ?? row.unit_kerja_id),
    triwulan: String(row.triwulan ?? 'I'),
    level: row.level != null ? String(row.level) : undefined,
    recordId: row.recordId != null ? String(row.recordId) : row.record_id != null ? String(row.record_id) : undefined,
    eventType: String(row.eventType ?? row.event_type ?? ''),
    versiId: row.versiId != null ? num(row.versiId) : row.versi_id != null ? num(row.versi_id) : null,
    versiNo: row.versiNo != null ? num(row.versiNo) : row.versi_no != null ? num(row.versi_no) : null,
    actorRole: String(row.actorRole ?? row.actor_role ?? 'unit'),
    label: String(row.label ?? ''),
    status: row.status != null ? String(row.status) : undefined,
    catatan: row.catatan != null ? String(row.catatan) : null,
    createdAt: String(row.createdAt ?? row.created_at ?? ''),
  }
}

function parseSnapshot(raw: unknown): PemantauanVersiSnapshot | null {
  if (raw == null || raw === '') return null
  if (typeof raw === 'object') return raw as PemantauanVersiSnapshot
  try {
    return JSON.parse(String(raw)) as PemantauanVersiSnapshot
  } catch {
    return null
  }
}

export async function fetchPemantauanVersiList(options: {
  tahun: number
  unitKerjaId: number
  triwulan: LaporanTriwulan | string
}): Promise<PemantauanVersiSummary[]> {
  const raw = await $fetch<unknown>(API, {
    query: {
      tahun: options.tahun,
      unit_kerja_id: options.unitKerjaId,
      triwulan: options.triwulan,
    },
  })
  if (!Array.isArray(raw)) return []
  return raw
    .map((r) => parseVersiSummary(r as Record<string, unknown>))
    .filter((version) => version.rowCount > 0)
}

export async function fetchPemantauanRiwayat(options: {
  tahun: number
  unitKerjaId: number
  triwulan: LaporanTriwulan | string
}): Promise<PemantauanRiwayatRow[]> {
  const raw = await $fetch<unknown>(`${API}/riwayat`, {
    query: {
      tahun: options.tahun,
      unit_kerja_id: options.unitKerjaId,
      triwulan: options.triwulan,
    },
  })
  if (!Array.isArray(raw)) return []
  return raw.map((r) => parseRiwayatRow(r as Record<string, unknown>))
}

export async function fetchPemantauanVersiDetail(id: number): Promise<PemantauanVersiDetail | null> {
  const raw = await $fetch<Record<string, unknown>>(`${API}/${id}`)
  if (!raw?.found && raw?.id == null) return null
  const snap = parseSnapshot(raw.snapshot)
  return {
    ...parseVersiSummary(raw),
    snapshot: snap,
    lampiran: raw.lampiran,
    found: raw.found !== false,
  }
}

export async function comparePemantauanVersi(leftId: number, rightId: number): Promise<{
  success: boolean
  changes?: PemantauanVersiDiffChange[]
  message?: string
  leftVersiNo?: number
  rightVersiNo?: number
}> {
  return $fetch(`${API}/compare`, {
    query: { leftId, rightId },
  })
}

export function snapshotRowsToLevelRecords(snapshot: PemantauanVersiSnapshot | null): LevelLaporanRecord[] {
  const rows = snapshot?.rows
  if (!Array.isArray(rows)) return []
  return rows.map((r) => mapApiRowToLevelLaporanRecord(r))
}

export function snapshotIndicatorRecord(
  snapshot: PemantauanVersiSnapshot | null,
  level: string,
  recordId: string,
): LevelLaporanRecord | null {
  const rows = snapshotRowsToLevelRecords(snapshot).filter((row) =>
    row.level === level && String(row.recordId) === recordId,
  )
  return rows.length === 1 ? rows[0]! : null
}

export function riwayatEventTone(eventType: string): string {
  const e = eventType.trim().toLowerCase()
  if (e === 'approved') return 'ok'
  if (e === 'rejected') return 'warn'
  if (e === 'submitted' || e === 'resubmitted') return 'info'
  return 'neutral'
}

export function riwayatActorLabel(actorRole: string): string {
  const a = actorRole.trim().toLowerCase()
  if (a === 'verifikator') return 'Verifikator'
  if (a === 'sistem') return 'Super Admin'
  return 'Unit Kerja'
}

export const TRIWULAN_OPTIONS: { value: LaporanTriwulan; label: string }[] = [
  { value: 'I', label: 'Triwulan I' },
  { value: 'II', label: 'Triwulan II' },
  { value: 'III', label: 'Triwulan III' },
  { value: 'IV', label: 'Triwulan IV' },
]