import { normalizeFlatSasaranList } from '@/utils/sasaranStrategisApi'
import { parseMasterSpFlatList } from '@/utils/masterSasaranProgramApi'
import { parseSasaranKegiatanApiList } from '@/utils/masterSasaranKegiatanRows'
import type { PlanningBaselineLevel } from '@/utils/planningBaselineResolve'

export type BaselineIndikatorOption = {
  indikatorId: number
  unitKerjaId: number
  label: string
  sasaranLabel: string
  fromPk: boolean
}

const PK_ENDPOINTS: Record<PlanningBaselineLevel, string> = {
  strategis: '/api/perencanaan/strategis/pk-usulan',
  program: '/api/perencanaan/program/pk-usulan',
  kegiatan: '/api/perencanaan/kegiatan/pk-usulan',
}

const MASTER_ENDPOINTS: Record<PlanningBaselineLevel, string> = {
  strategis: '/api/sasaran-strategis',
  program: '/api/sasaran-program',
  kegiatan: '/api/sasaran-kegiatan',
}

function rowMatchesUnit(row: Record<string, unknown>, unitKerjaId: number): boolean {
  const uid = Number(row.unitKerjaId ?? row.unit_kerja_id ?? 0)
  if (uid > 0 && uid === unitKerjaId) return true
  const ids = row.unit_kerja_ids ?? row.unitKerjaIds
  if (Array.isArray(ids) && ids.some((id) => Number(id) === unitKerjaId)) return true
  return false
}

function pkIndikatorId(level: PlanningBaselineLevel, r: Record<string, unknown>): number {
  if (level === 'strategis') return Number(r.indikatorStrategisId ?? r.indikator_strategis_id ?? 0)
  if (level === 'program') return Number(r.indikatorProgramId ?? r.indikator_program_id ?? 0)
  return Number(r.indikatorKinerjaId ?? r.indikator_kinerja_id ?? 0)
}

function pkOptionsFromRows(
  level: PlanningBaselineLevel,
  rows: Record<string, unknown>[],
  tahun: number,
  unitKerjaId: number,
): BaselineIndikatorOption[] {
  const out: BaselineIndikatorOption[] = []
  for (const r of rows) {
    if (String(r.status ?? '') !== 'approved') continue
    if (Number(r.tahun) !== tahun) continue
    const uid = Number(r.unitKerjaId ?? 0)
    if (uid !== unitKerjaId) continue
    const ind = pkIndikatorId(level, r)
    if (!Number.isFinite(ind) || ind <= 0) continue
    const sasaranCode =
      level === 'strategis' ? r.kodeSs : level === 'program' ? r.kodeSp : r.kodeSk
    const sasaranName =
      level === 'strategis'
        ? r.sasaranStrategisText
        : level === 'program'
          ? r.sasaranProgramText
          : r.sasaranKegiatanText
    const indCode = level === 'strategis' ? r.kodeIkss : r.kodeIku
    const indName =
      level === 'strategis'
        ? r.indikatorStrategis
        : level === 'program'
          ? r.indikatorProgram
          : r.indikatorKinerja
    const sasaranLabel = [sasaranCode, sasaranName].filter(Boolean).join(' · ') || 'Sasaran'
    const label = [indCode, indName].filter(Boolean).join(' · ') || `Indikator #${ind}`
    out.push({ indikatorId: ind, unitKerjaId, label, sasaranLabel, fromPk: true })
  }
  return out
}

function masterOptionsSs(unitKerjaId: number, raw: unknown): BaselineIndikatorOption[] {
  const out: BaselineIndikatorOption[] = []
  for (const row of normalizeFlatSasaranList(raw)) {
    const r = row as Record<string, unknown>
    if (!rowMatchesUnit(r, unitKerjaId)) continue
    const ind = Number(r.indikatorId ?? r.indikator_id ?? r.indikatorStrategisId ?? 0)
    if (!Number.isFinite(ind) || ind <= 0) continue
    const kode = String(r.kodeIk ?? r.indikatorKode ?? '').trim()
    const nama = String(r.indikatorNama ?? r.indikator_strategis ?? '').trim()
    const sasaran = String(r.kodeSs ?? r.kode ?? '').trim()
    const sasaranText = String(r.sasaranText ?? r.namaSs ?? '').trim()
    out.push({
      indikatorId: ind,
      unitKerjaId,
      label: [kode, nama].filter(Boolean).join(' · ') || `Indikator #${ind}`,
      sasaranLabel: [sasaran, sasaranText].filter(Boolean).join(' · ') || 'SS',
      fromPk: false,
    })
  }
  return out
}

function masterOptionsSp(unitKerjaId: number, raw: unknown): BaselineIndikatorOption[] {
  const out: BaselineIndikatorOption[] = []
  for (const row of parseMasterSpFlatList(raw)) {
    const r = row as Record<string, unknown>
    if (!rowMatchesUnit(r, unitKerjaId)) continue
    const ind = Number(r.indikatorId ?? r.indikator_id ?? 0)
    if (!Number.isFinite(ind) || ind <= 0) continue
    const kode = String(r.indikatorKode ?? r.kode_indikator ?? '').trim()
    const nama = String(r.indikatorNama ?? r.indikator ?? '').trim()
    const spKode = String(r.kodeSp ?? r.kode_sp ?? '').trim()
    const spNama = String(r.sasaran_program_text ?? r.nama_sp ?? '').trim()
    out.push({
      indikatorId: ind,
      unitKerjaId,
      label: [kode, nama].filter(Boolean).join(' · ') || `Indikator #${ind}`,
      sasaranLabel: [spKode, spNama].filter(Boolean).join(' · ') || 'SP',
      fromPk: false,
    })
  }
  return out
}

function masterOptionsSk(unitKerjaId: number, raw: unknown): BaselineIndikatorOption[] {
  const out: BaselineIndikatorOption[] = []
  for (const row of parseSasaranKegiatanApiList(raw)) {
    const r = row as Record<string, unknown>
    if (!rowMatchesUnit(r, unitKerjaId)) continue
    const ind = Number(r.indikatorId ?? r.indikator_id ?? r.indikatorKinerjaId ?? 0)
    if (!Number.isFinite(ind) || ind <= 0) continue
    const kode = String(r.kodeIku ?? r.kode_iku ?? '').trim()
    const nama = String(r.indikatorNama ?? r.nama_iku ?? '').trim()
    const skKode = String(r.kodeSk ?? r.kode_sk ?? '').trim()
    const skNama = String(r.sasaran_kegiatan_text ?? r.nama_sk ?? '').trim()
    out.push({
      indikatorId: ind,
      unitKerjaId,
      label: [kode, nama].filter(Boolean).join(' · ') || `Indikator #${ind}`,
      sasaranLabel: [skKode, skNama].filter(Boolean).join(' · ') || 'SK',
      fromPk: false,
    })
  }
  return out
}

function mergeOptions(lists: BaselineIndikatorOption[][]): BaselineIndikatorOption[] {
  const byId = new Map<number, BaselineIndikatorOption>()
  for (const list of lists) {
    for (const opt of list) {
      const prev = byId.get(opt.indikatorId)
      if (!prev || (opt.fromPk && !prev.fromPk)) {
        byId.set(opt.indikatorId, opt)
      }
    }
  }
  return [...byId.values()].sort((a, b) => a.label.localeCompare(b.label, 'id'))
}

/** Opsi indikator untuk form baseline: gabungan PK disetujui + master unit (dedupe). */
export async function fetchBaselineIndikatorOptions(
  level: PlanningBaselineLevel,
  tahunPerencanaan: number,
  unitKerjaId: number,
): Promise<BaselineIndikatorOption[]> {
  if (!Number.isFinite(unitKerjaId) || unitKerjaId <= 0) return []

  let pkRows: Record<string, unknown>[] = []
  try {
    pkRows = await $fetch<Record<string, unknown>[]>(PK_ENDPOINTS[level], {
      query: { tahun: tahunPerencanaan, unit_kerja_id: unitKerjaId },
    })
  } catch {
    try {
      pkRows = await $fetch<Record<string, unknown>[]>(PK_ENDPOINTS[level], {
        query: { tahun: tahunPerencanaan },
      })
    } catch {
      pkRows = []
    }
  }

  let masterRaw: unknown = []
  try {
    masterRaw = await $fetch<unknown>(MASTER_ENDPOINTS[level])
  } catch {
    masterRaw = []
  }

  const pkOpts = pkOptionsFromRows(level, pkRows, tahunPerencanaan, unitKerjaId)
  const masterOpts =
    level === 'strategis'
      ? masterOptionsSs(unitKerjaId, masterRaw)
      : level === 'program'
        ? masterOptionsSp(unitKerjaId, masterRaw)
        : masterOptionsSk(unitKerjaId, masterRaw)

  return mergeOptions([pkOpts, masterOpts])
}