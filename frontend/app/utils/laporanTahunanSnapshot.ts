import type { LaporanTriwulanCapaianRow, LaporanTriwulanPkRow } from '@/utils/laporanTriwulanCompile'
import type { LaporanTahunanSummary } from '@/utils/laporanTahunanCompile'

export type LaporanTahunanSnapshot = {
  version: 2
  capturedAt: string
  tahun: number
  pkRows: LaporanTriwulanPkRow[]
  capaianTw4Rows: LaporanTriwulanCapaianRow[]
  summary: LaporanTahunanSummary
}

export function buildLaporanTahunanSnapshot(opts: {
  tahun: number
  pkRows: LaporanTriwulanPkRow[]
  capaianTw4Rows: LaporanTriwulanCapaianRow[]
  summary: LaporanTahunanSummary
}): LaporanTahunanSnapshot {
  return {
    version: 2,
    capturedAt: new Date().toISOString(),
    tahun: opts.tahun,
    pkRows: opts.pkRows,
    capaianTw4Rows: opts.capaianTw4Rows,
    summary: opts.summary,
  }
}

export function serializeLaporanTahunanSnapshot(snapshot: LaporanTahunanSnapshot): string {
  return JSON.stringify(snapshot)
}

export function normalizeCapaianSnapshotRow(r: LaporanTriwulanCapaianRow): LaporanTriwulanCapaianRow {
  const sasaran = r.sasaranKinerja ?? '—'
  const m = sasaran.match(/^\[([^\]]+)\]\s*([\s\S]*)$/)
  const layerTag = (r.layerTag ?? (m ? m[1] : 'SK')).trim() || 'SK'
  const sasaranTitle = (r.sasaranTitle ?? (m ? m[2] : sasaran)).trim() || '—'
  const kodeIk = (r.kodeIk ?? '—').trim() || '—'
  let sasaranKode = (r.sasaranKode ?? '').trim()
  if (!sasaranKode || sasaranKode === '—') {
    const km = kodeIk.match(/^([A-Z]{2}\.\d{2})/i)
    sasaranKode = km ? km[1]!.toUpperCase() : layerTag
  }
  return {
    ...r,
    targetRenstra: r.targetRenstra ?? '—',
    capaianPctRenstra: r.capaianPctRenstra ?? '—',
    kodeIk,
    layerTag,
    sasaranTitle,
    sasaranKode,
  }
}

function extractTw4FromLegacyMatrix(legacy: unknown): LaporanTriwulanCapaianRow[] {
  if (!Array.isArray(legacy)) return []
  const out: LaporanTriwulanCapaianRow[] = []
  for (const row of legacy) {
    const o = row as { analisisTw4?: LaporanTriwulanCapaianRow | null }
    if (o?.analisisTw4) out.push(o.analisisTw4)
  }
  return out
}

export function parseLaporanTahunanSnapshot(raw: unknown): LaporanTahunanSnapshot | null {
  if (raw == null || raw === '') return null
  let parsed: unknown = raw
  if (typeof raw === 'string') {
    try {
      parsed = JSON.parse(raw) as unknown
    } catch {
      return null
    }
  }
  if (!parsed || typeof parsed !== 'object') return null
  const o = parsed as Record<string, unknown>

  if (Number(o.version) === 2 && Array.isArray(o.pkRows) && Array.isArray(o.capaianTw4Rows)) {
    const snap = o as unknown as LaporanTahunanSnapshot
    return {
      ...snap,
      capaianTw4Rows: snap.capaianTw4Rows.map((r) => normalizeCapaianSnapshotRow(r)),
    }
  }

  if (Array.isArray(o.pkRows) && Array.isArray(o.capaianRows)) {
    const capaianTw4Rows = extractTw4FromLegacyMatrix(o.capaianRows)
    if (!capaianTw4Rows.length) return null
    return {
      version: 2,
      capturedAt: String(o.capturedAt ?? new Date().toISOString()),
      tahun: Number(o.tahun ?? 0),
      pkRows: o.pkRows as LaporanTriwulanPkRow[],
      capaianTw4Rows,
      summary: {
        pkDisetujui: (o.pkRows as unknown[]).length,
        pemantauanTw4Disetujui: capaianTw4Rows.length,
      },
    }
  }

  return null
}

export function laporanTahunanUsesFrozenSnapshot(status: string | null | undefined): boolean {
  const s = String(status ?? '').trim().toLowerCase()
  if (s === 'draft' || s === 'tersimpan') return false
  return s === 'submitted' || s === 'disetujui' || s === 'approved'
}