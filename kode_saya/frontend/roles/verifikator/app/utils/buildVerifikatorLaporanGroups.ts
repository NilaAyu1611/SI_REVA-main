import type { KinerjaIntegrationLevel, LaporanTriwulan } from '@/utils/kinerjaIntegrationStore'
import {
  computeCapaianPct,
  getLevelLaporanForUnit,
  getLevelPkUsulanForUnit,
} from '@/utils/kinerjaIntegrationStore'
import { parseRenstraTargetNumber } from '@/utils/buildUnitPemantauanIndicators'
import { pkUsulanStoreRecordId } from '@/utils/kinerjaPkRecordId'
import {
  masterIndikatorIdFromRow,
  masterIndikatorKodeDisplay,
  masterIndikatorNamaFromRow,
  masterRenstraTargetDisplay,
  masterSsKodeDisplay,
  planningLevelToSasaranLevel,
  unwrapMasterFlatList,
  type KinerjaPlanningLevel,
} from '@/utils/kinerjaMasterBridge'
import { kegiatanIntegrationRowKey, resolveKegiatanRecordId } from '@/utils/kinerjaKegiatanRecordId'
import { resolveStrategisRecordId, strategisIntegrationRowKey } from '@/utils/kinerjaStrategisRecordId'
import { resolveProgramRecordId, programIntegrationRowKey } from '@/utils/kinerjaProgramRecordId'
import { canonicalSpKodeFromFlatRow, parseMasterSpFlatList } from '@/utils/masterSasaranProgramApi'
import {
  hasLinkedProgramIndikator,
  isBridgeSpRow,
  type RawSasaranProgramRow,
} from '@/utils/masterSasaranProgramRows'
import { resolveSasaranKodeFromRow } from '@/utils/renstraLanOfficial'
import { normalizeFlatSasaranList } from '@/utils/sasaranStrategisApi'
import {
  indexPemantauanApiByIndikatorId,
  type PemantauanApiIndexEntry,
} from '@/utils/pemantauanLaporanIntegrationBridge'
import { formatPemantauanNum } from '@/utils/pemantauanDisplay'
import { PEMANTAUAN_TW_ORDER } from '@/utils/unitPemantauanTriwulan'
import type { VerifikatorLaporanUnitGroup } from '@/utils/verifikatorLaporanRows'
import {
  laporanVisibleToVerifikator,
  verifikatorLaporanStatusBucket,
  verifikatorLaporanStatusLabel,
  verifikatorTriwulanShort,
  type VerifikatorLaporanRow,
} from '@/utils/verifikatorLaporanRows'
import type { SasaranLevel } from '@/utils/masterSasaranDisplay'

function rowUnit(row: Record<string, unknown>): string {
  const names = row.unitKerjaNames
  if (Array.isArray(names) && names.length) return names.map(String).join(', ')
  return (
    String(
      row.unit_kerja
        ?? row.unitKerjaNama
        ?? row.unitKerja
        ?? row.pengampu
        ?? row.ownerUnitName
        ?? '',
    ).trim() || 'Unit Kerja'
  )
}

function rowUnitKerjaId(row: Record<string, unknown>): number | null {
  const uk = Number(row.unit_kerja_id ?? row.unitKerjaId ?? 0)
  return Number.isFinite(uk) && uk > 0 ? uk : null
}

function resolveLaporanCell(
  level: KinerjaIntegrationLevel,
  recordId: number | string,
  y: number,
  tw: LaporanTriwulan,
  pkTarget: number | null,
  apiEntry: PemantauanApiIndexEntry | undefined,
  unitKerjaId?: number | null,
  apiCapaianTriwulan?: LaporanTriwulan,
) {
  const lap = getLevelLaporanForUnit(level, recordId, y, tw, unitKerjaId)
  const apiTw = apiCapaianTriwulan ?? tw
  const apiFallback =
    apiEntry?.realisasi != null && tw === apiTw && !laporanVisibleToVerifikator(lap?.status)
  let realisasi = lap?.realisasi ?? null
  if (realisasi == null && apiFallback) realisasi = apiEntry!.realisasi
  const hasRealisasi = realisasi != null
  const statusSource =
    apiFallback && !laporanVisibleToVerifikator(lap?.status) ? 'approved' : lap?.status
  const status = verifikatorLaporanStatusBucket(statusSource, hasRealisasi)
  const targetPk = pkTarget ?? lap?.targetPkDisetujui ?? apiEntry?.target ?? null
  const cap = computeCapaianPct(targetPk, realisasi ?? null)
  return { lap, realisasi, hasRealisasi, status, targetPk, cap, apiFallback }
}

type LevelBuildOpts = {
  level: KinerjaIntegrationLevel
  planningLevel: KinerjaPlanningLevel
  sasaranLevel: SasaranLevel
  masterRaw: unknown
  pemantauanRaw?: unknown
  tahun: string
  triwulanFilter: LaporanTriwulan | 'all'
  resolveRecordId: (row: Record<string, unknown>, lineIndex: number) => number | string
  integrationRowKey: (recordId: number | string) => string
  eachMasterRow: (flat: Record<string, unknown>[], onRow: (row: Record<string, unknown>, lineIndex: number) => void) => void
  sasaranKode: (row: Record<string, unknown>, flat: Record<string, unknown>[], recordId: number | string) => string
  sasaranTitle: (row: Record<string, unknown>) => string
  /** Ringkasan Super Admin / unit read-only: tampilkan baris PK disetujui meski laporan belum di cache lokal. */
  showPkApprovedWithoutLaporan?: boolean
  /** Super Admin: tampilkan baris jika laporan sudah di server walaupun cache PK lokal belum ter-hydrate. */
  trustServerLaporan?: boolean
  /** Triwulan yang dipakai untuk capaian dari API `/pemantauan-*` (bukan localStorage). */
  apiCapaianTriwulan?: LaporanTriwulan
}

export type BuildLaporanVerifikatorGroupsExtra = Pick<
  LevelBuildOpts,
  'showPkApprovedWithoutLaporan' | 'trustServerLaporan' | 'apiCapaianTriwulan'
>

function buildLevelLaporanVerifikatorGroups(opts: LevelBuildOpts): VerifikatorLaporanUnitGroup[] {
  const y = Number(opts.tahun)
  if (!Number.isFinite(y)) return []

  const twList = opts.triwulanFilter === 'all' ? [...PEMANTAUAN_TW_ORDER] : [opts.triwulanFilter]
  const flat = unwrapMasterFlatList(opts.masterRaw)
  const apiIndex = indexPemantauanApiByIndikatorId(opts.pemantauanRaw ?? [])
  const map = new Map<string, VerifikatorLaporanUnitGroup>()
  let lineIndex = 0

  opts.eachMasterRow(flat, (row, idx) => {
    const recordIdRaw = opts.resolveRecordId(row, idx ?? lineIndex++)
    const ukId = rowUnitKerjaId(row)
    const recordId =
      opts.level === 'kegiatan' && ukId != null
        ? pkUsulanStoreRecordId('kegiatan', recordIdRaw, ukId)
        : opts.level === 'program' && ukId != null
          ? pkUsulanStoreRecordId('program', recordIdRaw, ukId)
          : recordIdRaw
    const pk = getLevelPkUsulanForUnit(opts.level, recordIdRaw, y, ukId)
    const pkReady = Boolean(pk && pk.status === 'approved' && pk.targetDisetujui != null)
    const serverLaporanReady =
      opts.trustServerLaporan &&
      twList.some((tw) => {
        const lap = getLevelLaporanForUnit(opts.level, recordId, y, tw, ukId)
        return laporanVisibleToVerifikator(lap?.status)
      })
    if (!pkReady && !serverLaporanReady) return

    const unitLabel = rowUnit(row)
    const groupKey = `unit:${unitLabel.toLowerCase()}`
    let group = map.get(groupKey)
    if (!group) {
      group = { groupKey, unitLabel, rows: [] }
      map.set(groupKey, group)
    }

    const sasaranKode = opts.sasaranKode(row, flat, recordId)
    const sasaranTitle = opts.sasaranTitle(row)
    const indikatorLabel = masterIndikatorNamaFromRow(row)
    const kodeIk = masterIndikatorKodeDisplay(row, opts.sasaranLevel)
    const targetRenstra = masterRenstraTargetDisplay(row, opts.tahun, opts.sasaranLevel)
    const targetRenstraNum = parseRenstraTargetNumber(targetRenstra)
    const baseKey = opts.integrationRowKey(recordIdRaw)
    const indNum = masterIndikatorIdFromRow(row, opts.sasaranLevel)
    const apiEntry =
      indNum != null && apiIndex.has(indNum) ? apiIndex.get(indNum)! : undefined

    for (const tw of twList) {
      const { lap, realisasi, status, cap, apiFallback } = resolveLaporanCell(
        opts.level,
        recordId,
        y,
        tw,
        pk?.targetDisetujui ?? null,
        apiEntry,
        ukId,
        opts.apiCapaianTriwulan,
      )

      const lapVisible = laporanVisibleToVerifikator(lap?.status)
      if (!lapVisible && !apiFallback && !opts.showPkApprovedWithoutLaporan) continue

      group.rows.push({
        rowKey: `${baseKey}:${tw}`,
        recordId,
        unitKerjaId: ukId,
        unitLabel,
        sasaranKode,
        sasaranTitle,
        kodeIk,
        indikatorLabel,
        triwulan: tw,
        triwulanLabel: verifikatorTriwulanShort(tw),
        integrationLevel: opts.level,
        targetRenstraDisplay: targetRenstra,
        targetDisplay: formatPemantauanNum(pk?.targetDisetujui ?? lap?.targetPkDisetujui),
        realisasiDisplay:
          realisasi != null ? formatPemantauanNum(realisasi) : '—',
        capaianPct: cap ?? 0,
        capaianPctRenstra: computeCapaianPct(targetRenstraNum, realisasi ?? null),
        status,
        statusLabel: verifikatorLaporanStatusLabel(status),
        laporanStatus: lap?.status ?? null,
      })
    }
  })

  for (const g of map.values()) {
    g.rows.sort((a, b) => {
      const s = a.sasaranKode.localeCompare(b.sasaranKode, 'id')
      if (s !== 0) return s
      const i = a.indikatorLabel.localeCompare(b.indikatorLabel, 'id')
      if (i !== 0) return i
      return PEMANTAUAN_TW_ORDER.indexOf(a.triwulan) - PEMANTAUAN_TW_ORDER.indexOf(b.triwulan)
    })
  }

  return [...map.values()]
    .filter((g) => g.rows.length > 0)
    .sort((a, b) => a.unitLabel.localeCompare(b.unitLabel, 'id'))
}

/** Baris verifikator: indikator × triwulan (SK, master + integrasi + API pemantauan). */
export function buildKegiatanLaporanVerifikatorGroups(
  skRaw: unknown,
  tahun: string,
  triwulanFilter: LaporanTriwulan | 'all',
  pemantauanRaw?: unknown,
  extra?: BuildLaporanVerifikatorGroupsExtra,
): VerifikatorLaporanUnitGroup[] {
  return buildLevelLaporanVerifikatorGroups({
    level: 'kegiatan',
    planningLevel: 'kegiatan',
    sasaranLevel: 'SK',
    masterRaw: skRaw,
    pemantauanRaw,
    tahun,
    triwulanFilter,
    resolveRecordId: resolveKegiatanRecordId,
    integrationRowKey: kegiatanIntegrationRowKey,
    eachMasterRow: (flat, onRow) => {
      flat.forEach((row, i) => onRow(row, i))
    },
    sasaranKode: (row) =>
      String(row.kode ?? row.kode_sk ?? resolveSasaranKodeFromRow('SK', row) ?? 'SK'),
    sasaranTitle: (row) =>
      String(row.sasaran_kegiatan_text ?? row.sasaranText ?? row.sasaran ?? 'Sasaran kegiatan'),
    ...extra,
  })
}

export function buildStrategisLaporanVerifikatorGroups(
  ssRaw: unknown,
  tahun: string,
  triwulanFilter: LaporanTriwulan | 'all',
  pemantauanRaw?: unknown,
  extra?: BuildLaporanVerifikatorGroupsExtra,
): VerifikatorLaporanUnitGroup[] {
  return buildLevelLaporanVerifikatorGroups({
    level: 'strategis',
    planningLevel: 'strategis',
    sasaranLevel: 'SS',
    masterRaw: ssRaw,
    pemantauanRaw,
    tahun,
    triwulanFilter,
    resolveRecordId: resolveStrategisRecordId,
    integrationRowKey: strategisIntegrationRowKey,
    eachMasterRow: (flat, onRow) => {
      let i = 0
      for (const row of normalizeFlatSasaranList(flat)) {
        const ind = masterIndikatorIdFromRow(row, 'SS')
        if (ind == null || ind <= 0) continue
        onRow(row, i++)
      }
    },
    sasaranKode: (row, flat) => masterSsKodeDisplay(row, flat),
    sasaranTitle: (row) =>
      String(row.sasaranText ?? row.namaSs ?? row.sasaran_text ?? 'Sasaran strategis').trim(),
    ...extra,
  })
}

export function buildProgramLaporanVerifikatorGroups(
  spRaw: unknown,
  tahun: string,
  triwulanFilter: LaporanTriwulan | 'all',
  pemantauanRaw?: unknown,
  extra?: BuildLaporanVerifikatorGroupsExtra,
): VerifikatorLaporanUnitGroup[] {
  const list = parseMasterSpFlatList(spRaw)
  return buildLevelLaporanVerifikatorGroups({
    level: 'program',
    planningLevel: 'program',
    sasaranLevel: 'SP',
    masterRaw: list,
    pemantauanRaw,
    tahun,
    triwulanFilter,
    resolveRecordId: resolveProgramRecordId,
    integrationRowKey: programIntegrationRowKey,
    eachMasterRow: (_flat, onRow) => {
      let i = 0
      for (const row of list) {
        if (isBridgeSpRow(row as RawSasaranProgramRow)) continue
        if (!hasLinkedProgramIndikator(row as RawSasaranProgramRow)) continue
        onRow(row as Record<string, unknown>, i++)
      }
    },
    sasaranKode: (row, flat) => {
      const fromCanonical = canonicalSpKodeFromFlatRow(row, flat)
      if (fromCanonical !== '—') return fromCanonical
      const db = resolveSasaranKodeFromRow('SP', row)
      return db !== '—' ? db : 'SP.01'
    },
    sasaranTitle: (row) =>
      String(row.sasaran_program_text ?? row.nama_sp ?? row.sasaranText ?? 'Sasaran program').trim(),
    ...extra,
  })
}

/** Helper agar level pemantauan selaras dengan kode master. */
export function planningLevelForPemantauanVariant(
  variant: 'strategis' | 'program' | 'kegiatan',
): { integration: KinerjaIntegrationLevel; sasaran: SasaranLevel } {
  return {
    integration: variant,
    sasaran: planningLevelToSasaranLevel(variant),
  }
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