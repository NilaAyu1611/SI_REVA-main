export type IkuPelaksanaanLevel = 'strategis' | 'program' | 'kegiatan'
export type IkuPelaksanaanStatus = 'tidak_dilaksanakan' | 'ditunda'

export type IkuPelaksanaanRow = {
  id?: number
  tahun?: number
  level?: string
  indikator_id?: number
  unit_kerja_id?: number
  pelaksanaan?: string
  catatan?: string | null
  indikator_label?: string
  unit_kerja?: string
}

const API = '/api/perencanaan/iku-pelaksanaan'

export async function listIkuPelaksanaan(params: {
  tahun?: number
  level?: IkuPelaksanaanLevel
  unit_kerja_id?: number
  pelaksanaan?: IkuPelaksanaanStatus
}) {
  return $fetch<IkuPelaksanaanRow[]>(API, { query: params })
}

export async function upsertIkuPelaksanaan(body: {
  tahun: number
  level: IkuPelaksanaanLevel
  indikator_id: number
  unit_kerja_id: number
  pelaksanaan: IkuPelaksanaanStatus
  catatan?: string
}) {
  return $fetch<IkuPelaksanaanRow>(API, {
    method: 'PUT',
    body,
  })
}

export async function deleteIkuPelaksanaan(body: {
  tahun: number
  level: IkuPelaksanaanLevel
  indikator_id: number
  unit_kerja_id: number
}) {
  return $fetch<void>(API, {
    method: 'DELETE',
    body,
  })
}