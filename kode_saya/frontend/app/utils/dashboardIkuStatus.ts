/** Status IKU donat dashboard — selaras API `ikuStatus*` & daftar `ikuPrioritas`. */

/** Warna seragam: donat status, bar capaian unit, modal unit. */
export const IKU_STATUS_COLORS = {
  tercapai: '#137333',
  perlu: '#eab308',
  belum: '#dc2626',
} as const

export type CapaianStatusKey = keyof typeof IKU_STATUS_COLORS

/** Ambang distribusi capaian (laporan disetujui): ≥100% · &gt;80–&lt;100% · ≤80%. */
export const CAPAIAN_AKSELERASI_MIN_EXCLUSIVE = 80

export function capaianPctStatusKey(capaian: number): CapaianStatusKey {
  const n = Number(capaian)
  if (!Number.isFinite(n)) return 'belum'
  if (n >= 100) return 'tercapai'
  if (n > CAPAIAN_AKSELERASI_MIN_EXCLUSIVE) return 'perlu'
  return 'belum'
}

export function capaianPctStatusColor(capaian: number): string {
  return IKU_STATUS_COLORS[capaianPctStatusKey(capaian)]
}

export function capaianPctStatusLabel(capaian: number): string {
  const key = capaianPctStatusKey(capaian)
  if (key === 'tercapai') return 'Tercapai'
  if (key === 'perlu') return 'Perlu Akselerasi'
  return 'Belum tercapai'
}

export function numStatus(v: unknown): number {
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}

export type IkuStatusBreakdown = {
  tercapai: number
  perlu: number
  belum: number
  total: number
  fromApi: boolean
}

/** Angka donat status: hanya IKU program/kegiatan yang punya target & laporan tahun ini. */
export function ikuStatusBreakdown(stats: Record<string, unknown> | null | undefined): IkuStatusBreakdown {
  if (stats && stats.ikuStatusTotal !== undefined && stats.ikuStatusTotal !== null) {
    const tercapai = numStatus(stats.ikuStatusTercapai)
    const perlu = numStatus(stats.ikuStatusPerluPerhatian)
    const belum = numStatus(stats.ikuStatusBelumTercapai)
    const total = numStatus(stats.ikuStatusTotal)
    return { tercapai, perlu, belum, total: total || tercapai + perlu + belum, fromApi: true }
  }

  type Row = { status?: string }
  const list = (stats?.ikuPrioritas as Row[] | undefined) ?? []
  const belum = list.filter((r) => r.status === 'Belum Tercapai').length
  const perlu = list.filter((r) =>
    r.status === 'Perlu Akselerasi' || r.status === 'Perlu Perhatian',
  ).length
  return { tercapai: 0, perlu, belum, total: perlu + belum, fromApi: false }
}

export function formatIkuStatusChartSub(
  stats: Record<string, unknown> | null | undefined,
  tahun?: number,
): string {
  const b = ikuStatusBreakdown(stats)
  const th = tahun != null && Number.isFinite(tahun) ? tahun : '—'
  if (b.total <= 0) {
    return `Belum terdapat IKU terlapor (tahun ${th}).`
  }
  return `${b.total} IKU terlapor (tahun ${th})`
}