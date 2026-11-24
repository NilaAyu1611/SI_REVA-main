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
  targetPkDisetujui: number | null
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

export function getLevelLaporanForUnit(
  level: KinerjaIntegrationLevel,
  recordId: number | string,
  tahun: number,
  triwulan: LaporanTriwulan,
  unitKerjaId?: number | null,
): LevelLaporanRecord | null {
  for (const id of integrationRecordIdCandidates(level, recordId, unitKerjaId)) {
    const hit = getLevelLaporan(level, id, tahun, triwulan)
    if (hit) return hit
  }
  return null
}

export function saveLevelLaporan(
  record: LevelLaporanRecord,
  options?: { notify?: boolean; riwayatActor?: LaporanRiwayatActor },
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
  syncLevelLaporanToBackend(merged)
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

/** Sinkronisasi laporan ke backend (async, non-blocking). */
export function syncLevelLaporanToBackend(record: LevelLaporanRecord) {
  // Fire and forget: jangan block UI save
  if (import.meta.server) return
  
  // Skip draft tanpa data berarti
  if (
    record.status === 'draft'
    && !record.realisasi
    && (!record.capaianAksi || record.capaianAksi.length === 0)
  ) {
    return
  }

  // Jalankan sync di background tanpa await
  Promise.resolve().then(async () => {
    try {
      const payload = {
        level: record.level,
        recordId: record.recordId,
        tahun: String(record.tahun),
        triwulan: record.triwulan,
        unitKerja: record.unitKerja,
        targetPkDisetujui: record.targetPkDisetujui,
        realisasi: record.realisasi,
        linkReferensi: record.linkReferensi,
        analisa: record.analisa,
        analisaPencapaian: record.analisaPencapaian,
        analisaPermasalahan: record.analisaPermasalahan,
        rencanaTindakLanjut: record.rencanaTindakLanjut,
        analisisCapaianKinerja: record.analisisCapaianKinerja,
        usulanTargetTahunDepan: record.usulanTargetTahunDepan,
        usulanTargetAlasan: record.usulanTargetAlasan,
        capaianAksi: (record.capaianAksi ?? []).map((line) => ({
          id: line.id,
          uraian: line.uraian,
          capaian: line.capaian,
        })),
        status: record.status,
        catatanVerifikator: record.catatanVerifikator,
        updatedAt: record.updatedAt,
      }

      await $fetch('/api/laporan-kinerja-triwulan/sync', {
        method: 'POST',
        body: [payload],
      })
      console.log('[Laporan Sync] Success:', record.level, record.recordId, record.tahun, record.triwulan)
    } catch (error) {
      console.error('[Laporan Sync] Error:', error)
    }
  })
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
