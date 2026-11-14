import type { SatuanPresentaseNilai } from '@/utils/indikatorSatuan'

/** Sel angka + satuan (Renstra, PK, baseline). */
export type KinerjaTargetMetric = {
  raw: number | null
  displayValue: string
  unitLabel: string
  kind: SatuanPresentaseNilai
  empty: boolean
  hint?: string
}

/** Alur verifikasi usulan Target PK unit → disimpan setelah disetujui. */
export type PkUsulanStatus = 'empty' | 'draft' | 'proposed' | 'approved' | 'rejected'

export type PkTargetUsulan = {
  indikatorStrategisId: number
  tahun: number
  /** Nilai usulan (draft / menunggu acc). */
  targetUsulan: number | null
  /** Nilai resmi setelah disetujui (tersimpan di database PK). */
  targetDisetujui: number | null
  status: PkUsulanStatus
  unitKerja?: string
  unitKerjaId?: number
}

export type BaselineAcuan = {
  indikatorStrategisId: number
  /** Tahun capaian acuan (biasanya sebelum tahun perencanaan). */
  tahunAcuan?: number | null
  nilai: number | null
  sumber?: 'master' | 'pemantauan' | 'manual'
}

export type PerencanaanPkStatusUi = {
  status: PkUsulanStatus
  label: string
  tone: 'neutral' | 'draft' | 'proposed' | 'approved' | 'rejected'
  filterKey: 'belum' | 'draft' | 'diusulkan' | 'disetujui' | 'ditolak'
}

export function unitLabelForKind(kind: SatuanPresentaseNilai): string {
  return kind === 'PRESENTASE' ? '%' : 'Nilai'
}

function formatNumberMetric(
  raw: number | null | undefined,
  satuanKind: SatuanPresentaseNilai,
  emptyDisplay = '—',
): KinerjaTargetMetric {
  const kind = satuanKind
  const unitLabel = unitLabelForKind(kind)
  if (raw == null || Number.isNaN(Number(raw))) {
    return { raw: null, displayValue: emptyDisplay, unitLabel: '', kind, empty: true }
  }
  const n = Number(raw)
  return { raw: n, displayValue: String(n), unitLabel, kind, empty: false }
}

/** Target Renstra — referensi master untuk tahun perencanaan (bukan status PK). */
export function formatRenstraTargetMetric(
  raw: number | null | undefined,
  satuanKind: SatuanPresentaseNilai,
): KinerjaTargetMetric {
  return formatNumberMetric(raw, satuanKind)
}

/**
 * Baseline — capaian acuan sebelum usulan PK; independen dari target Renstra/PK.
 * Capaian tahun berjalan di modul Pemantauan, bukan di sini.
 */
export function formatBaselineMetric(
  baseline: BaselineAcuan | null | undefined,
  satuanKind: SatuanPresentaseNilai,
): KinerjaTargetMetric {
  const metric = formatNumberMetric(baseline?.nilai ?? null, satuanKind, '0')
  if (metric.empty) {
    return {
      ...metric,
      hint: 'Acuan capaian belum tersedia',
    }
  }
  const th = baseline?.tahunAcuan
  return {
    ...metric,
    hint: th ? `Acuan ${th}` : 'Capaian acuan',
  }
}

/** Target PK — usulan unit; setelah disetujui nilai resmi dari database. */
export function formatPkTargetMetric(
  pk: PkTargetUsulan | null | undefined,
  satuanKind: SatuanPresentaseNilai,
): KinerjaTargetMetric & { pkStatus: PkUsulanStatus; showActions: boolean } {
  const kind = satuanKind
  const status = pk?.status ?? 'empty'

  if (status === 'approved') {
    const metric = formatNumberMetric(pk?.targetDisetujui ?? pk?.targetUsulan ?? null, kind)
    return {
      ...metric,
      hint: metric.empty ? undefined : 'Tersimpan · Target PK',
      pkStatus: 'approved',
      showActions: false,
    }
  }

  if (status === 'proposed') {
    const metric = formatNumberMetric(pk?.targetUsulan ?? null, kind)
    const unit = pk?.unitKerja?.trim()
    return {
      ...metric,
      hint: unit ? `Usulan ${unit}` : 'Menunggu persetujuan',
      pkStatus: 'proposed',
      showActions: true,
    }
  }

  if (status === 'rejected') {
    const metric = formatNumberMetric(pk?.targetUsulan ?? null, kind, '—')
    return {
      ...metric,
      hint: 'Usulan ditolak',
      pkStatus: 'rejected',
      showActions: false,
    }
  }

  if (status === 'draft') {
    const metric = formatNumberMetric(pk?.targetUsulan ?? null, kind, '—')
    return {
      ...metric,
      hint: pk?.unitKerja ? `Draft · ${pk.unitKerja}` : 'Draft usulan unit',
      pkStatus: 'draft',
      showActions: false,
    }
  }

  return {
    raw: null,
    displayValue: '—',
    unitLabel: '',
    kind,
    empty: true,
    hint: 'Belum ada usulan unit',
    pkStatus: 'empty',
    showActions: false,
  }
}

/** Status baris = hanya alur usulan Target PK (bukan kelengkapan Renstra). */
export function perencanaanPkStatusUi(
  pk: PkTargetUsulan | null | undefined,
): PerencanaanPkStatusUi {
  const status = pk?.status ?? 'empty'
  const unit = pk?.unitKerja?.trim()

  if (status === 'approved') {
    return {
      status,
      label: 'Disetujui',
      tone: 'approved',
      filterKey: 'disetujui',
    }
  }
  if (status === 'proposed') {
    return {
      status,
      label: unit ? `Diusulkan · ${unit}` : 'Diusulkan',
      tone: 'proposed',
      filterKey: 'diusulkan',
    }
  }
  if (status === 'rejected') {
    return {
      status,
      label: 'Ditolak',
      tone: 'rejected',
      filterKey: 'ditolak',
    }
  }
  if (status === 'draft') {
    return {
      status,
      label: unit ? `Draft · ${unit}` : 'Draft usulan',
      tone: 'draft',
      filterKey: 'draft',
    }
  }
  return {
    status: 'empty',
    label: 'Belum diusulkan',
    tone: 'neutral',
    filterKey: 'belum',
  }
}

export function indexPkUsulanByIndikatorStrategis(
  rows: PkTargetUsulan[] | null | undefined,
): Map<number, PkTargetUsulan> {
  const map = new Map<number, PkTargetUsulan>()
  if (!rows?.length) return map
  for (const row of rows) {
    if (!row.indikatorStrategisId) continue
    map.set(row.indikatorStrategisId, row)
  }
  return map
}

export function indexBaselineByIndikatorStrategis(
  rows: BaselineAcuan[] | null | undefined,
): Map<number, BaselineAcuan> {
  const map = new Map<number, BaselineAcuan>()
  if (!rows?.length) return map
  for (const row of rows) {
    if (!row.indikatorStrategisId) continue
    map.set(row.indikatorStrategisId, row)
  }
  return map
}
