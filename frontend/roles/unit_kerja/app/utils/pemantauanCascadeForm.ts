/** Dropdown berantai form pemantauan — sinkron dengan master SP/SK/RA. */

import { buildSasaranProgramOptionsForUnitSk } from '@/utils/renstraFormCascade'
import {
  isBridgeSpRow,
  parseSasaranProgramApiList,
  prepareMasterSasaranProgramRows,
  sasaranProgramIndikatorKey,
  type RawSasaranProgramRow,
} from '@/utils/masterSasaranProgramRows'
import { listSkOptionsForUnit } from '@/utils/masterSasaranKegiatanApi'
import {
  hasSasaranKegiatanText,
  parseSasaranKegiatanApiList,
  prepareMasterSasaranKegiatanRows,
  type RawSasaranKegiatanRow,
} from '@/utils/masterSasaranKegiatanRows'
import { clampRenstraYear } from '@/utils/masterSasaranDisplay'
import { currentCalendarYear } from '@/utils/appTime'
import { normalizeUnitList, type UnitKerjaRow } from '@/utils/sasaranUnitFilter'
import type { AuthUser } from '~/composables/useAuthUser'

export const RENSTRA_MONITORING_YEARS = [2025, 2026, 2027, 2028, 2029] as const

export function defaultRenstraMonitoringYear(): number {
  return clampRenstraYear(currentCalendarYear())
}

export function coerceSelectId(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null
  const n = Number(value)
  return Number.isFinite(n) ? n : null
}

export function idsEqual(a: unknown, b: unknown): boolean {
  return coerceSelectId(a) === coerceSelectId(b)
}

export function findUnitIdForAuthUser(
  unitsRaw: unknown,
  authUser: AuthUser | null | undefined,
): number | null {
  const units = normalizeUnitList(unitsRaw)
  const fromAuth = authUser?.unit_kerja_id
  if (fromAuth != null && Number.isFinite(Number(fromAuth))) {
    return Number(fromAuth)
  }
  const name = String(authUser?.unit_kerja ?? '').trim()
  if (!name) return null
  const exact = units.find((u) => String(u.nama ?? '').trim() === name)
  if (exact?.id != null) return Number(exact.id)
  const lower = name.toLowerCase()
  const fuzzy = units.find((u) => {
    const n = String(u.nama ?? '').trim().toLowerCase()
    return n === lower || n.includes(lower) || lower.includes(n)
  })
  return fuzzy?.id != null ? Number(fuzzy.id) : null
}

export function unitNameById(unitsRaw: unknown, unitId: number | null): string {
  const id = coerceSelectId(unitId)
  if (id == null) return ''
  const hit = normalizeUnitList(unitsRaw).find((u) => Number(u.id) === id)
  return String(hit?.nama ?? '').trim()
}

export function prepareSpMasterRows(raw: unknown): RawSasaranProgramRow[] {
  return prepareMasterSasaranProgramRows(parseSasaranProgramApiList(raw))
}

/** Pemantauan: tampilkan baris API (minus jembatan), tanpa menyembunyikan SP yang punya IKSP valid di master. */
export function prepareSpRowsForPemantauan(raw: unknown): RawSasaranProgramRow[] {
  const items = parseSasaranProgramApiList(raw)
  const seen = new Set<string>()
  const out: RawSasaranProgramRow[] = []
  for (const item of items) {
    if (isBridgeSpRow(item)) continue
    const key = sasaranProgramIndikatorKey(item)
    if (seen.has(key)) continue
    seen.add(key)
    out.push(item)
  }
  return out
}

export function unitScopeIds(units: UnitKerjaRow[], unitId: number | null): Set<number> {
  const scope = new Set<number>()
  const id = coerceSelectId(unitId)
  if (id == null) return scope

  const byId = new Map<number, UnitKerjaRow>()
  for (const u of units) {
    const uid = coerceSelectId(u.id)
    if (uid != null) byId.set(uid, u)
  }

  scope.add(id)

  let walk: UnitKerjaRow | undefined = byId.get(id)
  while (walk) {
    const pid = coerceSelectId(walk.parent_id ?? walk.parentId)
    if (pid == null) break
    scope.add(pid)
    walk = byId.get(pid)
  }

  const directParent = coerceSelectId(byId.get(id)?.parent_id ?? byId.get(id)?.parentId)
  if (directParent != null) {
    for (const u of units) {
      if (coerceSelectId(u.parent_id ?? u.parentId) === directParent) {
        const uid = coerceSelectId(u.id)
        if (uid != null) scope.add(uid)
      }
    }
  }

  for (const u of units) {
    if (coerceSelectId(u.parent_id ?? u.parentId) === id) {
      const uid = coerceSelectId(u.id)
      if (uid != null) scope.add(uid)
    }
  }

  return scope
}

function unitNameMatches(a: string, b: string): boolean {
  const x = a.trim().toLowerCase()
  const y = b.trim().toLowerCase()
  if (!x || !y) return false
  if (x === y) return true
  return x.includes(y) || y.includes(x)
}

export function skRowsForUnitScope(
  rows: RawSasaranKegiatanRow[],
  unitId: number | null,
  units: UnitKerjaRow[],
): RawSasaranKegiatanRow[] {
  const scope = unitScopeIds(units, unitId)
  const unitName = unitNameById(units, unitId)
  return rows.filter((row) => {
    const rowUnitId = coerceSelectId(row.unit_kerja_id ?? row.unitKerjaId)
    if (rowUnitId != null && scope.has(rowUnitId)) return true
    const rowName = String(row.unit_kerja ?? row.unitKerjaNama ?? row.pengampu ?? '').trim()
    if (unitName && rowName && unitNameMatches(rowName, unitName)) return true
    return false
  })
}

/** SP untuk form pemantauan: API unit + SP induk dari SK unit (Eselon II / Biro). */
export function spOptionsForPemantauanProgram(
  spRaw: unknown,
  skRaw: unknown,
  unitId: number | null,
  units: UnitKerjaRow[],
): PemantauanSpOption[] {
  const byId = new Map<number, PemantauanSpOption>()

  for (const o of uniqueSpOptionsFromRows(prepareSpRowsForPemantauan(spRaw))) {
    byId.set(o.id, o)
  }
  for (const o of uniqueSpOptionsFromRows(prepareSpMasterRows(spRaw))) {
    if (!byId.has(o.id)) byId.set(o.id, o)
  }

  const spFlat = parseSasaranProgramApiList(spRaw)
  const skScoped = skRowsForUnitScope(prepareSkMasterRows(skRaw), unitId, units)
  for (const sk of skScoped) {
    const spId = coerceSelectId(sk.spId ?? sk.sp_id)
    if (spId == null || byId.has(spId)) continue
    const spRow = spFlat.find((r) => coerceSelectId(r.id) === spId)
    const nama = String(spRow?.sasaran_program_text ?? spRow?.nama_sp ?? sk.spNama ?? '').trim()
    const kode = String(spRow?.kode ?? spRow?.kode_sp ?? sk.spKode ?? '').trim()
    byId.set(spId, {
      id: spId,
      label: kode ? `[${kode}] ${nama || 'Sasaran program'}` : nama || `Sasaran program #${spId}`,
      kode,
    })
  }

  const unitName = unitNameById(units, unitId)
  if (unitName) {
    for (const o of buildSasaranProgramOptionsForUnitSk(spRaw, skRaw, unitName)) {
      if (!byId.has(o.id)) {
        byId.set(o.id, { id: o.id, label: `[${o.kode}] ${o.text}`, kode: o.kode })
      }
    }
  }

  return [...byId.values()].sort((a, b) => a.label.localeCompare(b.label, 'id', { sensitivity: 'base' }))
}

export function indikatorOptionsFromProgramApi(raw: unknown): PemantauanIndikatorOption[] {
  const list = Array.isArray(raw) ? raw : []
  return list
    .map((row) => {
      const id = coerceSelectId((row as { id?: unknown }).id)
      if (id == null) return null
      const r = row as Record<string, unknown>
      return {
        id,
        nama: String(r.nama ?? '-').trim() || '-',
        satuan: String(r.satuan ?? '').trim(),
        targets: RENSTRA_MONITORING_YEARS.map((tahun, index) => {
          const rawTarget = r[`target_${index + 1}`]
          const target =
            rawTarget === null || rawTarget === undefined || rawTarget === ''
              ? 0
              : Number(rawTarget)
          return { tahun, target: Number.isFinite(target) ? target : 0 }
        }),
      }
    })
    .filter(Boolean) as PemantauanIndikatorOption[]
}

export function mergeIndikatorOptions(
  ...groups: PemantauanIndikatorOption[][]
): PemantauanIndikatorOption[] {
  const byId = new Map<number, PemantauanIndikatorOption>()
  for (const group of groups) {
    for (const item of group) {
      if (!byId.has(item.id)) byId.set(item.id, item)
    }
  }
  return [...byId.values()].sort((a, b) => a.nama.localeCompare(b.nama, 'id'))
}

export function prepareSkMasterRows(raw: unknown): RawSasaranKegiatanRow[] {
  return prepareMasterSasaranKegiatanRows(parseSasaranKegiatanApiList(raw))
}

/** Pemantauan SK — tampilkan baris dengan teks sasaran (tanpa filter master selektif). */
export function prepareSkRowsForPemantauan(raw: unknown): RawSasaranKegiatanRow[] {
  const items = parseSasaranKegiatanApiList(raw)
  const seen = new Set<number>()
  const out: RawSasaranKegiatanRow[] = []
  for (const item of items) {
    if (!hasSasaranKegiatanText(item)) continue
    const skId = coerceSelectId(item.id)
    if (skId == null || seen.has(skId)) continue
    seen.add(skId)
    out.push(item)
  }
  return out
}

export function skOptionsForPemantauanKegiatan(
  skRaw: unknown,
  unitId: number | null,
  units: UnitKerjaRow[],
): PemantauanSkOption[] {
  const pem = prepareSkRowsForPemantauan(skRaw)
  const master = prepareSkMasterRows(skRaw)
  const pool = pem.length ? pem : master
  const scoped = skRowsForUnitScope(pool, unitId, units)
  const rows = scoped.length ? scoped : pool

  const byId = new Map<number, PemantauanSkOption>()
  for (const o of uniqueSkOptionsFromRows(rows)) {
    byId.set(o.id, o)
  }

  const unitName = unitNameById(units, unitId)
  if (unitName) {
    const flat = parseSasaranKegiatanApiList(skRaw)
    for (const o of listSkOptionsForUnit(flat, unitName)) {
      if (!byId.has(o.skId)) {
        byId.set(o.skId, {
          id: o.skId,
          label: `[${o.kode}] ${o.nama}`,
          kode: o.kode,
          spId: o.spId || null,
        })
      }
    }
  }

  return [...byId.values()].sort((a, b) => a.label.localeCompare(b.label, 'id', { sensitivity: 'base' }))
}

/** IKSK dari `/api/indikator-kinerja?sk_id=` (sama struktur target_1…5). */
export function indikatorOptionsFromKinerjaApi(raw: unknown): PemantauanIndikatorOption[] {
  return indikatorOptionsFromProgramApi(raw)
}

export type PemantauanSpOption = { id: number; label: string; kode: string }

export function uniqueSpOptionsFromRows(rows: RawSasaranProgramRow[]): PemantauanSpOption[] {
  const seen = new Set<number>()
  const out: PemantauanSpOption[] = []
  for (const row of rows) {
    const id = coerceSelectId(row.id)
    if (id == null || seen.has(id)) continue
    seen.add(id)
    const kode = String(row.kode ?? row.kode_sp ?? '').trim()
    const nama = String(row.sasaran_program_text ?? row.nama_sp ?? '').trim()
    const label = kode ? `[${kode}] ${nama || 'Sasaran program'}` : nama || `Sasaran program #${id}`
    out.push({ id, label, kode })
  }
  return out.sort((a, b) => a.label.localeCompare(b.label, 'id', { sensitivity: 'base' }))
}

export type PemantauanIndikatorOption = {
  id: number
  nama: string
  satuan: string
  targets: { tahun: number; target: number }[]
}

function targetYearsFromRow(row: Record<string, unknown>): PemantauanIndikatorOption['targets'] {
  return RENSTRA_MONITORING_YEARS.map((tahun, index) => {
    const raw = row[`target_${index + 1}`]
    const target = raw === null || raw === undefined || raw === '' ? 0 : Number(raw)
    return { tahun, target: Number.isFinite(target) ? target : 0 }
  })
}

export function indikatorProgramOptionsForSp(
  rows: RawSasaranProgramRow[],
  sasaranProgramId: number | null,
): PemantauanIndikatorOption[] {
  const spId = coerceSelectId(sasaranProgramId)
  if (spId == null) return []
  const seen = new Set<number>()
  const out: PemantauanIndikatorOption[] = []
  for (const row of rows) {
    if (!idsEqual(row.id, spId)) continue
    const indId = coerceSelectId(row.indikatorId ?? row.indikator_id)
    if (indId == null || seen.has(indId)) continue
    seen.add(indId)
    out.push({
      id: indId,
      nama: String(row.indikatorNama ?? '-').trim() || '-',
      satuan: String(row.satuan ?? row.indikatorSatuan ?? '').trim(),
      targets: targetYearsFromRow(row as Record<string, unknown>),
    })
  }
  return out.sort((a, b) => a.nama.localeCompare(b.nama, 'id'))
}

export function targetForMonitoringYear(
  indikator: PemantauanIndikatorOption | undefined,
  tahun: number,
): number {
  if (!indikator) return 0
  return indikator.targets.find((t) => t.tahun === tahun)?.target ?? 0
}

export type PemantauanSkOption = { id: number; label: string; kode: string; spId: number | null }

export function uniqueSkOptionsFromRows(rows: RawSasaranKegiatanRow[]): PemantauanSkOption[] {
  const seen = new Set<number>()
  const out: PemantauanSkOption[] = []
  for (const row of rows) {
    const id = coerceSelectId(row.id)
    if (id == null || seen.has(id)) continue
    seen.add(id)
    const kode = String(row.kode ?? row.kode_sk ?? '').trim()
    const nama = String(row.sasaranText ?? row.sasaran_kegiatan_text ?? row.nama_sk ?? '').trim()
    const label = kode ? `[${kode}] ${nama || 'Sasaran kegiatan'}` : nama || `Sasaran kegiatan #${id}`
    out.push({
      id,
      label,
      kode,
      spId: coerceSelectId(row.spId ?? row.sp_id),
    })
  }
  return out.sort((a, b) => a.label.localeCompare(b.label, 'id', { sensitivity: 'base' }))
}

export function indikatorKegiatanOptionsForSk(
  rows: RawSasaranKegiatanRow[],
  sasaranKegiatanId: number | null,
  tahun: number,
): PemantauanIndikatorOption[] {
  const skId = coerceSelectId(sasaranKegiatanId)
  if (skId == null) return []
  const seen = new Set<number>()
  const out: PemantauanIndikatorOption[] = []
  for (const row of rows) {
    if (!idsEqual(row.id, skId)) continue
    const indId = coerceSelectId(row.indikatorId ?? row.indikator_id)
    if (indId == null || seen.has(indId)) continue
    seen.add(indId)
    const targets = targetYearsFromRow(row as Record<string, unknown>)
    out.push({
      id: indId,
      nama: String(row.indikatorNama ?? row.indikator_kinerja ?? row.nama_iku ?? '-').trim() || '-',
      satuan: String(row.satuan ?? row.indikatorSatuan ?? '').trim(),
      targets,
    })
  }
  return out.sort((a, b) => a.nama.localeCompare(b.nama, 'id'))
}

export function normalizeRoleSlug(role: unknown): string {
  return String(role ?? '')
    .toLowerCase()
    .replace(/\s+/g, '_')
}

export function canPickPemantauanUnit(roleSlug: string): boolean {
  return roleSlug === 'super_admin' || roleSlug === 'admin'
}

export function pemantauanMasterApiUrl(
  kind: 'sasaran-program' | 'sasaran-kegiatan',
  unitId: number | null,
): string | null {
  const id = coerceSelectId(unitId)
  if (id == null) return null
  return `/api/${kind}/unit-kerja/${id}`
}

/** URL GET laporan pemantauan (target mengikuti tahun Renstra). */
export function pemantauanLaporanApiUrl(
  kind: 'pemantauan-program' | 'pemantauan-kegiatan',
  id: number | null,
  tahun?: number | string | null,
): string {
  const y = coerceSelectId(tahun) ?? defaultRenstraMonitoringYear()
  if (id != null) return `/api/${kind}?id=${id}&tahun=${y}`
  return `/api/${kind}?tahun=${y}`
}
