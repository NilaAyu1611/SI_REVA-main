import { getLevelPkUsulanForUnit } from '@/utils/kinerjaIntegrationStore'
import { resolveProgramPkUsulanFromStore } from '@/utils/programPkUsulanApi'
import { resolveStrategisPkUsulanFromStore } from '@/utils/strategisPkUsulanApi'
import { normalizeFlatSasaranList, resolveFlatRowIds } from '@/utils/sasaranStrategisApi'
import { parseMasterSpFlatList, type RawSasaranProgramRow } from '@/utils/masterSasaranProgramApi'
import {
  raPaketStatusUiForIndikator,
  type RaPaketStatusTone,
} from '@/utils/rencanaAksiPaketIntegration'
import type { PkUsulanStatus } from '@/utils/kinerjaTargetDisplay'
import { resolveSkDisplayKode } from '@/utils/masterSasaranKegiatanApi'
import {
  filterRencanaAksiRowsForPlanningLevel,
  rencanaAksiIndikatorKinerjaIdKegiatan,
  rencanaAksiIndikatorProgramId,
  rencanaAksiIndikatorStrategisId,
  rencanaAksiSkId,
  rencanaAksiTitle,
  type RawRencanaAksiRow,
} from '@/utils/masterRencanaAksiRows'
import {
  parseSasaranKegiatanApiList,
  resolveSpIndukDisplay,
  sasaranKegiatanDisplayTitle,
  type RawSasaranKegiatanRow,
} from '@/utils/masterSasaranKegiatanRows'
import { displaySkIndikatorKode, parseIkskSequenceFromDbKode } from '@/utils/renstraIndikatorKode'
import { sasaranNamaTanpaKode } from '@/utils/renstraLanOfficial'
import { compareUnitFilterNames } from '@/utils/sasaranUnitFilter'
import type { UnitInputLockLevel } from '@/utils/unitInputLockDisplay'

function kodeSkTampilan(skRaw: unknown, skId: number, skRow: RawSasaranKegiatanRow | undefined): string {
  const k = resolveSkDisplayKode(skRaw, skId, skRow ? (skRow as Record<string, unknown>) : null)
  return k || '—'
}

export type RaPlanningActivity = {
  id: number
  title: string
  rowKey: string
  displayNo: number
}

export type RaPlanningIndikatorBlock = {
  indikatorKinerjaId: number
  indikatorLabel: string
  targetDisplay: string
  pkApproved: boolean
  activities: RaPlanningActivity[]
  /** Status paket RA ke verifikator (localStorage integration). */
  paketStatus?: PkUsulanStatus
  paketStatusLabel: string
  paketStatusTone: RaPaketStatusTone
  catatanVerifikator: string | null
  canEditActivities: boolean
  canSubmitPaket: boolean
  /** Verifikator membuka input untuk indikator ini (scope rencana-aksi). */
  verifikatorInputOpen: boolean
  /** Tingkat kunci input verifikator (global / unit / indikator). */
  inputLockLevel: UnitInputLockLevel
  /** Jumlah aktivitas sebelum filter pencarian (hanya saat daftar difilter). */
  activitiesTotalBeforeFilter?: number
}

export type RaPlanningSkGroup = {
  skId: number
  spId: number
  unitKerja: string
  kodeSk: string
  sasaranTitle: string
  spKode: string
  spNama: string
  indicators: RaPlanningIndikatorBlock[]
}

function pushPlanningActivity(
  map: Map<number, RaPlanningActivity[]>,
  indId: number,
  act: RaPlanningActivity,
) {
  if (!indId) return
  const list = map.get(indId) ?? []
  if (list.some((a) => a.id === act.id)) return
  list.push(act)
  map.set(indId, list)
}

function rowMatchesPlanningUnit(
  row: Record<string, unknown>,
  unitFilter: string,
  unitKerjaId?: number | null,
  skipNameFilter?: boolean,
): boolean {
  if (unitKerjaId != null && unitKerjaId > 0) {
    const rowUk = Number(row.unit_kerja_id ?? row.unitKerjaId ?? 0)
    if (rowUk > 0) return rowUk === unitKerjaId
  }
  if (skipNameFilter) return true
  if (!unitFilter) return true
  const unit = String(row.unit_kerja ?? row.unitKerjaNama ?? row.pengampu ?? '').trim()
  return unit === unitFilter
}

function targetPkProgramForIndikator(
  indikatorProgramId: number,
  tahun: number,
  unitKerjaId?: number | null,
): {
  text: string
  approved: boolean
} {
  const pk = resolveProgramPkUsulanFromStore(indikatorProgramId, unitKerjaId ?? null, tahun)
  if (!pk) return { text: 'Belum disetujui', approved: false }
  if (pk.status === 'approved') {
    const t = pk.targetDisetujui ?? pk.targetUsulan
    return { text: t != null ? String(t) : '—', approved: true }
  }
  if (pk.status === 'proposed') {
    return {
      text: pk.targetUsulan != null ? String(pk.targetUsulan) : 'Menunggu verifikasi PK',
      approved: false,
    }
  }
  return { text: 'Belum disetujui', approved: false }
}

function targetPkStrategisForIndikator(
  indikatorStrategisId: number,
  tahun: number,
): {
  text: string
  approved: boolean
} {
  const pk = resolveStrategisPkUsulanFromStore(indikatorStrategisId, tahun)
  if (!pk) return { text: 'Belum disetujui', approved: false }
  if (pk.status === 'approved') {
    const t = pk.targetDisetujui ?? pk.targetUsulan
    return { text: t != null ? String(t) : '—', approved: true }
  }
  if (pk.status === 'proposed') {
    return {
      text: pk.targetUsulan != null ? String(pk.targetUsulan) : 'Menunggu verifikasi PK',
      approved: false,
    }
  }
  return { text: 'Belum disetujui', approved: false }
}

function targetPkForIndikator(
  indikatorKinerjaId: number,
  tahun: number,
  unitKerjaId?: number | null,
): {
  text: string
  approved: boolean
} {
  const pk = getLevelPkUsulanForUnit('kegiatan', indikatorKinerjaId, tahun, unitKerjaId)
  if (!pk) return { text: 'Belum disetujui', approved: false }
  if (pk.status === 'approved') {
    const t = pk.targetDisetujui ?? pk.targetUsulan
    return { text: t != null ? String(t) : '—', approved: true }
  }
  if (pk.status === 'proposed') {
    return {
      text: pk.targetUsulan != null ? String(pk.targetUsulan) : 'Menunggu verifikasi PK',
      approved: false,
    }
  }
  return { text: 'Belum disetujui', approved: false }
}

function indikatorLabelForRow(row: RawSasaranKegiatanRow, skKode: string, rank: number): string {
  const kodeDb = String(row.kode_iku ?? row.kodeIku ?? '').trim()
  const nama = String(row.indikatorNama ?? row.nama_iku ?? row.namaIku ?? '').trim()
  const kode = displaySkIndikatorKode(skKode, kodeDb, rank)
  return nama ? `${kode}: ${nama}` : kode
}

/** Daftar perencanaan: SK → hanya indikator dengan PK disetujui di tahun → aktivitas RA per indikator. */
export function buildRencanaAksiPlanningGroups(options: {
  skRaw: unknown
  raRows: RawRencanaAksiRow[]
  tahun: number
  unitFilter?: string
  unitKerjaId?: number | null
  /** Kunci input verifikator per indikator (rowKey = iku id). */
  isIndikatorInputOpen?: (indikatorKinerjaId: number) => boolean
  inputLockLevelForIndikator?: (indikatorKinerjaId: number) => UnitInputLockLevel
}): RaPlanningSkGroup[] {
  const tahun = options.tahun
  const unitFilter = options.unitFilter?.trim() ?? ''
  const pageUk = options.unitKerjaId ?? null
  const skRows = parseSasaranKegiatanApiList(options.skRaw ?? [])

  const raRows = filterRencanaAksiRowsForPlanningLevel(options.raRows, 'kegiatan')
  const activitiesByIku = new Map<number, RaPlanningActivity[]>()
  const legacyBySk = new Map<number, RaPlanningActivity[]>()

  for (const row of raRows) {
    if (!pageUk || Number(row.unitKerjaId ?? row.unit_kerja_id) !== pageUk ||
      Number(row.tahun) !== tahun) continue
    const id = Number(row.id)
    if (!id) continue
    const title = rencanaAksiTitle(row)
    if (!title) continue
    const act: RaPlanningActivity = {
      id,
      title,
      rowKey: String(id),
      displayNo: 0,
    }
    const ikuId = rencanaAksiIndikatorKinerjaIdKegiatan(row)
    if (ikuId > 0) {
      pushPlanningActivity(activitiesByIku, ikuId, act)
    } else {
      const skId = rencanaAksiSkId(row)
      if (skId > 0) {
        const list = legacyBySk.get(skId) ?? []
        list.push(act)
        legacyBySk.set(skId, list)
      }
    }
  }

  const skMeta = new Map<number, RawSasaranKegiatanRow>()
  for (const row of skRows) {
    const skId = Number(row.id)
    if (skId && !skMeta.has(skId)) skMeta.set(skId, row)
  }

  const indicatorsBySk = new Map<
    number,
    Array<{ ikuId: number; label: string; approved: boolean; target: string; rank: number }>
  >()

  for (const row of skRows) {
    const skId = Number(row.id ?? 0)
    const ikuId = Number(row.indikatorId ?? row.indikator_id ?? 0)
    if (!ikuId || !skId) continue

    if (!rowMatchesPlanningUnit(row as Record<string, unknown>, unitFilter, pageUk)) continue

    const ukRaw = row.unit_kerja_id ?? row.unitKerjaId
    const rowUk =
      ukRaw != null && Number.isFinite(Number(ukRaw)) && Number(ukRaw) > 0 ? Number(ukRaw) : null
    const pkUk = pageUk ?? rowUk
    const pk = targetPkForIndikator(ikuId, tahun, pkUk)
    if (!pk.approved) continue

    const skRow = skMeta.get(skId) ?? row
    const kodeSk = kodeSkTampilan(options.skRaw, skId, skRow)
    const kodeDb = String(row.kode_iku ?? row.kodeIku ?? '')
    const rank = parseIkskSequenceFromDbKode(kodeDb) ?? 1
    const label = indikatorLabelForRow(row, kodeSk, rank)

    const bucket = indicatorsBySk.get(skId) ?? []
    if (!bucket.some((b) => b.ikuId === ikuId)) {
      bucket.push({ ikuId, label, approved: true, target: pk.text, rank })
      indicatorsBySk.set(skId, bucket)
    }
  }

  const groups: RaPlanningSkGroup[] = []

  for (const [skId, inds] of indicatorsBySk) {
    inds.sort((a, b) => a.rank - b.rank || a.label.localeCompare(b.label, 'id'))
    const skRow = skMeta.get(skId)
    const unitKerja = String(skRow?.unit_kerja ?? skRow?.unitKerjaNama ?? skRow?.pengampu ?? '—').trim()
    const spParts = skRow ? resolveSpIndukDisplay(skRow) : { kode: '', nama: '' }
    const sasaranRaw = skRow ? sasaranKegiatanDisplayTitle(skRow) : '—'

    const legacy = legacyBySk.get(skId) ?? []
    const rowUk = Number(skRow?.unit_kerja_id ?? skRow?.unitKerjaId ?? 0)
    const ukId = pageUk != null && pageUk > 0
      ? pageUk
      : Number.isFinite(rowUk) && rowUk > 0 ? rowUk : null
    const blocks: RaPlanningIndikatorBlock[] = inds.map((ind) => {
      const linkedActs = [...(activitiesByIku.get(ind.ikuId) ?? [])]
      const acts = [...linkedActs]
      acts.forEach((a, i) => {
        a.displayNo = i + 1
      })
      const verifikatorInputOpen = options.isIndikatorInputOpen?.(ind.ikuId) !== false
      const inputLockLevel =
        options.inputLockLevelForIndikator?.(ind.ikuId) ??
        (verifikatorInputOpen ? 'open' : 'indikator')
      let paketUi = raPaketStatusUiForIndikator({
        indikatorKinerjaId: ind.ikuId,
        tahun,
        activityCount: linkedActs.length,
        pkApproved: ind.approved,
        planningLevel: 'kegiatan',
        unitKerjaId: ukId,
        inputOpen: verifikatorInputOpen,
      })
      if (linkedActs.length === 0 && legacy.length && inds.length === 1) {
        paketUi = {
          ...paketUi,
          label: 'Aktivitas belum terhubung indikator (data lama) — hapus & tambah ulang',
          canSubmitPaket: false,
        }
      }
      return {
        indikatorKinerjaId: ind.ikuId,
        indikatorLabel: ind.label,
        targetDisplay: ind.target,
        pkApproved: ind.approved,
        activities: acts,
        paketStatus: paketUi.pkgStatus,
        paketStatusLabel: paketUi.label,
        paketStatusTone: paketUi.tone,
        catatanVerifikator: paketUi.catatanVerifikator,
        canEditActivities: paketUi.canEditActivities,
        canSubmitPaket: paketUi.canSubmitPaket,
        verifikatorInputOpen: verifikatorInputOpen,
        inputLockLevel,
      }
    })

    if (legacy.length) {
      if (blocks.length === 1) {
        const only = blocks[0]!
        only.activities = [...only.activities, ...legacy]
        only.activities.forEach((a, i) => {
          a.displayNo = i + 1
        })
      } else {
        blocks.push({
          indikatorKinerjaId: -Math.abs(skId),
          indikatorLabel:
            'Aktivitas belum terpasang ke indikator (SK.01.01 / SK.01.02) — hapus, lalu tambah lewat indikator yang benar',
          targetDisplay: '—',
          pkApproved: true,
          activities: legacy.map((a, i) => ({ ...a, displayNo: i + 1 })),
          paketStatusLabel: 'Tidak terhubung indikator',
          paketStatusTone: 'neutral',
          catatanVerifikator: null,
          canEditActivities: true,
          canSubmitPaket: false,
          verifikatorInputOpen: true,
          inputLockLevel: 'open',
        })
      }
    }

    groups.push({
      skId,
      spId: Number(skRow?.spId ?? skRow?.sp_id ?? 0),
      unitKerja,
      kodeSk: kodeSkTampilan(options.skRaw, skId, skRow),
      sasaranTitle: sasaranNamaTanpaKode(sasaranRaw) || sasaranRaw,
      spKode: spParts.kode && spParts.kode !== '—' ? spParts.kode : '',
      spNama: spParts.nama && spParts.nama !== '—' ? spParts.nama : '',
      indicators: blocks,
    })
  }

  return groups.sort((a, b) => {
    const byUnit = compareUnitFilterNames(a.unitKerja, b.unitKerja)
    if (byUnit !== 0) return byUnit
    return a.kodeSk.localeCompare(b.kodeSk, undefined, { numeric: true })
  })
}

function spLabelForRow(row: RawSasaranProgramRow): string {
  const kode = String(row.kode ?? row.kode_sp ?? '').trim()
  const nama = String(row.indikatorNama ?? row.indikator ?? '').trim()
  const kodeIku = String(row.kode_iku ?? row.kodeIku ?? '').trim()
  const head = kodeIku || kode
  if (head && nama) return `${head}: ${nama}`
  return nama || head || 'Indikator program'
}

/** Eselon I (Setama/Deputi): indikator program dengan PK disetujui → unit isi aktivitas RA. */
export function buildRencanaAksiPlanningGroupsFromProgram(options: {
  spRaw: unknown
  raRows: RawRencanaAksiRow[]
  tahun: number
  unitFilter?: string
  unitKerjaId?: number | null
  isIndikatorInputOpen?: (indikatorProgramId: number) => boolean
  inputLockLevelForIndikator?: (indikatorProgramId: number) => UnitInputLockLevel
}): RaPlanningSkGroup[] {
  const tahun = options.tahun
  const unitFilter = options.unitFilter?.trim() ?? ''
  const uk = options.unitKerjaId ?? null

  const raRows = filterRencanaAksiRowsForPlanningLevel(options.raRows, 'program')
  const activitiesByInd = new Map<number, RaPlanningActivity[]>()
  for (const row of raRows) {
    if (!uk || Number(row.unitKerjaId ?? row.unit_kerja_id) !== uk ||
      Number(row.tahun) !== tahun) continue
    const id = Number(row.id)
    if (!id) continue
    const title = rencanaAksiTitle(row)
    if (!title) continue
    const act: RaPlanningActivity = {
      id,
      title,
      rowKey: String(id),
      displayNo: 0,
    }
    const indId = rencanaAksiIndikatorProgramId(row)
    pushPlanningActivity(activitiesByInd, indId, act)
  }

  const spRows = parseMasterSpFlatList(options.spRaw ?? [])
  const indicatorsBySp = new Map<
    number,
    Array<{ indId: number; label: string; target: string; unit: string }>
  >()

  for (const row of spRows) {
    const spId = Number(row.id ?? 0)
    const indId = Number(row.indikatorId ?? row.indikator_id ?? 0)
    if (!spId || !indId) continue
    const unit = String(row.unit_kerja ?? row.unitKerjaNama ?? row.pengampu ?? '').trim()
    if (!rowMatchesPlanningUnit(row as Record<string, unknown>, unitFilter, uk)) continue

    const pk = targetPkProgramForIndikator(indId, tahun, uk)
    if (!pk.approved) continue

    const label = spLabelForRow(row)
    const bucket = indicatorsBySp.get(spId) ?? []
    if (!bucket.some((b) => b.indId === indId)) {
      bucket.push({ indId, label, target: pk.text, unit })
      indicatorsBySp.set(spId, bucket)
    }
  }

  const groups: RaPlanningSkGroup[] = []
  for (const [spId, inds] of indicatorsBySp) {
    const spRow = spRows.find((r) => Number(r.id) === spId)
    const spKode = String(spRow?.kode ?? spRow?.kode_sp ?? 'SP').trim()
    const spNama = sasaranNamaTanpaKode(
      String(spRow?.sasaran_program_text ?? spRow?.nama_sp ?? 'Sasaran program').trim(),
    )
    const unitKerja =
      inds[0]?.unit ?? String(spRow?.unit_kerja ?? spRow?.unitKerjaNama ?? '—').trim()

    const blocks: RaPlanningIndikatorBlock[] = inds
      .sort((a, b) => a.label.localeCompare(b.label, 'id'))
      .map((ind) => {
        const acts = [...(activitiesByInd.get(ind.indId) ?? [])]
        acts.forEach((a, i) => {
          a.displayNo = i + 1
        })
        const verifikatorInputOpen = options.isIndikatorInputOpen?.(ind.indId) !== false
        const inputLockLevel =
          options.inputLockLevelForIndikator?.(ind.indId) ??
          (verifikatorInputOpen ? 'open' : 'indikator')
        const paketUi = raPaketStatusUiForIndikator({
          indikatorKinerjaId: ind.indId,
          tahun,
          activityCount: acts.length,
          pkApproved: true,
          planningLevel: 'program',
          unitKerjaId: uk,
          inputOpen: verifikatorInputOpen,
        })
        return {
          indikatorKinerjaId: ind.indId,
          indikatorLabel: ind.label,
          targetDisplay: ind.target,
          pkApproved: true,
          activities: acts,
          paketStatus: paketUi.pkgStatus,
          paketStatusLabel: paketUi.label,
          paketStatusTone: paketUi.tone,
          catatanVerifikator: paketUi.catatanVerifikator,
          canEditActivities: paketUi.canEditActivities,
          canSubmitPaket: paketUi.canSubmitPaket,
          verifikatorInputOpen,
          inputLockLevel,
        }
      })

    groups.push({
      skId: spId,
      spId,
      unitKerja,
      kodeSk: spKode,
      sasaranTitle: spNama || '—',
      spKode,
      spNama,
      indicators: blocks,
    })
  }

  return groups.sort((a, b) => {
    const byUnit = compareUnitFilterNames(a.unitKerja, b.unitKerja)
    if (byUnit !== 0) return byUnit
    return a.spKode.localeCompare(b.spKode, undefined, { numeric: true })
  })
}

function ssLabelForRow(row: Record<string, unknown>): string {
  const kodeSs = String(row.kodeSs ?? row.kode_ss ?? row.kode ?? '').trim()
  const nama = String(row.indikatorNama ?? row.nama_iku ?? row.indikator ?? row.nama ?? '').trim()
  const kodeIk = String(
    row.indikatorKode ?? row.indikator_kode ?? row.kode_iku ?? row.kodeIku ?? '',
  ).trim()
  const head = kodeIk || kodeSs
  if (head && nama) return `${head}: ${nama}`
  return nama || head || 'Indikator strategis'
}

/** Kepala LAN (level 0): indikator strategis dengan PK disetujui. */
export function buildRencanaAksiPlanningGroupsFromStrategis(options: {
  ssRaw: unknown
  raRows: RawRencanaAksiRow[]
  tahun: number
  unitKerjaId?: number | null
  isIndikatorInputOpen?: (indikatorStrategisId: number) => boolean
  inputLockLevelForIndikator?: (indikatorStrategisId: number) => UnitInputLockLevel
}): RaPlanningSkGroup[] {
  const tahun = options.tahun

  const raRows = filterRencanaAksiRowsForPlanningLevel(options.raRows, 'strategis')
  const activitiesByInd = new Map<number, RaPlanningActivity[]>()
  for (const row of raRows) {
    if (!options.unitKerjaId || Number(row.unitKerjaId ?? row.unit_kerja_id) !== options.unitKerjaId
      || Number(row.tahun) !== tahun) continue
    const id = Number(row.id)
    if (!id) continue
    const title = rencanaAksiTitle(row)
    if (!title) continue
    const act: RaPlanningActivity = {
      id,
      title,
      rowKey: String(id),
      displayNo: 0,
    }
    const indId = rencanaAksiIndikatorStrategisId(row)
    pushPlanningActivity(activitiesByInd, indId, act)
  }

  const ssRows = normalizeFlatSasaranList(options.ssRaw ?? [])
  const indicatorsBySs = new Map<
    number,
    Array<{ indId: number; label: string; target: string; unit: string }>
  >()

  for (const row of ssRows) {
    const { ssId, indId } = resolveFlatRowIds(row)
    if (!ssId || !indId) continue
    const unit = String(row.unit_kerja ?? row.unitKerjaNama ?? row.pengampu ?? 'LAN').trim()
    const pk = targetPkStrategisForIndikator(indId, tahun)
    if (!pk.approved) continue
    const label = ssLabelForRow(row)
    const bucket = indicatorsBySs.get(ssId) ?? []
    if (!bucket.some((b) => b.indId === indId)) {
      bucket.push({ indId, label, target: pk.text, unit })
      indicatorsBySs.set(ssId, bucket)
    }
  }

  const groups: RaPlanningSkGroup[] = []
  for (const [ssId, inds] of indicatorsBySs) {
    const ssRow = ssRows.find((r) => resolveFlatRowIds(r).ssId === ssId)
    const ssKode = String(ssRow?.kodeSs ?? ssRow?.kode_ss ?? ssRow?.kode ?? 'SS').trim()
    const ssNama = sasaranNamaTanpaKode(
      String(ssRow?.sasaranText ?? ssRow?.sasaran_strategis_text ?? ssRow?.nama_ss ?? 'Sasaran strategis').trim(),
    )
    const unitKerja = inds[0]?.unit ?? 'Lembaga Administrasi Negara'

    const blocks: RaPlanningIndikatorBlock[] = inds
      .sort((a, b) => a.label.localeCompare(b.label, 'id'))
      .map((ind) => {
        const acts = [...(activitiesByInd.get(ind.indId) ?? [])]
        acts.forEach((a, i) => {
          a.displayNo = i + 1
        })
        const verifikatorInputOpen = options.isIndikatorInputOpen?.(ind.indId) !== false
        const inputLockLevel =
          options.inputLockLevelForIndikator?.(ind.indId) ??
          (verifikatorInputOpen ? 'open' : 'indikator')
        const paketUi = raPaketStatusUiForIndikator({
          indikatorKinerjaId: ind.indId,
          tahun,
          activityCount: acts.length,
          pkApproved: true,
          planningLevel: 'strategis',
          unitKerjaId: options.unitKerjaId,
          inputOpen: verifikatorInputOpen,
        })
        return {
          indikatorKinerjaId: ind.indId,
          indikatorLabel: ind.label,
          targetDisplay: ind.target,
          pkApproved: true,
          activities: acts,
          paketStatus: paketUi.pkgStatus,
          paketStatusLabel: paketUi.label,
          paketStatusTone: paketUi.tone,
          catatanVerifikator: paketUi.catatanVerifikator,
          canEditActivities: paketUi.canEditActivities,
          canSubmitPaket: paketUi.canSubmitPaket,
          verifikatorInputOpen,
          inputLockLevel,
        }
      })

    groups.push({
      skId: ssId,
      spId: 0,
      unitKerja,
      kodeSk: ssKode,
      sasaranTitle: ssNama || '—',
      spKode: '',
      spNama: '',
      indicators: blocks,
    })
  }

  return groups.sort((a, b) =>
    a.kodeSk.localeCompare(b.kodeSk, undefined, { numeric: true }),
  )
}
