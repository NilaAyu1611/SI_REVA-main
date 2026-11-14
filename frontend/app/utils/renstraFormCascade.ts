/** Rantai form: unit Eselon II → SP → SK (rencana aksi & modul terkait). */

import { resolveSasaranKodeFromRow } from '@/utils/renstraLanOfficial'
import {
  parseSasaranKegiatanApiList,
  resolveSpDisplayFromSpApiRow,
  resolveSpIndukDisplay,
  type RawSasaranKegiatanRow,
} from '@/utils/masterSasaranKegiatanRows'
import {
  listSkOptionsForUnit,
  type MasterSkOption,
} from '@/utils/masterSasaranKegiatanApi'

export type RenstraSpSelectOption = {
  id: number
  kode: string
  text: string
}

function parseSasaranProgramApiList(raw: unknown): Record<string, unknown>[] {
  if (Array.isArray(raw)) return raw as Record<string, unknown>[]
  if (raw && typeof raw === 'object' && Array.isArray((raw as { data?: unknown }).data)) {
    return (raw as { data: Record<string, unknown>[] }).data
  }
  return []
}

function unitMatches(rowUnit: string, unitName: string): boolean {
  return rowUnit.trim() === unitName.trim() && !!unitName.trim()
}

/** SP yang benar-benar punya SK di unit (bukan semua SP induk Eselon I). */
export function buildSasaranProgramOptionsForUnitSk(
  spApiRaw: unknown,
  skApiRaw: unknown,
  unitName: string,
): RenstraSpSelectOption[] {
  const unit = unitName.trim()
  if (!unit) return []

  const spIds = new Set<number>()
  const sampleSkBySp = new Map<number, RawSasaranKegiatanRow>()

  for (const row of parseSasaranKegiatanApiList(skApiRaw)) {
    if (!unitMatches(String(row.unit_kerja ?? ''), unit)) continue
    const skId = Number(row.id)
    const spId = Number(row.spId ?? row.sp_id)
    if (!Number.isFinite(skId) || skId <= 0 || !Number.isFinite(spId) || spId <= 0) continue
    spIds.add(spId)
    if (!sampleSkBySp.has(spId)) sampleSkBySp.set(spId, row)
  }

  if (spIds.size === 0) return []

  const spById = new Map<number, Record<string, unknown>>()
  for (const item of parseSasaranProgramApiList(spApiRaw)) {
    const id = Number(item.id ?? item.spId)
    if (id > 0 && !spById.has(id)) spById.set(id, item)
  }

  const options: RenstraSpSelectOption[] = []
  for (const spId of spIds) {
    const skRow = sampleSkBySp.get(spId)
    const fromSk = skRow ? resolveSpIndukDisplay(skRow) : null
    const spRow = spById.get(spId)
    const fromApi = spRow ? resolveSpDisplayFromSpApiRow(spRow) : null

    const kode =
      (fromSk?.kode && fromSk.kode !== '—' ? fromSk.kode : '') ||
      (fromApi?.kode && fromApi.kode !== '—' ? fromApi.kode : '') ||
      resolveSasaranKodeFromRow('SP', spRow ?? {}) ||
      `SP-${spId}`

    let text = fromSk?.nama && fromSk.nama !== '—' ? fromSk.nama : ''
    if (!text && fromApi?.nama && fromApi.nama !== '—') text = fromApi.nama
    if (!text) text = '—'

    options.push({
      id: spId,
      kode: kode !== '—' ? kode : `SP-${spId}`,
      text,
    })
  }

  return options.sort((a, b) =>
    a.kode.localeCompare(b.kode, undefined, { numeric: true }),
  )
}

export function buildSkSelectOptionsForUnitSp(
  skApiRaw: unknown,
  unitName: string,
  spId: number | null | undefined,
): MasterSkOption[] {
  const sp = Number(spId)
  if (!unitName.trim() || !Number.isFinite(sp) || sp <= 0) return []
  return listSkOptionsForUnit(skApiRaw, unitName).filter((o) => o.spId === sp)
}
