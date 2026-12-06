import {
  capaianRowsFromLaporan,
  fetchLevelLaporanForUnit,
  fetchPkApprovedRows,
  loadUnitMasters,
  selectApprovedUnitLaporan,
  triwulanRomanToFormLabel,
  type LaporanTriwulanCapaianRow,
  type LaporanTriwulanPkRow,
} from '@/utils/laporanTriwulanCompile'
import { parseLaporanTriwulanSnapshotFromReport } from '@/utils/laporanTriwulanSnapshot'

/** Ringkasan dari database SIREVA (PK + pemantauan TW IV disetujui). */
export type LaporanTahunanSummary = {
  pkDisetujui: number
  pemantauanTw4Disetujui: number
}

export type LaporanTahunanUnitSummary = {
  unitLabel: string
  pkDisetujui: number
  pemantauanTw4Disetujui: number
}

export type LaporanTahunanDataSource = 'sireva_pk_dan_pemantauan_tw4' | 'kosong'

export type LaporanTahunanCompileResult = {
  pkRows: LaporanTriwulanPkRow[]
  capaianTw4Rows: LaporanTriwulanCapaianRow[]
  summary: LaporanTahunanSummary
  dataSource: LaporanTahunanDataSource
  tw4LaporanId: number | null
  tw4LaporanStatus: string
  canSubmitTahunan: boolean
  statusMessage: string
}

function isTw4LaporanDisetujui(status: string): boolean {
  const s = String(status ?? '').trim().toLowerCase()
  return s === 'disetujui' || s === 'approved'
}

async function loadLaporanTriwulanIvMeta(opts: {
  tahun: number
  unitKerja: string
}): Promise<{ id: number | null; status: string } | null> {
  if (!opts.unitKerja.trim()) return null
  try {
    const raw = await $fetch<unknown>('/api/laporan-kinerja-triwulan', {
      query: {
        tahun: opts.tahun,
        unitKerja: opts.unitKerja.trim(),
        triwulan: triwulanRomanToFormLabel('IV'),
      },
    })
    const list = (Array.isArray(raw) ? raw : raw != null ? [raw] : []) as Record<string, unknown>[]
    const rec = list[0]
    if (!rec) return { id: null, status: '' }
    return {
      id: Number(rec.id) || null,
      status: String(rec.status ?? ''),
    }
  } catch {
    return null
  }
}

function buildStatusMessage(opts: {
  pkDisetujui: number
  pemantauanTw4Disetujui: number
  tw4LaporanId: number | null
  tw4LaporanStatus: string
}): string {
  const { pkDisetujui, pemantauanTw4Disetujui, tw4LaporanId, tw4LaporanStatus } = opts
  const lines: string[] = [
    `Perencanaan kinerja (PK) disetujui: ${pkDisetujui} indikator.`,
    `Pemantauan Triwulan IV disetujui: ${pemantauanTw4Disetujui} indikator.`,
  ]
  if (pkDisetujui > 0 && pemantauanTw4Disetujui > 0) {
    lines.push('Data siap untuk disusun ke dalam dokumen laporan tahunan.')
  } else if (!pkDisetujui) {
    lines.push('Selesaikan persetujuan perencanaan kinerja untuk tahun ini.')
  } else if (!pemantauanTw4Disetujui) {
    lines.push('Selesaikan pemantauan dan persetujuan Triwulan IV untuk tahun ini.')
  }
  void tw4LaporanId
  void tw4LaporanStatus
  return lines.join('\n')
}

/**
 * Data otomatis laporan tahunan:
 * - BAB II: PK usulan berstatus approved/dis setujui, difilter unit + tahun.
 * - BAB III: kinerja_level_laporan triwulan IV + status approved, difilter unit + tahun.
 * Tidak memakai matriks multi-TW atau snapshot dokumen triwulan sebagai sumber kebenaran.
 */
export async function compileLaporanTahunanData(opts: {
  tahun: number
  unitKerja: string
  unitKerjaId?: number | null
}): Promise<LaporanTahunanCompileResult> {
  const unitKerja = opts.unitKerja.trim()
  const unitKerjaId = opts.unitKerjaId != null && opts.unitKerjaId > 0 ? opts.unitKerjaId : null

  const masters = await loadUnitMasters(unitKerja, unitKerjaId)

  const [pkRows, laps, tw4Meta] = await Promise.all([
    fetchPkApprovedRows(opts.tahun, unitKerjaId, unitKerja, masters),
    fetchLevelLaporanForUnit({
      tahun: opts.tahun,
      unitKerja,
      unitKerjaId,
      triwulan: 'IV',
    }),
    loadLaporanTriwulanIvMeta({ tahun: opts.tahun, unitKerja }),
  ])

  const { records } = selectApprovedUnitLaporan(laps, masters, unitKerjaId)
  const capaianTw4Rows = capaianRowsFromLaporan(records, masters, unitKerjaId)

  const pkDisetujui = pkRows.length
  const pemantauanTw4Disetujui = capaianTw4Rows.length
  const ready = pkDisetujui > 0 && pemantauanTw4Disetujui > 0

  const tw4LaporanId = tw4Meta?.id ?? null
  const tw4LaporanStatus = tw4Meta?.status ?? ''

  return {
    pkRows,
    capaianTw4Rows,
    summary: { pkDisetujui, pemantauanTw4Disetujui },
    dataSource: ready ? 'sireva_pk_dan_pemantauan_tw4' : 'kosong',
    tw4LaporanId,
    tw4LaporanStatus,
    canSubmitTahunan: ready,
    statusMessage: buildStatusMessage({
      pkDisetujui,
      pemantauanTw4Disetujui,
      tw4LaporanId,
      tw4LaporanStatus,
    }),
  }
}

export async function compileLaporanTahunanUnitSummaries(tahun: number): Promise<LaporanTahunanUnitSummary[]> {
  const raw = await $fetch<unknown>('/api/kinerja-level-laporan', {
    query: { tahun, triwulan: 'IV', status: 'approved' },
  })
  const list = (Array.isArray(raw) ? raw : []) as Record<string, unknown>[]
  const units = new Set<string>()
  for (const row of list) {
    const u = String(row.unitKerjaNama ?? row.unit_kerja_nama ?? '').trim()
    if (u) units.add(u)
  }
  const out: LaporanTahunanUnitSummary[] = []
  for (const unitLabel of [...units].sort((a, b) => a.localeCompare(b, 'id'))) {
    const compiled = await compileLaporanTahunanData({ tahun, unitKerja: unitLabel })
    out.push({
      unitLabel,
      pkDisetujui: compiled.summary.pkDisetujui,
      pemantauanTw4Disetujui: compiled.summary.pemantauanTw4Disetujui,
    })
  }
  return out
}

/** Uji kesesuaian snapshot dokumen TW IV (jika ada) dengan hitungan DB — hanya diagnostik. */
export async function diagTw4SnapshotVsDb(opts: {
  tahun: number
  unitKerja: string
}): Promise<{ db: LaporanTahunanSummary; snap: LaporanTahunanSummary | null }> {
  const compiled = await compileLaporanTahunanData(opts)
  let snap: LaporanTahunanSummary | null = null
  try {
    const raw = await $fetch<unknown>('/api/laporan-kinerja-triwulan', {
      query: {
        tahun: opts.tahun,
        unitKerja: opts.unitKerja.trim(),
        triwulan: triwulanRomanToFormLabel('IV'),
      },
    })
    const list = (Array.isArray(raw) ? raw : raw != null ? [raw] : []) as Record<string, unknown>[]
    const parsed = parseLaporanTriwulanSnapshotFromReport(list[0])
    if (parsed) {
      snap = {
        pkDisetujui: parsed.pkRows.length,
        pemantauanTw4Disetujui: parsed.capaianRows.length,
      }
    }
  } catch {
    /* ignore */
  }
  return { db: compiled.summary, snap }
}