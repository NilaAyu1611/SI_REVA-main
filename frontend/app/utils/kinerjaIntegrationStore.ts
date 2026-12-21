import type { PkUsulanStatus } from '@/utils/kinerjaTargetDisplay'
import {
  appendLaporanRiwayat,
  type LaporanRiwayatActor,
  type LevelLaporanRiwayatEntry,
} from '@/utils/laporanRiwayat'
import { pkUsulanStoreRecordId } from '@/utils/kinerjaPkRecordId'

/** Level perencanaan / pemantauan selain SS (SS pakai kunci indikatorStrategisId terpisah). */
export type KinerjaIntegrationLevel = 'strategis' | 'program' | 'kegiatan' | 'rencana-aksi'

export type LevelRencanaAksiLine = {
  id: string
  uraian: string
}

export type LevelPkUsulanRecord = {
  level: KinerjaIntegrationLevel
  recordId: number | string
  rowKey: string
  tahun: number
  unitKerja: string
  targetUsulan: number | null
  targetDisetujui: number | null
  /** Capaian acuan sebelum tahun perencanaan — diisi unit (demo / hingga API baseline SK). */
  baselineNilai?: number | null
  /** Kertas kerja / link acuan baseline (bukan link usulan PK). */
  baselineLinkReferensi?: string
  linkReferensi: string
  rencanaAksi: LevelRencanaAksiLine[]
  status: PkUsulanStatus
  /** Diisi verifikator saat menolak usulan — ditampilkan kembali ke unit. */
  catatanVerifikator?: string | null
  updatedAt: string
}

export type LaporanTriwulan = 'I' | 'II' | 'III' | 'IV'

export type LevelLaporanCapaianLine = {
  id: string
  uraian: string
  capaian: string
}

export type LevelLaporanRecord = {
  level: KinerjaIntegrationLevel
  recordId: number | string
  rowKey: string
  tahun: number
  triwulan: LaporanTriwulan
  unitKerja: string
  unitKerjaId?: number | null
  targetPkDisetujui: number | null
  targetRenstra?: number | null
  kodeIndikator?: string
  namaIndikator?: string
  realisasi: number | null
  linkReferensi: string
  /** Gabungan legacy; TW 1–3 lebih rapi pakai field terpisah di bawah. */
  analisa: string
  analisaPencapaian?: string
  analisaPermasalahan?: string
  rencanaTindakLanjut?: string
  /** TW IV: tujuh poin analisis capaian kinerja (laporan tahunan). */
  analisisCapaianKinerja?: string[]
  usulanTargetTahunDepan?: number | null
  usulanTargetAlasan?: string
  capaianAksi: LevelLaporanCapaianLine[]
  status: PkUsulanStatus
  catatanVerifikator?: string
  updatedAt: string
  riwayat?: LevelLaporanRiwayatEntry[]
}

export type SsPkUsulanRecord = {
  indikatorStrategisId: number
  sasaranStrategisId: number
  tahun: number
  targetUsulan: number | null
  targetDisetujui: number | null
  linkReferensi?: string
  status: PkUsulanStatus
  unitKerja?: string
  updatedAt: string
}

export type VerifikatorInputAccessState = {
  globalOpen: boolean
  rowOpen: Record<string, boolean>
}

const LS_LEVEL_PK = 'sireva_demo_level_pk_v1'
const LS_LEVEL_LAPORAN = 'sireva_demo_level_laporan_v1'
const LS_SS_PK = 'sireva_demo_ss_pk_v1'
const LS_VK_INPUT = 'sireva_demo_vk_input_v1'

function readJson<T>(key: string, fallback: T): T {
  if (import.meta.server) return fallback
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function writeJson(key: string, value: unknown) {
  if (import.meta.server) return
  localStorage.setItem(key, JSON.stringify(value))
}

function levelPkKey(level: KinerjaIntegrationLevel, recordId: number | string, tahun: number) {
  return `${level}:${recordId}:${tahun}`
}

function levelLaporanKey(
  level: KinerjaIntegrationLevel,
  recordId: number | string,
  tahun: number,
  triwulan: LaporanTriwulan,
) {
  return `${level}:${recordId}:${tahun}:${triwulan}`
}

function ssPkKey(indikatorStrategisId: number, tahun: number) {
  return `${indikatorStrategisId}:${tahun}`
}

// —— Level PK usulan ——

export function listLevelPkUsulan(): LevelPkUsulanRecord[] {
  return readJson<LevelPkUsulanRecord[]>(LS_LEVEL_PK, [])
}

export function getLevelPkUsulan(
  level: KinerjaIntegrationLevel,
  recordId: number | string,
  tahun: number,
): LevelPkUsulanRecord | null {
  const key = levelPkKey(level, recordId, tahun)
  return listLevelPkUsulan().find((r) => levelPkKey(r.level, r.recordId, r.tahun) === key) ?? null
}

function integrationRecordIdCandidates(
  level: KinerjaIntegrationLevel,
  recordId: number | string,
  unitKerjaId?: number | null,
): (number | string)[] {
  const out: (number | string)[] = []
  const add = (id: number | string) => {
    if (!out.some((x) => String(x) === String(id))) out.push(id)
  }
  if (
    unitKerjaId != null &&
    unitKerjaId > 0 &&
    (level === 'kegiatan' || level === 'program')
  ) {
    add(pkUsulanStoreRecordId(level, recordId, unitKerjaId))
  }
  add(recordId)
  const n = Number(recordId)
  if (Number.isFinite(n) && n > 0) add(n)
  return out
}

/** PK disetujui per indikator — coba kunci scoped unit (2@uk) lalu id mentah (sinkron unit ↔ verifikator). */
export function getLevelPkUsulanForUnit(
  level: KinerjaIntegrationLevel,
  recordId: number | string,
  tahun: number,
  unitKerjaId?: number | null,
): LevelPkUsulanRecord | null {
  for (const id of integrationRecordIdCandidates(level, recordId, unitKerjaId)) {
    const hit = getLevelPkUsulan(level, id, tahun)
    if (hit) return hit
  }
  return null
}

export function saveLevelPkUsulan(
  record: LevelPkUsulanRecord,
  options?: { notify?: boolean },
) {
  const all = listLevelPkUsulan()
  const key = levelPkKey(record.level, record.recordId, record.tahun)
  const next = all.filter((r) => levelPkKey(r.level, r.recordId, r.tahun) !== key)
  next.push({ ...record, updatedAt: new Date().toISOString() })
  writeJson(LS_LEVEL_PK, next)
  if (options?.notify !== false) {
    dispatchIntegrationChange('level-pk')
  }
}

export function removeLevelPkUsulan(
  level: KinerjaIntegrationLevel,
  recordId: number | string,
  tahun: number,
) {
  const key = levelPkKey(level, recordId, tahun)
  const next = listLevelPkUsulan().filter((r) => levelPkKey(r.level, r.recordId, r.tahun) !== key)
  writeJson(LS_LEVEL_PK, next)
  dispatchIntegrationChange('level-pk')
}

/**
 * Impor banyak baris dari API (sumber resmi) — kunci `level:indikatorId:tahun` menimpa cache lokal,
 * bukan menduplikasi baris per role.
 */
export function mergeLevelPkUsulanBatch(records: LevelPkUsulanRecord[]) {
  if (!records.length) return
  const all = listLevelPkUsulan()
  const byKey = new Map(all.map((r) => [levelPkKey(r.level, r.recordId, r.tahun), r]))
  for (const record of records) {
    const key = levelPkKey(record.level, record.recordId, record.tahun)
    const prev = byKey.get(key)
    const rencanaAksi =
      record.rencanaAksi?.length
        ? record.rencanaAksi
        : prev?.rencanaAksi?.length
          ? prev.rencanaAksi
          : record.rencanaAksi ?? []
    byKey.set(key, {
      ...prev,
      ...record,
      rencanaAksi,
      updatedAt: new Date().toISOString(),
    })
  }
  writeJson(LS_LEVEL_PK, [...byKey.values()])
  dispatchIntegrationChange('level-pk')
}

export function patchLevelPkStatus(
  level: KinerjaIntegrationLevel,
  recordId: number | string,
  tahun: number,
  patch: Partial<
    Pick<
      LevelPkUsulanRecord,
      'status' | 'targetDisetujui' | 'targetUsulan' | 'catatanVerifikator' | 'rencanaAksi'
    >
  >,
) {
  const existing = getLevelPkUsulan(level, recordId, tahun)
  if (!existing) return
  saveLevelPkUsulan({ ...existing, ...patch, updatedAt: new Date().toISOString() })
}

// —— Level laporan capaian ——

export function listLevelLaporan(): LevelLaporanRecord[] {
  return readJson<LevelLaporanRecord[]>(LS_LEVEL_LAPORAN, [])
}

export function laporanIndikatorSlotKey(recordId: number | string): string {
  const s = String(recordId)
  const m = s.match(/^(\d+)@/)
  return m ? m[1]! : s.split('@')[0]!
}

function pushSlotIndikatorKey(recordId: number | string): string {
  return laporanIndikatorSlotKey(recordId)
}

function pushSlotUkKey(recordId: number | string): string {
  const m = String(recordId).match(/^\d+@(\d+)$/)
  return m ? m[1]! : '_'
}

function coerceScopedRecordForPush(record: LevelLaporanRecord): LevelLaporanRecord {
  if (String(record.recordId).includes('@')) return record
  if (record.level !== 'program' && record.level !== 'kegiatan') return record
  const ind = pushSlotIndikatorKey(record.recordId)
  const scoped = listLevelLaporan().find(
    (x) =>
      x.level === record.level &&
      x.tahun === record.tahun &&
      x.triwulan === record.triwulan &&
      pushSlotIndikatorKey(x.recordId) === ind &&
      pushSlotUkKey(x.recordId) !== '_',
  )
  if (scoped) {
    return laporanRecordRichness(scoped) >= laporanRecordRichness(record)
      ? scoped
      : { ...record, recordId: scoped.recordId }
  }
  return record
}

/** Satu baris paling lengkap per indikator×triwulan — hindari upload versi kosong menimpa DB. */
export function listLevelLaporanRecordsForServerPush(
  tahun: number,
  level?: KinerjaIntegrationLevel,
): LevelLaporanRecord[] {
  const pool = listLevelLaporan().filter((r) => {
    if (r.tahun !== tahun) return false
    if (level && r.level !== level) return false
    return (
      r.status !== 'draft' ||
      r.realisasi != null ||
      (r.capaianAksi?.length ?? 0) > 0 ||
      (r.analisisCapaianKinerja?.some((s) => s?.trim()) ?? false)
    )
  })
  const best = new Map<string, LevelLaporanRecord>()
  for (const raw of pool) {
    const r = coerceScopedRecordForPush(raw)
    const slot = `${r.level}:${r.tahun}:${r.triwulan}:${pushSlotIndikatorKey(r.recordId)}:${pushSlotUkKey(r.recordId)}`
    const prev = best.get(slot)
    if (!prev || laporanRecordRichness(r) > laporanRecordRichness(prev)) best.set(slot, r)
  }
  return [...best.values()]
}

/** Satu baris per ID indikator (gabung `123` dan `123@unit` — selaras workbench). */
export function dedupeLevelLaporanByIndikator(rows: LevelLaporanRecord[]): LevelLaporanRecord[] {
  const best = new Map<string, LevelLaporanRecord>()
  for (const r of rows) {
    const key = laporanIndikatorSlotKey(r.recordId)
    const prev = best.get(key)
    if (!prev || laporanRecordRichness(r) > laporanRecordRichness(prev)) best.set(key, r)
  }
  return [...best.values()]
}

export function getLevelLaporan(
  level: KinerjaIntegrationLevel,
  recordId: number | string,
  tahun: number,
  triwulan: LaporanTriwulan,
): LevelLaporanRecord | null {
  const key = levelLaporanKey(level, recordId, tahun, triwulan)
  return (
    listLevelLaporan().find(
      (r) => levelLaporanKey(r.level, r.recordId, r.tahun, r.triwulan) === key,
    ) ?? null
  )
}

export function laporanRecordRichness(r: LevelLaporanRecord): number {
  let score = 0
  if (r.realisasi != null) score += 2
  if (r.linkReferensi?.trim()) score += 1
  score += (r.capaianAksi?.filter((l) => l.capaian?.trim() || l.uraian?.trim()).length ?? 0) * 8
  score += (r.analisisCapaianKinerja?.filter((s) => s?.trim()).length ?? 0) * 6
  if (r.analisaPencapaian?.trim()) score += 3
  if (r.analisaPermasalahan?.trim()) score += 3
  if (r.rencanaTindakLanjut?.trim()) score += 3
  if (r.usulanTargetTahunDepan != null) score += 2
  if (r.usulanTargetAlasan?.trim()) score += 1
  return score
}

export function pickRichestLevelLaporan(
  level: KinerjaIntegrationLevel,
  recordId: number | string,
  tahun: number,
  triwulan: LaporanTriwulan,
  unitKerjaId?: number | null,
): LevelLaporanRecord | null {
  const ids = new Set(integrationRecordIdCandidates(level, recordId, unitKerjaId).map(String))
  let best: LevelLaporanRecord | null = null
  let bestScore = -1
  for (const r of listLevelLaporan()) {
    if (r.level !== level || r.tahun !== tahun || r.triwulan !== triwulan) continue
    if (!ids.has(String(r.recordId))) continue
    const score = laporanRecordRichness(r)
    if (score > bestScore) {
      best = r
      bestScore = score
    }
  }
  return best
}

export function getLevelLaporanForUnit(
  level: KinerjaIntegrationLevel,
  recordId: number | string,
  tahun: number,
  triwulan: LaporanTriwulan,
  unitKerjaId?: number | null,
): LevelLaporanRecord | null {
  const richest = pickRichestLevelLaporan(level, recordId, tahun, triwulan, unitKerjaId)
  if (richest) return richest
  for (const id of integrationRecordIdCandidates(level, recordId, unitKerjaId)) {
    const hit = getLevelLaporan(level, id, tahun, triwulan)
    if (hit) return hit
  }
  return null
}

function laporanRecordAliases(record: LevelLaporanRecord): LevelLaporanRecord[] {
  const out: LevelLaporanRecord[] = [record]
  const scoped = String(record.recordId)
  const m = scoped.match(/^(\d+)@(\d+)$/)
  if (m && (record.level === 'program' || record.level === 'kegiatan')) {
    const ind = Number(m[1])
    const uk = Number(m[2])
    if (Number.isFinite(ind) && ind > 0) {
      out.push({ ...record, recordId: ind })
      out.push({ ...record, recordId: pkUsulanStoreRecordId(record.level, ind, uk) })
    }
  }
  return out
}

/** Impor baris laporan dari API server — menimpa kunci level:record:tahun:triwulan. */
export function mergeLevelLaporanBatch(
  records: LevelLaporanRecord[],
  options?: { notify?: boolean },
) {
  if (!records.length) return
  const all = listLevelLaporan()
  const byKey = new Map(all.map((r) => [levelLaporanKey(r.level, r.recordId, r.tahun, r.triwulan), r]))
  for (const record of records) {
    for (const alias of laporanRecordAliases(record)) {
      const key = levelLaporanKey(alias.level, alias.recordId, alias.tahun, alias.triwulan)
      const prev = byKey.get(key)
      const merged: LevelLaporanRecord = {
        ...prev,
        ...alias,
        capaianAksi: alias.capaianAksi?.length ? alias.capaianAksi : prev?.capaianAksi ?? [],
        riwayat: prev?.riwayat?.length ? prev.riwayat : alias.riwayat,
      }
      if (
        laporanRecordRichness(prev ?? merged) > laporanRecordRichness(merged) &&
        prev
      ) {
        merged.capaianAksi = prev.capaianAksi?.length ? prev.capaianAksi : merged.capaianAksi
        merged.analisisCapaianKinerja = prev.analisisCapaianKinerja?.some((s) => s?.trim())
          ? prev.analisisCapaianKinerja
          : merged.analisisCapaianKinerja
        merged.analisaPencapaian = prev.analisaPencapaian?.trim() || merged.analisaPencapaian
        merged.analisaPermasalahan = prev.analisaPermasalahan?.trim() || merged.analisaPermasalahan
        merged.rencanaTindakLanjut = prev.rencanaTindakLanjut?.trim() || merged.rencanaTindakLanjut
        merged.usulanTargetTahunDepan = prev.usulanTargetTahunDepan ?? merged.usulanTargetTahunDepan
        merged.usulanTargetAlasan = prev.usulanTargetAlasan?.trim() || merged.usulanTargetAlasan
        merged.linkReferensi = prev.linkReferensi?.trim() || merged.linkReferensi
        merged.realisasi = merged.realisasi ?? prev.realisasi
      }
      byKey.set(key, merged)
    }
  }
  writeJson(LS_LEVEL_LAPORAN, [...byKey.values()])
  if (options?.notify !== false) dispatchIntegrationChange('level-laporan')
}

export function saveLevelLaporan(
  record: LevelLaporanRecord,
  options?: { notify?: boolean; riwayatActor?: LaporanRiwayatActor; sync?: boolean },
) {
  const all = listLevelLaporan()
  const key = levelLaporanKey(record.level, record.recordId, record.tahun, record.triwulan)
  const next = all.filter(
    (r) => levelLaporanKey(r.level, r.recordId, r.tahun, r.triwulan) !== key,
  )
  const existing = getLevelLaporan(record.level, record.recordId, record.tahun, record.triwulan)
  const updatedAt = record.updatedAt || new Date().toISOString()
  const merged: LevelLaporanRecord = {
    ...record,
    updatedAt,
    riwayat: appendLaporanRiwayat(
      existing,
      {
        status: record.status,
        catatanVerifikator: record.catatanVerifikator,
        updatedAt,
      },
      options?.riwayatActor ?? 'unit',
    ),
  }
  next.push(merged)
  writeJson(LS_LEVEL_LAPORAN, next)
  if (options?.notify !== false) {
    dispatchIntegrationChange('level-laporan')
  }

  // Trigger background sync ke backend
  if (options?.sync !== false) syncLevelLaporanToBackend(merged)
}

export function patchLevelLaporanStatus(
  level: KinerjaIntegrationLevel,
  recordId: number | string,
  tahun: number,
  triwulan: LaporanTriwulan,
  patch: Partial<Pick<LevelLaporanRecord, 'status' | 'catatanVerifikator'>>,
) {
  const existing = getLevelLaporan(level, recordId, tahun, triwulan)
  if (!existing) return
  const updatedAt = new Date().toISOString()
  const status = patch.status ?? existing.status
  const catatanVerifikator = patch.catatanVerifikator ?? existing.catatanVerifikator
  saveLevelLaporan(
    {
      ...existing,
      ...patch,
      status,
      catatanVerifikator,
      updatedAt,
    },
    { riwayatActor: 'verifikator' },
  )
}

export function removeLevelLaporan(
  level: KinerjaIntegrationLevel,
  recordId: number | string,
  tahun: number,
  triwulan: LaporanTriwulan,
  unitKerja?: string,
) {
  const all = listLevelLaporan()
  const scoped = String(recordId).match(/^(\d+)@(\d+)$/)
  const unit = unitKerja?.trim().toLowerCase()
  const next = all.filter(
    (r) =>
      !(
        r.level === level &&
        r.tahun === tahun &&
        r.triwulan === triwulan &&
        (
          String(r.recordId) === String(recordId) ||
          (scoped && unit && String(r.recordId) === scoped[1] && r.unitKerja.trim().toLowerCase() === unit)
        )
      ),
  )
  writeJson(LS_LEVEL_LAPORAN, next)
  dispatchIntegrationChange('level-laporan')
}

function shouldSyncLevelLaporanToBackend(record: LevelLaporanRecord): boolean {
  if (
    record.status === 'draft'
    && record.realisasi == null
    && (!record.capaianAksi || record.capaianAksi.length === 0)
  ) {
    return false
  }
  return true
}

/** Sinkronisasi laporan ke backend — mengembalikan true jika POST sukses. */
export async function syncLevelLaporanToBackendAsync(record: LevelLaporanRecord): Promise<boolean> {
  if (import.meta.server) return false
  const { laporanSyncKey, setLaporanSyncState } = await import('@/utils/levelLaporanSyncStatus')
  const key = laporanSyncKey(record.level, record.recordId, record.tahun, record.triwulan)
  if (!shouldSyncLevelLaporanToBackend(record)) {
    setLaporanSyncState(key, 'idle')
    return false
  }
  setLaporanSyncState(key, 'syncing')
  try {
    const { levelLaporanRecordToSyncBody } = await import('@/utils/levelLaporanApi')
    const payload = levelLaporanRecordToSyncBody(coerceScopedRecordForPush(record))
    const response = await $fetch<{ success?: boolean; synced?: number; message?: string }>('/api/kinerja-level-laporan/sync', {
      method: 'POST',
      body: [payload],
    }).catch((error: { statusCode?: number; status?: number }) => {
      if ((error.statusCode ?? error.status) !== 404) throw error
      return $fetch<{ success?: boolean; synced?: number; message?: string }>('/api/laporan-kinerja-triwulan/sync', {
        method: 'POST',
        body: [payload],
      })
    })
    if (response.success !== true || response.synced !== 1) {
      throw new Error(response.message || 'Sinkronisasi laporan tidak dikonfirmasi server')
    }
    setLaporanSyncState(key, 'synced')
    return true
  } catch (error) {
    console.error('[Laporan Sync] Error:', error)
    // Draft: gagal sync di background tidak dianggap «pengajuan gagal» (hindari banner merah sebelum Ajukan).
    setLaporanSyncState(key, record.status === 'draft' ? 'idle' : 'error')
    return false
  }
}

/** Sinkronisasi laporan ke backend (async, non-blocking). */
export function syncLevelLaporanToBackend(record: LevelLaporanRecord) {
  if (import.meta.server) return
  void syncLevelLaporanToBackendAsync(record)
}

// —— SS Target PK (demo tanpa API) ——

export function listSsPkUsulan(): SsPkUsulanRecord[] {
  return readJson<SsPkUsulanRecord[]>(LS_SS_PK, [])
}

export function getSsPkUsulan(indikatorStrategisId: number, tahun: number): SsPkUsulanRecord | null {
  const key = ssPkKey(indikatorStrategisId, tahun)
  return listSsPkUsulan().find((r) => ssPkKey(r.indikatorStrategisId, r.tahun) === key) ?? null
}

export function saveSsPkUsulan(record: SsPkUsulanRecord) {
  const all = listSsPkUsulan()
  const key = ssPkKey(record.indikatorStrategisId, record.tahun)
  const next = all.filter((r) => ssPkKey(r.indikatorStrategisId, r.tahun) !== key)
  next.push({ ...record, updatedAt: new Date().toISOString() })
  writeJson(LS_SS_PK, next)
  dispatchIntegrationChange('ss-pk')
}

// —— Verifikator input access (shared dengan unit) ——

export function getVerifikatorInputAccess(scope: string): VerifikatorInputAccessState {
  const map = readJson<Record<string, VerifikatorInputAccessState>>(LS_VK_INPUT, {})
  return map[scope] ?? { globalOpen: true, rowOpen: {} }
}

export function saveVerifikatorInputAccess(scope: string, state: VerifikatorInputAccessState) {
  const map = readJson<Record<string, VerifikatorInputAccessState>>(LS_VK_INPUT, {})
  map[scope] = state
  writeJson(LS_VK_INPUT, map)
  dispatchIntegrationChange('vk-input')
}

export type IntegrationChangeKind =
  | 'level-pk'
  | 'level-laporan'
  | 'ss-pk'
  | 'vk-input'
  | 'pemantauan-tw'
  | 'pemantauan-tw-calendar'

const INTEGRATION_EVENT = 'sireva-kinerja-integration'

export function dispatchIntegrationChange(kind: IntegrationChangeKind) {
  if (import.meta.server) return
  window.dispatchEvent(new CustomEvent(INTEGRATION_EVENT, { detail: { kind } }))
}

export function levelPkStatusLabel(status: PkUsulanStatus): string {
  switch (status) {
    case 'draft':
      return 'Draft'
    case 'proposed':
      return 'Diusulkan · terkunci'
    case 'approved':
      return 'Disetujui'
    case 'rejected':
      return 'Ditolak'
    default:
      return 'Belum diusulkan'
  }
}

export function computeCapaianPct(target: number | null, realisasi: number | null): number | null {
  if (target == null || target <= 0 || realisasi == null) return null
  return Math.round((realisasi / target) * 1000) / 10
}

export const computeCapaianPctPk = computeCapaianPct
