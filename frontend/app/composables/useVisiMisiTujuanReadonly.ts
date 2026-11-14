import { buildMisiCodeMaps, buildTujuanCodeMaps, buildVisiCodeMaps } from '@/utils/visiMisiTujuanCodes'
import { formatKodeTampilan } from '@/utils/renstraKodeStandar'

export type VisiMisiReadonlyGroup = {
  id: number
  kode: string
  text: string
  misi: { id: number; kode: string; text: string }[]
}

export type TujuanReadonlyRow = {
  id: number
  kode: string
  text: string
}

function asVisiList(raw: unknown): { id: number; kode?: string; visiText: string }[] {
  if (Array.isArray(raw)) return raw as { id: number; kode?: string; visiText: string }[]
  if (raw && typeof raw === 'object' && Array.isArray((raw as { data?: unknown }).data)) {
    return (raw as { data: { id: number; kode?: string; visiText: string }[] }).data
  }
  return []
}

function asList<T>(raw: unknown): T[] {
  if (Array.isArray(raw)) return raw as T[]
  if (raw && typeof raw === 'object' && Array.isArray((raw as { data?: unknown }).data)) {
    return (raw as { data: T[] }).data
  }
  return []
}

/** Data baca untuk halaman VMT role unit / pimpinan / verifikator. */
export function useVisiMisiTujuanReadonly() {
  const { data: visiData, error: vError, pending: vLoading, refresh: refreshVisi } = useFetch('/api/visi', {
    lazy: true,
    default: () => ({ data: [] }),
  })
  const { data: misiData, error: mError, pending: mLoading, refresh: refreshMisi } = useFetch('/api/misi', {
    lazy: true,
    default: () => [],
  })
  const { data: tujuanData, error: tError, pending: tLoading, refresh: refreshTujuan } = useFetch('/api/tujuan', {
    lazy: true,
    default: () => [],
  })

  const initialLoadDone = ref(false)
  watchEffect(() => {
    if (!vLoading.value && !mLoading.value && !tLoading.value) initialLoadDone.value = true
  })

  const loading = computed(
    () => !initialLoadDone.value && (vLoading.value || mLoading.value || tLoading.value),
  )

  const errorMessage = computed(() => {
    if (vError.value || mError.value || tError.value) {
      return 'Gagal memuat visi, misi, atau tujuan.'
    }
    return ''
  })

  const visiList = computed(() => asVisiList(visiData.value))
  const misiList = computed(() =>
    asList<{ id: number; visiId?: number; kode?: string; misiText: string }>(misiData.value),
  )
  const tujuanList = computed(() =>
    asList<{ id: number; misiId?: number; kode?: string; tujuanText: string }>(tujuanData.value),
  )

  const visiCodeById = computed(() => buildVisiCodeMaps(visiList.value))
  const misiCodeById = computed(() => buildMisiCodeMaps(visiList.value, misiList.value))
  const tujuanCodeById = computed(() => buildTujuanCodeMaps(tujuanList.value))

  const visiMisiGroups = computed<VisiMisiReadonlyGroup[]>(() => {
    const sortedVisi = [...visiList.value].sort((a, b) => a.id - b.id)
    return sortedVisi.map((v, vIdx) => {
      const kodeVisi = formatKodeTampilan(visiCodeById.value.get(v.id) || v.kode?.trim() || `V.${vIdx + 1}`)
      const misiUnder = misiList.value
        .filter((m) => m.visiId === v.id)
        .sort((a, b) => a.id - b.id)
        .map((m) => ({
          id: m.id,
          kode: formatKodeTampilan(misiCodeById.value.get(m.id) || m.kode?.trim() || '—'),
          text: m.misiText?.trim() || '—',
        }))
      return {
        id: v.id,
        kode: kodeVisi,
        text: v.visiText?.trim() || '—',
        misi: misiUnder,
      }
    })
  })

  const tujuanRows = computed<TujuanReadonlyRow[]>(() =>
    [...tujuanList.value]
      .sort((a, b) => a.id - b.id)
      .map((t, idx) => ({
        id: t.id,
        kode: formatKodeTampilan(tujuanCodeById.value.get(t.id) || t.kode?.trim() || `T.${idx + 1}`),
        text: t.tujuanText?.trim() || '—',
      })),
  )

  async function refresh() {
    await Promise.all([refreshVisi(), refreshMisi(), refreshTujuan()])
  }

  return {
    loading,
    errorMessage,
    visiMisiGroups,
    tujuanRows,
    refresh,
  }
}
