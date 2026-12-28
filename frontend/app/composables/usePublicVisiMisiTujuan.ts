export type PublicVmtResponse = {
  visi: string[]
  misi: string[]
  tujuan: string[]
}

const EMPTY: PublicVmtResponse = { visi: [], misi: [], tujuan: [] }

/** Master visi/misi/tujuan periode Renstra aktif untuk halaman publik. */
export function usePublicVisiMisiTujuan() {
  const { data, pending, error, refresh } = useFetch<PublicVmtResponse>('/api/visi-misi-tujuan/public', {
    key: 'public-visi-misi-tujuan',
    lazy: true,
    default: () => ({ ...EMPTY }),
  })

  const visiLines = computed(() => (Array.isArray(data.value?.visi) ? data.value!.visi.filter(Boolean) : []))
  const misiLines = computed(() => (Array.isArray(data.value?.misi) ? data.value!.misi.filter(Boolean) : []))
  const tujuanLines = computed(() => (Array.isArray(data.value?.tujuan) ? data.value!.tujuan.filter(Boolean) : []))

  const hasMasterData = computed(
    () => visiLines.value.length > 0 || misiLines.value.length > 0 || tujuanLines.value.length > 0,
  )

  return {
    pending,
    error,
    refresh,
    visiLines,
    misiLines,
    tujuanLines,
    hasMasterData,
  }
}