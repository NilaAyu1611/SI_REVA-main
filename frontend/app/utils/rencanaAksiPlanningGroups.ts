import { getLevelPkUsulan } from '@/utils/kinerjaIntegrationStore'
import {
  raPaketStatusUiForIndikator,
  type RaPaketStatusTone,
} from '@/utils/rencanaAksiPaketIntegration'
import type { PkUsulanStatus } from '@/utils/kinerjaTargetDisplay'
import { resolveSkDisplayKode } from '@/utils/masterSasaranKegiatanApi'
import {
  rencanaAksiIndikatorKinerjaId,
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

function targetPkForIndikator(indikatorKinerjaId: number, tahun: number): {
  text: string
  approved: boolean
} {
  const pk = getLevelPkUsulan('kegiatan', indikatorKinerjaId, tahun)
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
  /** Kunci input verifikator per indikator (rowKey = iku id). */
  isIndikatorInputOpen?: (indikatorKinerjaId: number) => boolean
  inputLockLevelForIndikator?: (indikatorKinerjaId: number) => UnitInputLockLevel
}): RaPlanningSkGroup[] {
  const tahun = options.tahun
  const unitFilter = options.unitFilter?.trim() ?? ''
  const skRows = parseSasaranKegiatanApiList(options.skRaw ?? [])

  const activitiesByIku = new Map<number, RaPlanningActivity[]>()
  const legacyBySk = new Map<number, RaPlanningActivity[]>()

  for (const row of options.raRows) {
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
    const ikuId = rencanaAksiIndikatorKinerjaId(row)
    if (ikuId > 0) {
      const list = activitiesByIku.get(ikuId) ?? []
      list.push(act)
      activitiesByIku.set(ikuId, list)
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

    const unit = String(row.unit_kerja ?? row.unitKerjaNama ?? row.pengampu ?? '').trim()
    if (unitFilter && unit !== unitFilter) continue

    const pk = targetPkForIndikator(ikuId, tahun)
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
    const blocks: RaPlanningIndikatorBlock[] = inds.map((ind) => {
      const acts = [...(activitiesByIku.get(ind.ikuId) ?? [])]
      acts.forEach((a, i) => {
        a.displayNo = i + 1
      })
      const verifikatorInputOpen = options.isIndikatorInputOpen?.(ind.ikuId) !== false
      const inputLockLevel =
        options.inputLockLevelForIndikator?.(ind.ikuId) ??
        (verifikatorInputOpen ? 'open' : 'indikator')
      const paketUi = raPaketStatusUiForIndikator({
        indikatorKinerjaId: ind.ikuId,
        tahun,
        activityCount: acts.length,
        pkApproved: ind.approved,
        inputOpen: verifikatorInputOpen,
      })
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
          indikatorLabel: 'Aktivitas legacy (belum terhubung indikator) — hapus & tambah ulang per indikator',
          targetDisplay: '—',
          pkApproved: true,
          activities: legacy.map((a, i) => ({ ...a, displayNo: i + 1 })),
          paketStatusLabel: 'Legacy — ajukan per indikator',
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
