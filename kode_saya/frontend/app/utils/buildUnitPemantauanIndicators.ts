import type { LaporanTriwulan } from '@/utils/kinerjaIntegrationStore'
import {
  computeCapaianPct,
  getLevelLaporan,
  getLevelLaporanForUnit,
  getLevelPkUsulan,
  getLevelPkUsulanForUnit,
} from '@/utils/kinerjaIntegrationStore'
import { pkUsulanStoreRecordId } from '@/utils/kinerjaPkRecordId'
import { resolveProgramPkUsulanFromStore } from '@/utils/programPkUsulanApi'
import { resolveStrategisPkUsulanFromStore } from '@/utils/strategisPkUsulanApi'
import { kegiatanIntegrationRowKey, resolveKegiatanRecordId } from '@/utils/kinerjaKegiatanRecordId'
import { programIntegrationRowKey, resolveProgramRecordId } from '@/utils/kinerjaProgramRecordId'
import { strategisIntegrationRowKey, resolveStrategisRecordId } from '@/utils/kinerjaStrategisRecordId'
import {
  masterIndikatorIdFromRow,
  masterIndikatorKodeDisplay,
  masterIndikatorNamaFromRow,
  masterRenstraTargetDisplay,
  masterSsKodeDisplay,
  unwrapMasterFlatList,
} from '@/utils/kinerjaMasterBridge'
import { canonicalSpKodeFromFlatRow, parseMasterSpFlatList } from '@/utils/masterSasaranProgramApi'
import {
  hasLinkedProgramIndikator,
  isBridgeSpRow,
  type RawSasaranProgramRow,
} from '@/utils/masterSasaranProgramRows'
import { targetForYear } from '@/utils/masterSasaranDisplay'
import { resolveSasaranKodeFromRow } from '@/utils/renstraLanOfficial'
import { normalizeFlatSasaranList } from '@/utils/sasaranStrategisApi'
import {
  formatRealisasiDisplay,
  PEMANTAUAN_TW_ORDER,
  pemantauanLaporanStatusLabel,
  pemantauanLaporanStatusTone,
} from '@/utils/unitPemantauanTriwulan'
import {
  UNIT_PEMANTAUAN_LEVEL,
  type UnitPemantauanLevel,
} from '@/utils/unitPemantauanLevelConfig'

type TwMap<T> = Record<LaporanTriwulan, T>

export type UnitPemantauanIndicatorRow = {
  rowKey: string
  recordId: number | string
  indikatorKinerjaId: number | null
  sasaranKey: string
  kode: string
  kodeIk: string
  sasaranTitle: string
  indikatorLabel: string
  targetRenstra: string
  /** Angka target Renstra tahun berjalan (untuk % capaian). */
  targetRenstraNum: number | null
  targetPk: string
  targetPkNum: number
  targetRenstraTahunDepan: string
  targetRenstraTahunDepanNum: number | null
  twRealisasi: TwMap<string>
  twPct: TwMap<number | null>
  twPctRenstra: TwMap<number | null>
  twStatusLabel: TwMap<string>
  twTone: TwMap<string>
  twCatatan: TwMap<string>
  twUpdatedAt: TwMap<string>
  satuanDisplay: string
}

function rowUnit(row: Record<string, unknown>): string {
  const names = row.unitKerjaNames
  if (Array.isArray(names) && names.length) return names.map(String).join(', ')
  return String(
    row.unit_kerja ?? row.unitKerjaNama ?? row.pengampu ?? row.ownerUnitName ?? '',
  ).trim()
}

function rowMatchesLoggedUnit(
  row: Record<string, unknown>,
  unitNameLower: string,
  filterByUnit: boolean,
): boolean {
  if (!filterByUnit || !unitNameLower) return true
  const uk = rowUnit(row).toLowerCase()
  if (!uk) return true
  return uk.includes(unitNameLower) || unitNameLower.includes(uk)
}

function buildTwMaps(
  level: UnitPemantauanLevel,
  recordId: number | string,
  targetPkNum: number,
  targetRenstraNum: number | null,
  y: number,
  unitKerjaId?: number | null,
): Pick<
  UnitPemantauanIndicatorRow,
  | 'twRealisasi'
  | 'twPct'
  | 'twPctRenstra'
  | 'twStatusLabel'
  | 'twTone'
  | 'twCatatan'
  | 'twUpdatedAt'
> {
  const integration = UNIT_PEMANTAUAN_LEVEL[level].integrationLevel
  const twRealisasi = {} as TwMap<string>
  const twPct = {} as TwMap<number | null>
  const twPctRenstra = {} as TwMap<number | null>
  const twStatusLabel = {} as TwMap<string>
  const twTone = {} as TwMap<string>
  const twCatatan = {} as TwMap<string>
  const twUpdatedAt = {} as TwMap<string>
  for (const tw of PEMANTAUAN_TW_ORDER) {
    const lap =
      integration === 'program' || integration === 'kegiatan'
        ? getLevelLaporanForUnit(integration, recordId, y, tw, unitKerjaId)
        : getLevelLaporan(integration, recordId, y, tw)
    const r = lap?.realisasi ?? null
    twRealisasi[tw] = formatRealisasiDisplay(r)
    twPct[tw] = computeCapaianPct(targetPkNum, r)
    twPctRenstra[tw] = computeCapaianPct(targetRenstraNum, r)
    const st = lap?.status ?? null
    twStatusLabel[tw] = pemantauanLaporanStatusLabel(st)
    twTone[tw] = pemantauanLaporanStatusTone(st, r != null)
    const cat = lap?.catatanVerifikator?.trim() ?? ''
    twCatatan[tw] = st === 'rejected' && cat ? cat : ''
    twUpdatedAt[tw] = lap?.updatedAt ? lap.updatedAt : ''
  }
  return { twRealisasi, twPct, twPctRenstra, twStatusLabel, twTone, twCatatan, twUpdatedAt }
}

/** PK disetujui untuk form pemantauan (selaras unit ↔ verifikator, termasuk kunci scoped SP/SK). */
export function resolveUnitPemantauanPk(
  level: UnitPemantauanLevel,
  recordId: number | string,
  y: number,
  unitKerjaId?: number | null,
) {
  if (!Number.isFinite(y)) return null
  if (level === 'strategis') return resolveStrategisPkUsulanFromStore(recordId, y)
  if (level === 'program') return resolveProgramPkUsulanFromStore(recordId, unitKerjaId ?? null, y)
  return getLevelPkUsulanForUnit('kegiatan', recordId, y, unitKerjaId)
}

function rowUnitKerjaId(row: Record<string, unknown>): number | null {
  const uk = Number(row.unit_kerja_id ?? row.unitKerjaId ?? 0)
  return Number.isFinite(uk) && uk > 0 ? uk : null
}

function raPaketApprovedForIndikator(recordId: number | string, y: number): boolean {
  const ra = getLevelPkUsulan('rencana-aksi', recordId, y)
  return ra?.status === 'approved'
}

export function parseRenstraTargetNumber(display: string): number | null {
  const s = String(display ?? '').trim()
  if (!s || s === '—') return null
  const n = Number(s.replace(/\s/g, '').replace(',', '.'))
  return Number.isFinite(n) ? n : null
}

function resolveTargetPkNumber(
  pk: ReturnType<typeof resolveApprovedPkForPemantauan>,
  row: Record<string, unknown>,
  y: number,
  sasaranLevel: 'SS' | 'SP' | 'SK',
): number | null {
  const approved = pk?.targetDisetujui
  if (approved != null && Number.isFinite(Number(approved))) return Number(approved)
  const usulan = pk?.targetUsulan
  if (usulan != null && Number.isFinite(Number(usulan))) return Number(usulan)
  const rs = masterRenstraTargetDisplay(row, String(y), sasaranLevel)
  if (rs !== '—' && rs !== '' && Number.isFinite(Number(rs))) return Number(rs)
  return null
}

function pushIndicator(
  out: UnitPemantauanIndicatorRow[],
  level: UnitPemantauanLevel,
  row: Record<string, unknown>,
  recordId: number | string,
  rowKey: string,
  sasaranKey: string,
  kode: string,
  sasaranTitle: string,
  y: number,
  loggedUnitKerjaId?: number | null,
) {
  const sasaranLevel = UNIT_PEMANTAUAN_LEVEL[level].sasaranLevel
  const ukId = rowUnitKerjaId(row) ?? loggedUnitKerjaId ?? null
  const pk = resolveUnitPemantauanPk(level, recordId, y, ukId)
  const pkApproved = !!(pk?.status === 'approved' && pk.targetDisetujui != null)
  const raApproved = raPaketApprovedForIndikator(recordId, y)
  if (!pkApproved && !raApproved) return

  const targetPkNum = resolveTargetPkNumber(pk, row, y, sasaranLevel)
  if (targetPkNum == null || !Number.isFinite(targetPkNum)) return
  const targetRenstra = masterRenstraTargetDisplay(row, String(y), sasaranLevel)
  const targetRenstraNum = parseRenstraTargetNumber(targetRenstra)
  const tw = buildTwMaps(level, recordId, targetPkNum, targetRenstraNum, y, ukId)
  const nextYear = String(y + 1)
  const rsNext =
    sasaranLevel === 'SS'
      ? masterRenstraTargetDisplay(row, nextYear, 'SS')
      : targetForYear(row, nextYear, sasaranLevel)
  const targetRenstraTahunDepanNum =
    rsNext != null && rsNext !== '' && rsNext !== '—' && !Number.isNaN(Number(rsNext))
      ? Number(rsNext)
      : null

  const indId = masterIndikatorIdFromRow(row, sasaranLevel)

  out.push({
    rowKey,
    recordId,
    indikatorKinerjaId: indId != null && indId > 0 ? indId : null,
    sasaranKey,
    kode,
    kodeIk: masterIndikatorKodeDisplay(row, sasaranLevel),
    sasaranTitle,
    indikatorLabel: masterIndikatorNamaFromRow(row),
    targetRenstra,
    targetRenstraNum,
    targetPk: String(targetPkNum),
    targetPkNum,
    targetRenstraTahunDepan:
      targetRenstraTahunDepanNum != null ? String(targetRenstraTahunDepanNum) : '—',
    targetRenstraTahunDepanNum,
    satuanDisplay: String(row.satuan ?? row.indikator_satuan ?? row.indikatorSatuan ?? '').trim(),
    ...tw,
  })
}

export function buildUnitPemantauanIndicators(
  level: UnitPemantauanLevel,
  masterRaw: unknown,
  tahun: string,
  unitNameLower: string,
  loggedUnitKerjaId?: number | null,
): UnitPemantauanIndicatorRow[] {
  const meta = UNIT_PEMANTAUAN_LEVEL[level]
  const y = Number(tahun)
  const out: UnitPemantauanIndicatorRow[] = []
  let lineIndex = 0

  if (level === 'kegiatan') {
    for (const row of unwrapMasterFlatList(masterRaw)) {
      if (!rowMatchesLoggedUnit(row, unitNameLower, meta.filterByLoggedUnit)) continue
      const recordIdRaw = resolveKegiatanRecordId(row, lineIndex++)
      const ukId = rowUnitKerjaId(row) ?? loggedUnitKerjaId ?? null
      const recordId =
        ukId != null
          ? pkUsulanStoreRecordId('kegiatan', recordIdRaw, ukId)
          : recordIdRaw
      const rowKey = kegiatanIntegrationRowKey(recordIdRaw)
      const skId = Number(row.id ?? row.skId ?? 0)
      const sasaranKey = String(skId || row.sasaran_kegiatan_text || row.sasaranText || recordId)
      const kode = String(row.kode ?? row.kode_sk ?? `SK-${recordId}`)
      const title = String(row.sasaran_kegiatan_text ?? row.sasaranText ?? '')
      pushIndicator(out, level, row, recordId, rowKey, sasaranKey, kode, title, y, loggedUnitKerjaId)
    }
    return out
  }

  if (level === 'program') {
    const list = parseMasterSpFlatList(masterRaw)
    for (const rawRow of list) {
      if (isBridgeSpRow(rawRow as RawSasaranProgramRow)) continue
      if (!hasLinkedProgramIndikator(rawRow as RawSasaranProgramRow)) continue
      const row = rawRow as Record<string, unknown>
      if (!rowMatchesLoggedUnit(row, unitNameLower, meta.filterByLoggedUnit)) continue
      const recordIdRaw = resolveProgramRecordId(row, lineIndex++)
      const ukId = rowUnitKerjaId(row) ?? loggedUnitKerjaId ?? null
      const recordId =
        ukId != null ? pkUsulanStoreRecordId('program', recordIdRaw, ukId) : recordIdRaw
      const rowKey = programIntegrationRowKey(recordIdRaw)
      const spId = Number(row.id ?? row.spId ?? 0)
      const sasaranKey = String(spId || row.sasaran_program_text || recordId)
      const fromCanonical = canonicalSpKodeFromFlatRow(row, list)
      const kode =
        fromCanonical !== '—'
          ? fromCanonical
          : resolveSasaranKodeFromRow('SP', row) !== '—'
            ? resolveSasaranKodeFromRow('SP', row)
            : meta.defaultSasaranKode
      const title = String(row.sasaran_program_text ?? row.nama_sp ?? row.sasaranText ?? '')
      pushIndicator(out, level, row, recordId, rowKey, sasaranKey, kode, title, y, loggedUnitKerjaId)
    }
    return out
  }

  const flat = normalizeFlatSasaranList(masterRaw)
  for (const row of flat) {
    if (!rowMatchesLoggedUnit(row, unitNameLower, meta.filterByLoggedUnit)) continue
    const indId = masterIndikatorIdFromRow(row, 'SS')
    if (indId == null || indId <= 0) continue
    const recordId = resolveStrategisRecordId(row, lineIndex++)
    const rowKey = strategisIntegrationRowKey(recordId)
    const ssId = Number(row.ssId ?? String(row.id ?? '').split('-')[0] ?? 0)
    const sasaranKey = String(ssId || row.sasaranText || recordId)
    const kode = masterSsKodeDisplay(row, flat)
    const title = String(row.sasaranText ?? row.namaSs ?? row.sasaran_text ?? 'Sasaran strategis')
    pushIndicator(out, level, row, recordId, rowKey, sasaranKey, kode, title, y, loggedUnitKerjaId)
  }

  return out
}