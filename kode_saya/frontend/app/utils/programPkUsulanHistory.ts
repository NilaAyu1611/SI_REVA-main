import { PROGRAM_PK_USULAN_API } from '@/utils/programPkUsulanApi'

export type PkUsulanHistoryEvent = 'draft_saved' | 'submitted' | 'approved' | 'rejected'

export type ProgramPkHistoryRow = {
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

const LS_RIWAYAT = 'sireva-pk-program-riwayat'

function num(v: unknown): number | null {
  if (v == null || v === '') return null
  const n = Number(typeof v === 'string' ? v.trim() : v)
  return Number.isFinite(n) ? n : null
}

function riwayatKey(indikatorProgramId: number, unitKerjaId: number, tahun: number) {
  return `${indikatorProgramId}:${unitKerjaId}:${tahun}`
}

function readAllLocal(): Record<string, ProgramPkHistoryRow[]> {
  if (import.meta.server) return {}
  try {
    const raw = localStorage.getItem(LS_RIWAYAT)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as Record<string, ProgramPkHistoryRow[]>
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function writeAllLocal(all: Record<string, ProgramPkHistoryRow[]>) {
  if (import.meta.server) return
  localStorage.setItem(LS_RIWAYAT, JSON.stringify(all))
}

export function appendLocalProgramPkHistory(
  indikatorProgramId: number,
  unitKerjaId: number,
  tahun: number,
  entry: Omit<ProgramPkHistoryRow, 'id' | 'createdAt'> & { createdAt?: string },
) {
  const key = riwayatKey(indikatorProgramId, unitKerjaId, tahun)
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

export function listLocalProgramPkHistory(
  indikatorProgramId: number,
  unitKerjaId: number,
  tahun: number,
): ProgramPkHistoryRow[] {
  const key = riwayatKey(indikatorProgramId, unitKerjaId, tahun)
  return readAllLocal()[key] ?? []
}

function mapApiHistoryRow(row: Record<string, unknown>): ProgramPkHistoryRow {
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

export async function fetchProgramPkHistory(options: {
  indikatorProgramId: number
  unitKerjaId: number
  tahun: number
}): Promise<ProgramPkHistoryRow[]> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 20_000)
  try {
    const rows = await $fetch<Record<string, unknown>[]>(`${PROGRAM_PK_USULAN_API}/riwayat`, {
      query: {
        indikator_program_id: options.indikatorProgramId,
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

export function mergeProgramPkHistory(
  apiRows: ProgramPkHistoryRow[],
  localRows: ProgramPkHistoryRow[],
): ProgramPkHistoryRow[] {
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
