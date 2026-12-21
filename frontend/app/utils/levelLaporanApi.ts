import type {
  KinerjaIntegrationLevel,
  LevelLaporanCapaianLine,
  LevelLaporanRecord,
  LaporanTriwulan,
} from '@/utils/kinerjaIntegrationStore'
import type { PkUsulanStatus } from '@/utils/kinerjaTargetDisplay'
import {
  laporanRecordRichness,
  listLevelLaporanRecordsForServerPush,
  mergeLevelLaporanBatch,
  removeLevelLaporan,
} from '@/utils/kinerjaIntegrationStore'

const LEVEL_LAPORAN_API = '/api/kinerja-level-laporan'

/** Level pemantauan sasaran (satu sumber untuk verifikator & super admin). */
export const PEMANTAUAN_SASARAN_LEVELS: KinerjaIntegrationLevel[] = [
  'strategis',
  'program',
  'kegiatan',
]

function parseRecordId(raw: unknown): number | string {
  const s = String(raw ?? '').trim()
  if (!s) return s
  if (/^\d+$/.test(s)) return Number(s)
  return s
}

function parseTriwulan(raw: unknown): LaporanTriwulan {
  const s = String(raw ?? 'I').trim().toUpperCase()
  if (s === 'I' || s === '1') return 'I'
  if (s === 'II' || s === '2') return 'II'
  if (s === 'III' || s === '3') return 'III'
  if (s === 'IV' || s === '4') return 'IV'
  return 'I'
}

function parseStatus(raw: unknown): PkUsulanStatus {
  const s = String(raw ?? 'draft').trim().toLowerCase()
  if (s === 'proposed' || s === 'approved' || s === 'rejected' || s === 'draft') return s
  return 'draft'
}

function parseOptionalNum(raw: unknown): number | null {
  if (raw == null || raw === '') return null
  const n = Number(String(raw).trim().replace(',', '.'))
  return Number.isFinite(n) ? n : null
}

function parseCapaianAksi(raw: unknown): LevelLaporanCapaianLine[] {
  if (!Array.isArray(raw)) return []
  return raw.map((line, i) => {
    const o = line as Record<string, unknown>
    return {
      id: String(o.id ?? `line-${i}`),
      uraian: String(o.uraian ?? '').trim(),
      capaian: String(o.capaian ?? '').trim(),
    }
  })
}

function parsePayloadJson(raw: unknown): Record<string, unknown> | null {
  if (raw == null || raw === '') return null
  if (typeof raw === 'object' && !Array.isArray(raw)) return raw as Record<string, unknown>
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw) as unknown
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>
      }
    } catch {
      return null
    }
  }
  return null
}

function mergePayloadIntoRecord(
  base: LevelLaporanRecord,
  payload: Record<string, unknown>,
): LevelLaporanRecord {
  const capaianAksi = parseCapaianAksi(payload.capaianAksi)
  const analisisRaw = payload.analisisCapaianKinerja
  const analisisCapaianKinerja = Array.isArray(analisisRaw)
    ? analisisRaw.map((t) => String(t ?? '').trim())
  : base.analisisCapaianKinerja
  return {
    ...base,
    linkReferensi:
      String(payload.linkReferensi ?? base.linkReferensi ?? '').trim() || base.linkReferensi,
    analisa: String(payload.analisa ?? base.analisa ?? '').trim(),
    analisaPencapaian: String(payload.analisaPencapaian ?? base.analisaPencapaian ?? '').trim() || undefined,
    analisaPermasalahan: String(payload.analisaPermasalahan ?? base.analisaPermasalahan ?? '').trim() || undefined,
    rencanaTindakLanjut: String(payload.rencanaTindakLanjut ?? base.rencanaTindakLanjut ?? '').trim() || undefined,
    analisisCapaianKinerja: analisisCapaianKinerja?.length ? analisisCapaianKinerja : base.analisisCapaianKinerja,
    usulanTargetTahunDepan:
      parseOptionalNum(payload.usulanTargetTahunDepan) ?? base.usulanTargetTahunDepan ?? null,
    usulanTargetAlasan: String(payload.usulanTargetAlasan ?? base.usulanTargetAlasan ?? '').trim() || undefined,
    capaianAksi: capaianAksi.length ? capaianAksi : base.capaianAksi,
    targetPkDisetujui: parseOptionalNum(payload.targetPkDisetujui) ?? base.targetPkDisetujui,
    targetRenstra: parseOptionalNum(payload.targetRenstra) ?? base.targetRenstra ?? null,
    kodeIndikator: String(payload.kodeIndikator ?? base.kodeIndikator ?? '').trim() || undefined,
    namaIndikator: String(payload.namaIndikator ?? base.namaIndikator ?? '').trim() || undefined,
    realisasi: parseOptionalNum(payload.realisasi) ?? base.realisasi,
    status: parseStatus(payload.status ?? base.status),
    catatanVerifikator:
      String(payload.catatanVerifikator ?? base.catatanVerifikator ?? '').trim() || undefined,
    unitKerja: String(payload.unitKerja ?? base.unitKerja ?? '').trim() || base.unitKerja,
    updatedAt: String(payload.updatedAt ?? base.updatedAt),
  }
}

export function levelLaporanRecordToSyncBody(record: LevelLaporanRecord): Record<string, unknown> {
  return {
    level: record.level,
    recordId: String(record.recordId),
    tahun: String(record.tahun),
    triwulan: record.triwulan,
    unitKerja: record.unitKerja,
    targetPkDisetujui: record.targetPkDisetujui,
    targetRenstra: record.targetRenstra,
    kodeIndikator: record.kodeIndikator,
    namaIndikator: record.namaIndikator,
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
      capaian: line.capaian != null ? String(line.capaian) : '',
    })),
    status: record.status,
    catatanVerifikator: record.catatanVerifikator,
    updatedAt: record.updatedAt,
  }
}

export function mapApiRowToLevelLaporanRecord(row: Record<string, unknown>): LevelLaporanRecord {
  const level = String(row.level ?? 'program').trim().toLowerCase() as KinerjaIntegrationLevel
  const recordId = parseRecordId(row.recordId ?? row.record_id)
  const tahun = Number(row.tahun ?? 0)
  const triwulan = parseTriwulan(row.triwulan)
  const updatedAt = String(row.updatedAt ?? row.updated_at ?? new Date().toISOString())
  let base: LevelLaporanRecord = {
    level,
    recordId,
    rowKey: `${level}-${recordId}-${tahun}-${triwulan}`,
    tahun,
    triwulan,
    unitKerja: String(row.unitKerjaNama ?? row.unit_kerja_nama ?? '').trim() || 'Unit Kerja',
    unitKerjaId: parseOptionalNum(row.unitKerjaId ?? row.unit_kerja_id),
    targetPkDisetujui: parseOptionalNum(row.targetPkDisetujui ?? row.target_pk_disetujui),
    realisasi: parseOptionalNum(row.realisasi),
    linkReferensi: String(row.linkReferensi ?? row.link_referensi ?? '').trim(),
    analisa: String(row.analisa ?? '').trim(),
    capaianAksi: [],
    status: parseStatus(row.status),
    catatanVerifikator: String(row.catatanVerifikator ?? row.catatan_verifikator ?? '').trim() || undefined,
    updatedAt,
  }
  const payload = parsePayloadJson(row.payload)
  if (payload) base = mergePayloadIntoRecord(base, payload)
  const columnStatus = parseStatus(row.status)
  base.status = columnStatus !== 'draft' ? columnStatus : base.status
  base.updatedAt = updatedAt
  const serverUnit = String(row.unitKerjaNama ?? row.unit_kerja_nama ?? '').trim()
  if (serverUnit) base.unitKerja = serverUnit
  const topCapaian = parseCapaianAksi(row.capaianAksi)
  if (topCapaian.length) base = { ...base, capaianAksi: topCapaian }
  if (Array.isArray(row.analisisCapaianKinerja)) {
    const lines = (row.analisisCapaianKinerja as unknown[]).map((t) => String(t ?? '').trim())
    if (lines.some(Boolean)) base = { ...base, analisisCapaianKinerja: lines }
  }
  if (row.analisaPencapaian != null) {
    base.analisaPencapaian = String(row.analisaPencapaian).trim() || base.analisaPencapaian
  }
  if (row.analisaPermasalahan != null) {
    base.analisaPermasalahan = String(row.analisaPermasalahan).trim() || base.analisaPermasalahan
  }
  if (row.rencanaTindakLanjut != null) {
    base.rencanaTindakLanjut = String(row.rencanaTindakLanjut).trim() || base.rencanaTindakLanjut
  }
  if (row.usulanTargetTahunDepan != null) {
    base.usulanTargetTahunDepan = parseOptionalNum(row.usulanTargetTahunDepan) ?? base.usulanTargetTahunDepan
  }
  if (row.usulanTargetAlasan != null) {
    base.usulanTargetAlasan = String(row.usulanTargetAlasan).trim() || base.usulanTargetAlasan
  }
  if (row.linkReferensi != null && String(row.linkReferensi).trim()) {
    base.linkReferensi = String(row.linkReferensi).trim()
  }
  return base
}

export function recordIdMatches(a: number | string, b: number | string): boolean {
  const sa = String(a)
  const sb = String(b)
  if (sa === sb) return true
  const ma = sa.match(/^(\d+)@(\d+)$/)
  const mb = sb.match(/^(\d+)@(\d+)$/)
  if (ma && mb) return ma[1] === mb[1] && ma[2] === mb[2]
  if (ma) return ma[1] === sb || sa === sb
  if (mb) return mb[1] === sa || sa === sb
  return false
}

/** Ambil satu baris dari server ke cache (panel Kelola super admin). */
export async function fetchLevelLaporanRowForReview(options: {
  level: KinerjaIntegrationLevel
  recordId: number | string
  tahun: number
  triwulan: LaporanTriwulan
}): Promise<LevelLaporanRecord | null> {
  try {
    const rows = await apiListLevelLaporan({
      tahun: options.tahun,
      level: options.level,
      triwulan: options.triwulan,
    })
    const hit = rows.find((r) => recordIdMatches(r.recordId, options.recordId))
    if (!hit) return null
    mergeLevelLaporanBatch([hit], { notify: false })
    return hit
  } catch {
    return null
  }
}

export async function apiListLevelLaporan(options: {
  tahun: number
  level?: KinerjaIntegrationLevel
  triwulan?: LaporanTriwulan
  unitKerjaId?: number | null
  unitKerja?: string
  status?: string
}): Promise<LevelLaporanRecord[]> {
  const q: Record<string, string | number> = {
    tahun: options.tahun,
  }
  if (options.level) q.level = options.level
  if (options.triwulan) q.triwulan = options.triwulan
  if (options.unitKerjaId != null && options.unitKerjaId > 0) {
    q.unitKerjaId = options.unitKerjaId
  }
  if (options.unitKerja?.trim()) q.unitKerja = options.unitKerja.trim()
  if (options.status?.trim()) q.status = options.status.trim().toLowerCase()
  const raw = await $fetch<unknown>(LEVEL_LAPORAN_API, { query: q })
  if (!Array.isArray(raw)) throw new Error('Respons laporan pemantauan tidak valid.')
  return raw.map((row) => mapApiRowToLevelLaporanRecord(row as Record<string, unknown>))
}

const HYDRATE_LAPORAN_TTL_MS = 45_000

type HydrateLaporanCacheEntry = {
  at: number
  last: number
  inflight: Promise<number> | null
}

const hydrateLaporanCache = new Map<string, HydrateLaporanCacheEntry>()

function hydrateLaporanCacheKey(options: {
  tahun: number
  level: KinerjaIntegrationLevel
  unitKerjaId?: number | null
}): string {
  return `${options.tahun}:${options.level}:${options.unitKerjaId ?? 0}`
}

/** Hapus cache hydrate (mis. setelah simpan laporan). */
export function invalidateLevelLaporanHydrateCache(options?: {
  tahun?: number
  level?: KinerjaIntegrationLevel
  unitKerjaId?: number | null
}): void {
  if (!options) {
    hydrateLaporanCache.clear()
    return
  }
  if (
    options.tahun == null &&
    options.level == null &&
    options.unitKerjaId == null
  ) {
    hydrateLaporanCache.clear()
    return
  }
  for (const key of [...hydrateLaporanCache.keys()]) {
    const [t, l, u] = key.split(':')
    if (options.tahun != null && Number(t) !== options.tahun) continue
    if (options.level != null && l !== options.level) continue
    if (options.unitKerjaId != null && Number(u) !== options.unitKerjaId) continue
    hydrateLaporanCache.delete(key)
  }
}

async function fetchAndMergeLevelLaporan(options: {
  tahun: number
  level: KinerjaIntegrationLevel
  unitKerjaId?: number | null
}): Promise<number> {
  try {
    const rows = await apiListLevelLaporan(options)
    if (rows.length) mergeLevelLaporanBatch(rows, { notify: false })
    return rows.length
  } catch (err: unknown) {
    const status =
      err && typeof err === 'object' && 'statusCode' in err
        ? Number((err as { statusCode?: number }).statusCode)
        : 0
    if (status === 404 || status === 503) return -2
    console.warn('[kinerja-level-laporan] gagal memuat dari server', err)
    return 0
  }
}

/** −2 = endpoint tidak ada (backend JAR lama); 0 = DB kosong; >0 = jumlah baris */
export async function hydrateLevelLaporanFromServer(
  options: {
    tahun: number
    level: KinerjaIntegrationLevel
    unitKerjaId?: number | null
  },
  opts?: { force?: boolean },
): Promise<number> {
  const key = hydrateLaporanCacheKey(options)
  const now = Date.now()
  const force = opts?.force === true

  if (!force) {
    const hit = hydrateLaporanCache.get(key)
    if (hit?.inflight) return hit.inflight
    if (hit && now - hit.at < HYDRATE_LAPORAN_TTL_MS) return hit.last
  }

  const inflight = fetchAndMergeLevelLaporan(options).then((last) => {
    hydrateLaporanCache.set(key, { at: Date.now(), last, inflight: null })
    return last
  })

  hydrateLaporanCache.set(key, {
    at: now,
    last: hydrateLaporanCache.get(key)?.last ?? 0,
    inflight,
  })

  return inflight
}

/** Tarik SS + SP + SK sekaligus (super admin / lintas halaman). */
export async function hydrateAllSasaranLevelLaporanFromServer(tahun: number): Promise<{
  total: number
  byLevel: Record<string, number>
  apiMissing: boolean
}> {
  const byLevel: Record<string, number> = {}
  let total = 0
  let apiMissing = false
  for (const level of PEMANTAUAN_SASARAN_LEVELS) {
    const n = await hydrateLevelLaporanFromServer({ tahun, level })
    byLevel[level] = Math.max(0, n)
    if (n === -2) apiMissing = true
    else if (n > 0) total += n
  }
  return { total, byLevel, apiMissing }
}

/** Dorong cache lokal ke server — isi lengkap per triwulan (analisa, RA, TW IV). */
export async function pushLevelLaporanCacheToServer(options: {
  tahun: number
  level?: KinerjaIntegrationLevel
}): Promise<void> {
  if (import.meta.server) return
  const toPush = listLevelLaporanRecordsForServerPush(options.tahun, options.level)
  if (!toPush.length) return
  if (import.meta.dev) {
    const thin = toPush.filter((r) => laporanRecordRichness(r) < 3)
    if (thin.length) {
      console.warn(
        '[kinerja-level-laporan] upload tanpa analisa/RA:',
        thin.map((r) => `${r.level}:${r.recordId}:TW${r.triwulan}`),
      )
    }
  }
  const body = toPush.map((record) => levelLaporanRecordToSyncBody(record))
  try {
    await $fetch(`${LEVEL_LAPORAN_API}/sync`, { method: 'POST', body })
    return
  } catch {
    /* fallback endpoint lama */
  }
  try {
    await $fetch('/api/laporan-kinerja-triwulan/sync', { method: 'POST', body })
  } catch {
  }
}

export async function pushAllSasaranLevelLaporanToServer(tahun: number): Promise<void> {
  for (const level of PEMANTAUAN_SASARAN_LEVELS) {
    await pushLevelLaporanCacheToServer({ tahun, level })
  }
}

export async function apiDeleteLevelLaporan(options: {
  level: KinerjaIntegrationLevel
  recordId: number | string
  tahun: number
  triwulan: LaporanTriwulan
}): Promise<boolean> {
  const res = await $fetch<{ success?: boolean }>(LEVEL_LAPORAN_API, {
    method: 'DELETE',
    query: {
      level: options.level,
      recordId: String(options.recordId),
      tahun: options.tahun,
      triwulan: options.triwulan,
    },
  })
  return res?.success === true
}

export async function deleteLevelLaporanAndCache(options: {
  level: KinerjaIntegrationLevel
  recordId: number | string
  tahun: number
  triwulan: LaporanTriwulan
  unitKerja?: string
}): Promise<boolean> {
  const deleted = await apiDeleteLevelLaporan(options)
  if (deleted) {
    removeLevelLaporan(options.level, options.recordId, options.tahun, options.triwulan, options.unitKerja)
  }
  return deleted
}

export function localLevelLaporanCacheCount(level: KinerjaIntegrationLevel, tahun: number): number {
  return listLevelLaporan().filter((r) => r.level === level && r.tahun === tahun).length
}