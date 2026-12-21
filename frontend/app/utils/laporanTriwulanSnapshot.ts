import type {
  LaporanTriwulanCapaianRow,
  LaporanTriwulanPkRow,
} from '@/utils/laporanTriwulanCompile'

export type LaporanTriwulanSnapshot = {
  version: 1
  capturedAt: string
  tahun: number
  triwulanFormLabel: string
  pkRows: LaporanTriwulanPkRow[]
  capaianRows: LaporanTriwulanCapaianRow[]
}

export function buildLaporanTriwulanSnapshot(opts: {
  tahun: number
  triwulanFormLabel: string
  pkRows: LaporanTriwulanPkRow[]
  capaianRows: LaporanTriwulanCapaianRow[]
}): LaporanTriwulanSnapshot {
  return {
    version: 1,
    capturedAt: new Date().toISOString(),
    tahun: opts.tahun,
    triwulanFormLabel: opts.triwulanFormLabel,
    pkRows: opts.pkRows,
    capaianRows: opts.capaianRows,
  }
}

export function serializeLaporanTriwulanSnapshot(snapshot: LaporanTriwulanSnapshot): string {
  return JSON.stringify(snapshot)
}

function unwrapSnapshot(raw: unknown): LaporanTriwulanSnapshot | null {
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
  const o = parsed as LaporanTriwulanSnapshot
  if (!Array.isArray(o.pkRows) || !Array.isArray(o.capaianRows)) return null
  return {
    ...o,
    capaianRows: o.capaianRows.map((r) => ({
      ...r,
      targetRenstra: r.targetRenstra ?? '—',
      capaianPctRenstra: r.capaianPctRenstra ?? '—',
    })),
  }
}

export function parseLaporanTriwulanSnapshotFromReport(
  report: Record<string, unknown> | null | undefined,
): LaporanTriwulanSnapshot | null {
  if (!report) return null
  const raw =
    report.snapshotCapaian ??
    report.snapshot_capaian ??
    (report.data as Record<string, unknown> | undefined)?.snapshotCapaian
  return unwrapSnapshot(raw)
}

export function laporanUsesFrozenSnapshot(status: string | null | undefined): boolean {
  const s = String(status ?? '').trim().toLowerCase()
  return s === 'submitted' || s === 'disetujui' || s === 'approved'
}