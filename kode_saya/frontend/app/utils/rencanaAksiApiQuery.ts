export type RaPlanningLevelApi = 'strategis' | 'program' | 'kegiatan'

export type RencanaAksiApiQuery = {
  id?: number
  planningLevel?: RaPlanningLevelApi
  unitKerjaId?: number
  /** Tahun aktivitas untuk semua level. */
  tahun?: number
  indikatorStrategisId?: number
  indikatorProgramId?: number
  indikatorKinerjaId?: number
  indikatorId?: number
  skId?: number
}

function appendParam(params: URLSearchParams, key: string, value: number | string | undefined) {
  if (value == null) return
  const n = Number(value)
  if (typeof value === 'number') {
    if (!Number.isFinite(n) || n <= 0) return
    params.set(key, String(n))
    return
  }
  const s = String(value).trim()
  if (s) params.set(key, s)
}

/** URL GET aktivitas rencana aksi — kosong = semua baris (master / verifikator). */
export function rencanaAksiApiUrl(query?: RencanaAksiApiQuery | null): string {
  const base = '/api/rencana-aksi'
  if (!query) return base
  if (query.id != null && Number(query.id) > 0) {
    return `${base}?id=${query.id}`
  }
  const params = new URLSearchParams()
  if (query.planningLevel) params.set('planningLevel', query.planningLevel)
  appendParam(params, 'unitKerjaId', query.unitKerjaId)
  appendParam(params, 'tahun', query.tahun)
  appendParam(params, 'indikatorStrategisId', query.indikatorStrategisId)
  appendParam(params, 'indikatorProgramId', query.indikatorProgramId)
  appendParam(params, 'indikatorKinerjaId', query.indikatorKinerjaId)
  appendParam(params, 'indikatorId', query.indikatorId)
  appendParam(params, 'skId', query.skId)
  const qs = params.toString()
  return qs ? `${base}?${qs}` : base
}

export function scopedRencanaAksiQuery(input: {
  planningLevel: RaPlanningLevelApi
  unitKerjaId?: number | null
  tahun?: number | string | null
  indikatorKinerjaId?: number | null
  indikatorProgramId?: number | null
  indikatorStrategisId?: number | null
}): RencanaAksiApiQuery {
  const q: RencanaAksiApiQuery = { planningLevel: input.planningLevel }
  const uk = input.unitKerjaId != null ? Number(input.unitKerjaId) : NaN
  if (Number.isFinite(uk) && uk > 0) q.unitKerjaId = uk
  const y = input.tahun != null ? Number(input.tahun) : NaN
  if (Number.isFinite(y) && y > 0) q.tahun = y
  if (input.planningLevel === 'strategis') {
    const iss = input.indikatorStrategisId != null ? Number(input.indikatorStrategisId) : NaN
    if (Number.isFinite(iss) && iss > 0) q.indikatorStrategisId = iss
  } else if (input.planningLevel === 'program') {
    const ip = input.indikatorProgramId != null ? Number(input.indikatorProgramId) : NaN
    if (Number.isFinite(ip) && ip > 0) q.indikatorProgramId = ip
  } else {
    const iku = input.indikatorKinerjaId != null ? Number(input.indikatorKinerjaId) : NaN
    if (Number.isFinite(iku) && iku > 0) q.indikatorKinerjaId = iku
  }
  return q
}