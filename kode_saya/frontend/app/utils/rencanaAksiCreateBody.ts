/** Body POST rencana aksi tingkat kegiatan (SK) — dipakai master & perencanaan. */
export function buildRaKegiatanCreateBody(
  skId: number,
  indikatorKinerjaId: number,
  namaAksi: string,
  unitKerjaId: number,
  tahun: number,
): Record<string, unknown> {
  const nums = { target: 0, tw1: 0, tw2: 0, tw3: 0, tw4: 0 }
  return {
    planningLevel: 'kegiatan',
    anchor: 'kegiatan',
    indikatorKinerjaId,
    indikatorId: skId,
    unitKerjaId,
    tahun,
    namaAksi,
    ...nums,
  }
}