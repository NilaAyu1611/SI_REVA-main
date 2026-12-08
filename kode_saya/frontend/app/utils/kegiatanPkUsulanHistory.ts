import { formatAppDateTime } from '@/utils/appTime'
import { KEGIATAN_PK_USULAN_API } from '@/utils/kegiatanPkUsulanApi'

export type PkUsulanHistoryEvent =
  | 'draft_saved'
  | 'submitted'
  | 'approved'
  | 'rejected'
  | 'baseline_admin_edit'
  | 'reverify'

export type KegiatanPkHistoryRow = {
  id?: number | string
  eventType: PkUsulanHistoryEvent
  actorRole: 'unit' | 'verifikator' | string
  baselineNilai?: number | null
  targetUsulan?: number | null
  targetDisetujui?: number | null
  linkReferensi?: string
  baselineLinkReferensi?: string
  catatan?: string | null
  createdAt: string
}

const LS_RIWAYAT = 'sireva-pk-kegiatan-riwayat'

function num(v: unknown): number | null {
  if (v == null || v === '') return null
  const n = Number(typeof v === 'string' ? v.trim() : v)
  return Number.isFinite(n) ? n : null
}

export type PkHistoryAudience = 'unit' | 'verifikator'

function riwayatKey(
  unitKerjaId: number,
  tahun: number,
  indikatorKinerjaId?: number | null,
  pkUsulanId?: number | null,
) {
  if (indikatorKinerjaId != null && indikatorKinerjaId > 0) {
    return `ind:${indikatorKinerjaId}:${unitKerjaId}:${tahun}`
  }
  if (pkUsulanId != null && pkUsulanId > 0) {
    return `pk:${pkUsulanId}:${unitKerjaId}:${tahun}`
  }
  return `unknown:${unitKerjaId}:${tahun}`
}

function readAllLocal(): Record<string, KegiatanPkHistoryRow[]> {
  if (import.meta.server) return {}
  try {
    const raw = localStorage.getItem(LS_RIWAYAT)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as Record<string, KegiatanPkHistoryRow[]>
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function writeAllLocal(all: Record<string, KegiatanPkHistoryRow[]>) {
  if (import.meta.server) return
  localStorage.setItem(LS_RIWAYAT, JSON.stringify(all))
}

export function appendLocalKegiatanPkHistory(
  unitKerjaId: number,
  tahun: number,
  entry: Omit<KegiatanPkHistoryRow, 'id' | 'createdAt'> & { createdAt?: string },
  ids: { indikatorKinerjaId?: number | null; pkUsulanId?: number | null },
) {
  const key = riwayatKey(unitKerjaId, tahun, ids.indikatorKinerjaId, ids.pkUsulanId)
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

export function listLocalKegiatanPkHistory(options: {
  unitKerjaId: number
  tahun: number
  indikatorKinerjaId?: number | null
  pkUsulanId?: number | null
}): KegiatanPkHistoryRow[] {
  const primary = riwayatKey(
    options.unitKerjaId,
    options.tahun,
    options.indikatorKinerjaId,
    options.pkUsulanId,
  )
  const all = readAllLocal()
  const merged: KegiatanPkHistoryRow[] = [...(all[primary] ?? [])]
  if (options.indikatorKinerjaId && options.indikatorKinerjaId > 0 && options.pkUsulanId) {
    const alt = riwayatKey(options.unitKerjaId, options.tahun, null, options.pkUsulanId)
    for (const row of all[alt] ?? []) {
      if (!merged.some((m) => m.id === row.id && m.createdAt === row.createdAt)) merged.push(row)
    }
  }
  return merged
}

function mapApiHistoryRow(row: Record<string, unknown>): KegiatanPkHistoryRow {
  const event = String(row.eventType ?? row.event_type ?? 'draft_saved') as PkUsulanHistoryEvent
  return {
    id: row.id as number | string | undefined,
    eventType: event,
    actorRole: String(row.actorRole ?? row.actor_role ?? 'unit'),
    baselineNilai: num(row.baselineNilai ?? row.baseline_nilai),
    targetUsulan: num(row.targetUsulan ?? row.target_usulan),
    targetDisetujui: num(row.targetDisetujui ?? row.target_disetujui),
    linkReferensi: String(row.linkReferensi ?? row.link_referensi ?? '').trim(),
    baselineLinkReferensi: String(
      row.baselineLinkReferensi ?? row.baseline_link_referensi ?? '',
    ).trim(),
    catatan:
      row.catatan != null && String(row.catatan).trim() !== ''
        ? String(row.catatan).trim()
        : null,
    createdAt: String(row.createdAt ?? row.created_at ?? new Date().toISOString()),
  }
}

export async function fetchKegiatanPkHistory(options: {
  unitKerjaId: number
  tahun: number
  indikatorKinerjaId?: number | null
  pkUsulanId?: number | null
}): Promise<KegiatanPkHistoryRow[]> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 20_000)
  try {
    const query: Record<string, string | number> = {
      unit_kerja_id: options.unitKerjaId,
      tahun: options.tahun,
      indikator_kinerja_id: options.indikatorKinerjaId ?? 0,
    }
    if (options.pkUsulanId != null && options.pkUsulanId > 0) {
      query.pk_usulan_id = options.pkUsulanId
    }
    const rows = await $fetch<Record<string, unknown>[]>(`${KEGIATAN_PK_USULAN_API}/riwayat`, {
      query,
      signal: ctrl.signal,
    })
    return (rows ?? []).map(mapApiHistoryRow)
  } finally {
    clearTimeout(timer)
  }
}

/** Verifikator / SA: sembunyikan draft internal unit; unit tetap lihat semua termasuk edit baseline SA. */
export function filterKegiatanPkHistoryForAudience(
  rows: KegiatanPkHistoryRow[],
  audience: PkHistoryAudience,
): KegiatanPkHistoryRow[] {
  if (audience === 'unit') return rows
  return rows.filter((r) => r.eventType !== 'draft_saved')
}

export function mergeKegiatanPkHistory(
  apiRows: KegiatanPkHistoryRow[],
  localRows: KegiatanPkHistoryRow[],
): KegiatanPkHistoryRow[] {
  const seen = new Set<string>()
  const merged: KegiatanPkHistoryRow[] = []
  for (const row of [...apiRows, ...localRows]) {
    const sig = `${row.eventType}|${row.createdAt}|${row.targetUsulan ?? ''}|${row.linkReferensi ?? ''}|${row.baselineLinkReferensi ?? ''}`
    if (seen.has(sig)) continue
    seen.add(sig)
    merged.push(row)
  }
  merged.sort((a, b) => {
    const ta = new Date(a.createdAt).getTime()
    const tb = new Date(b.createdAt).getTime()
    if (ta !== tb) return ta - tb
    return String(a.id ?? '').localeCompare(String(b.id ?? ''))
  })
  return merged
}

export function historyEventLabel(event: PkUsulanHistoryEvent): string {
  switch (event) {
    case 'draft_saved':
      return 'Draft disimpan'
    case 'submitted':
      return 'Diajukan ke verifikator'
    case 'approved':
      return 'Disetujui verifikator'
    case 'rejected':
      return 'Ditolak verifikator'
    case 'baseline_admin_edit':
      return 'Baseline disesuaikan Super Admin'
    case 'reverify':
      return 'Perlu verifikasi ulang'
    default:
      return event
  }
}

export function historyEventTone(event: PkUsulanHistoryEvent): string {
  switch (event) {
    case 'submitted':
      return 'warn'
    case 'approved':
      return 'ok'
    case 'rejected':
      return 'bad'
    case 'baseline_admin_edit':
      return 'warn'
    case 'reverify':
      return 'warn'
    default:
      return 'muted'
  }
}

export function formatHistoryWhen(iso: string): string {
  return formatAppDateTime(iso)
}

export function historyLinkDisplay(link: string | undefined | null): { href: string; label: string } | null {
  const s = String(link ?? '').trim()
  if (!s) return null
  const lower = s.toLowerCase()
  if (lower.startsWith('https://example.com')) return null
  let label = s
  if (label.length > 48) label = `${label.slice(0, 28)}…${label.slice(-14)}`
  return { href: s, label }
}
