import type { KinerjaIntegrationLevel, LaporanTriwulan } from '@/utils/kinerjaIntegrationStore'
import {
  computeCapaianPct,
  getLevelLaporan,
  getLevelPkUsulan,
} from '@/utils/kinerjaIntegrationStore'
import { masterIndikatorKodeDisplay } from '@/utils/kinerjaMasterBridge'
import { targetForYear } from '@/utils/masterSasaranDisplay'
import { resolveKegiatanRecordId, kegiatanIntegrationRowKey } from '@/utils/kinerjaKegiatanRecordId'
import { formatPemantauanNum } from '@/utils/pemantauanDisplay'
import { PEMANTAUAN_TW_ORDER } from '@/utils/unitPemantauanTriwulan'
import type { VerifikatorLaporanUnitGroup } from '@/utils/verifikatorLaporanRows'
import {
  verifikatorLaporanStatusBucket,
  verifikatorLaporanStatusLabel,
  verifikatorTriwulanShort,
  type VerifikatorLaporanRow,
} from '@/utils/verifikatorLaporanRows'

function unwrapList(raw: unknown): Record<string, unknown>[] {
  if (Array.isArray(raw)) return raw as Record<string, unknown>[]
  if (raw && typeof raw === 'object' && Array.isArray((raw as { data?: unknown }).data)) {
    return (raw as { data: Record<string, unknown>[] }).data
  }
  return []
}

function rowUnit(row: Record<string, unknown>): string {
  return String(row.unit_kerja ?? row.unitKerjaNama ?? row.pengampu ?? '').trim() || 'Unit Kerja'
}

/** Baris verifikator: indikator × triwulan (SK, data integrasi). */
export function buildKegiatanLaporanVerifikatorGroups(
  skRaw: unknown,
  tahun: string,
  triwulanFilter: LaporanTriwulan | 'all',
): VerifikatorLaporanUnitGroup[] {
  const y = Number(tahun)
  if (!Number.isFinite(y)) return []

  const twList =
    triwulanFilter === 'all' ? [...PEMANTAUAN_TW_ORDER] : [triwulanFilter]
  const map = new Map<string, VerifikatorLaporanUnitGroup>()
  let lineIndex = 0

  for (const row of unwrapList(skRaw)) {
    const recordId = resolveKegiatanRecordId(row, lineIndex++)
    const pk = getLevelPkUsulan('kegiatan', recordId, y)
    if (!pk || pk.status !== 'approved' || pk.targetDisetujui == null) continue

    const unitLabel = rowUnit(row)
    const groupKey = `unit:${unitLabel.toLowerCase()}`
    let group = map.get(groupKey)
    if (!group) {
      group = { groupKey, unitLabel, rows: [] }
      map.set(groupKey, group)
    }

    const sasaranKode = String(row.kode ?? row.kode_sk ?? `SK-${recordId}`)
    const sasaranTitle = String(row.sasaran_kegiatan_text ?? row.sasaranText ?? 'Sasaran kegiatan')
    const indikatorLabel = String(row.indikator_kinerja ?? row.indikatorNama ?? 'Indikator')
    const kodeIk = masterIndikatorKodeDisplay(row, 'SK')
    const renstraRaw = targetForYear(row, String(y), 'SK')
    const targetRenstra =
      renstraRaw != null && renstraRaw !== ''
        ? String(renstraRaw)
        : '—'
    const baseKey = kegiatanIntegrationRowKey(recordId)

    for (const tw of twList) {
      const lap = getLevelLaporan('kegiatan', recordId, y, tw)
      const hasRealisasi = lap?.realisasi != null
      const status = verifikatorLaporanStatusBucket(lap?.status, hasRealisasi)
      const cap = computeCapaianPct(pk.targetDisetujui, lap?.realisasi ?? null)

      group.rows.push({
        rowKey: `${baseKey}:${tw}`,
        recordId,
        unitLabel,
        sasaranKode,
        sasaranTitle,
        kodeIk,
        indikatorLabel,
        triwulan: tw,
        triwulanLabel: verifikatorTriwulanShort(tw),
        integrationLevel: 'kegiatan',
        targetRenstraDisplay: targetRenstra,
        targetDisplay: formatPemantauanNum(pk.targetDisetujui),
        realisasiDisplay:
          lap?.realisasi != null ? formatPemantauanNum(lap.realisasi) : '—',
        capaianPct: cap ?? 0,
        status,
        statusLabel: verifikatorLaporanStatusLabel(status),
        laporanStatus: lap?.status ?? null,
      })
    }
  }

  for (const g of map.values()) {
    g.rows.sort((a, b) => {
      const s = a.sasaranKode.localeCompare(b.sasaranKode, 'id')
      if (s !== 0) return s
      const i = a.indikatorLabel.localeCompare(b.indikatorLabel, 'id')
      if (i !== 0) return i
      return PEMANTAUAN_TW_ORDER.indexOf(a.triwulan) - PEMANTAUAN_TW_ORDER.indexOf(b.triwulan)
    })
  }

  return [...map.values()].sort((a, b) => a.unitLabel.localeCompare(b.unitLabel, 'id'))
}

export function countLaporanByStatus(
  groups: VerifikatorLaporanUnitGroup[],
  status: VerifikatorLaporanRow['status'],
): number {
  let n = 0
  for (const g of groups) {
    for (const r of g.rows) {
      if (r.status === status) n++
    }
  }
  return n
}