<template>
  <div class="pv-hub space-y-4 pb-12 min-w-0">
    <header class="pv-hub__head">
      <div>
        <h1 class="text-lg font-extrabold text-slate-900">Riwayat Laporan Pemantauan</h1>
        <p class="text-sm text-slate-600 mt-1 max-w-2xl">
          Arsip isi laporan per pengajuan (versi tidak dapat diubah). Pilih tahun, unit, dan triwulan.
        </p>
      </div>
      <button
        type="button"
        class="px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 text-slate-700"
        :disabled="loading"
        @click="refresh"
      >
        {{ loading ? 'Memuat…' : 'Segarkan' }}
      </button>
    </header>

    <section class="pv-hub__filters bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap gap-3 items-end">
      <label class="text-xs font-semibold text-slate-600">
        Tahun
        <input v-model.number="tahun" type="number" class="pv-hub__input mt-1" min="2000" max="2100" />
      </label>
      <label class="text-xs font-semibold text-slate-600">
        Triwulan
        <select v-model="triwulan" class="pv-hub__input mt-1">
          <option v-for="tw in TRIWULAN_OPTIONS" :key="tw.value" :value="tw.value">{{ tw.label }}</option>
        </select>
      </label>
      <label v-if="canPickUnit" class="text-xs font-semibold text-slate-600 flex-1 min-w-[12rem]">
        Unit kerja
        <select v-model="unitKerjaId" class="pv-hub__input mt-1 w-full">
          <option :value="null" disabled>Pilih unit…</option>
          <option v-for="u in unitOptions" :key="u.id" :value="u.id">{{ u.nama }}</option>
        </select>
      </label>
      <p v-else class="text-sm text-slate-700">
        Unit: <strong>{{ lockedUnitName }}</strong>
      </p>
    </section>

    <p v-if="apiHint" class="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
      {{ apiHint }}
    </p>

    <div v-if="versiSorted.length || riwayatSummaries.length" class="grid lg:grid-cols-2 gap-4">
      <section class="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <h2 class="px-4 py-3 text-sm font-extrabold border-b border-slate-100">
          Versi laporan · {{ triwulanLabel }}
        </h2>
        <ol class="divide-y divide-slate-100">
          <li v-for="v in versiSorted" :key="v.id" class="px-4 py-3">
            <div class="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p class="font-extrabold text-slate-900">
                  Versi {{ v.versiNo }}
                  <span v-if="v.isFinal" class="text-emerald-700 text-xs font-bold">· Final</span>
                </p>
                <p class="text-xs text-slate-500 mt-0.5">
                  {{ formatRiwayatWaktu(v.createdAt) }} · {{ v.rowCount }} indikator
                </p>
              </div>
              <div class="flex flex-wrap gap-1.5">
                <NuxtLink
                  :to="versiDetailPath(v.id)"
                  class="pv-hub__btn pv-hub__btn--primary"
                >
                  Detail
                </NuxtLink>
                <button
                  type="button"
                  class="pv-hub__btn"
                  @click="pickCompare(v.id)"
                >
                  Bandingkan
                </button>
              </div>
            </div>
            <ul class="mt-2 space-y-1">
              <li
                v-for="ev in riwayatForVersi(v.id)"
                :key="ev.id"
                class="text-xs text-slate-600 flex flex-wrap gap-x-2"
              >
                <time>{{ formatRiwayatWaktu(ev.createdAt) }}</time>
                <span class="font-semibold text-slate-800">{{ ev.label || ev.eventType }}</span>
                <span class="text-slate-400">{{ riwayatActorLabel(ev.actorRole) }}</span>
              </li>
            </ul>
          </li>
        </ol>
        <p v-if="!versiSorted.length" class="px-4 py-8 text-sm text-slate-500 text-center">
          Tidak ada snapshot arsip berisi indikator yang valid untuk filter ini.
        </p>
      </section>

      <section class="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <h2 class="px-4 py-3 text-sm font-extrabold border-b border-slate-100">Linimasa aktivitas</h2>
        <ol v-if="riwayatSummaries.length" class="divide-y divide-slate-100 max-h-[32rem] overflow-y-auto">
          <li v-for="ev in riwayatSummaries" :key="ev.id" class="px-4 py-3">
            <div class="flex flex-wrap items-center gap-2">
              <time class="text-xs text-slate-500">{{ formatRiwayatWaktu(ev.createdAt) }}</time>
              <span
                class="text-[0.65rem] font-extrabold uppercase px-1.5 py-0.5 rounded"
                :class="pillClass(ev.eventType)"
              >{{ ev.label || ev.eventType }}</span>
            </div>
            <p class="text-xs text-slate-500 mt-0.5">{{ riwayatActorLabel(ev.actorRole) }}</p>
            <p v-if="ev.versiNo && ev.versiId" class="text-xs mt-1">
              <NuxtLink :to="versiDetailPath(ev.versiId)" class="text-blue-700 font-semibold">
                Buka Versi {{ ev.versiNo }}
              </NuxtLink>
            </p>
            <p v-if="ev.catatan" class="text-xs mt-1 text-slate-700 bg-slate-50 rounded p-2">{{ ev.catatan }}</p>
          </li>
        </ol>
        <p v-else class="px-4 py-8 text-sm text-slate-400 text-center">Belum ada aktivitas tercatat di server.</p>
      </section>
    </div>

    <p
      v-else-if="!loading && unitKerjaId"
      class="text-sm text-slate-500 bg-white border border-dashed border-slate-200 rounded-2xl px-4 py-10 text-center"
    >
      Belum ada versi untuk filter ini. Versi dibuat otomatis saat unit mengajukan laporan pemantauan.
    </p>

    <section
      v-if="compareLeft && compareRight"
      class="bg-white border border-slate-200 rounded-2xl p-4"
    >
      <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h2 class="text-sm font-extrabold">Bandingkan versi</h2>
        <NuxtLink
          :to="comparePagePath(compareLeft, compareRight)"
          class="text-xs font-bold text-blue-700"
        >
          Layar penuh
        </NuxtLink>
      </div>
      <PemantauanLaporanVersiDiff :left-id="compareLeft" :right-id="compareRight" />
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthUser } from '~/composables/useAuthUser'
import { getRenstraDefaultYear } from '@/utils/masterSasaranDisplay'
import { formatRiwayatWaktu } from '@/utils/laporanRiwayat'
import { isOrgWideKinerjaRole } from '@/utils/kinerjaOrgAudience'
import type { LaporanTriwulan } from '@/utils/kinerjaIntegrationStore'
import PemantauanLaporanVersiDiff from '@/components/pemantauan/PemantauanLaporanVersiDiff.vue'
import {
  TRIWULAN_OPTIONS,
  fetchPemantauanRiwayat,
  fetchPemantauanVersiList,
  riwayatActorLabel,
  summarizePemantauanRiwayat,
  type PemantauanRiwayatRow,
  type PemantauanVersiSummary,
} from '@/utils/pemantauanLaporanVersiApi'

const props = withDefaults(
  defineProps<{
    /** Basis path tanpa slug, mis. /pemantauan-kinerja/riwayat-laporan */
    basePath: string
  }>(),
  { basePath: '/pemantauan-kinerja/riwayat-laporan' },
)

const route = useRoute()
const { authUser, role } = useAuthUser()
const slug = computed(() => String(route.params.slug ?? ''))

const tahun = ref(getRenstraDefaultYear())
const twFromQuery = String(route.query.tw ?? 'IV').trim().toUpperCase()
const initialTw = (['I', 'II', 'III', 'IV'].includes(twFromQuery) ? twFromQuery : 'IV') as LaporanTriwulan
const triwulan = ref<LaporanTriwulan>(initialTw)
const unitKerjaId = ref<number | null>(null)
const loading = ref(false)
const apiHint = ref('')
const versiRows = ref<PemantauanVersiSummary[]>([])
const riwayatRows = ref<PemantauanRiwayatRow[]>([])
const compareLeft = ref<number | null>(null)
const compareRight = ref<number | null>(null)

type UnitOpt = { id: number; nama: string }
const unitOptions = ref<UnitOpt[]>([])

const canPickUnit = computed(() => isOrgWideKinerjaRole(String(role.value ?? '')))

const lockedUnitName = computed(
  () => String(authUser.value?.unit_kerja ?? authUser.value?.unit_kerja_nama ?? 'Unit Kerja'),
)

const triwulanLabel = computed(() => TRIWULAN_OPTIONS.find((t) => t.value === triwulan.value)?.label ?? triwulan.value)
const riwayatSummaries = computed(() => summarizePemantauanRiwayat(riwayatRows.value))

const versiSorted = computed(() =>
  [...versiRows.value].sort((a, b) => a.versiNo - b.versiNo),
)

function versiDetailPath(id: number) {
  return `/${slug.value}${props.basePath}/versi/${id}`
}

function comparePagePath(left: number, right: number) {
  return `/${slug.value}${props.basePath}/bandingkan?left=${left}&right=${right}`
}

function riwayatForVersi(versiId: number) {
  return summarizePemantauanRiwayat(riwayatRows.value.filter((r) => r.versiId === versiId))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}

function pillClass(eventType: string) {
  const e = eventType.toLowerCase()
  if (e === 'approved') return 'bg-emerald-100 text-emerald-800'
  if (e === 'rejected') return 'bg-amber-100 text-amber-900'
  return 'bg-sky-100 text-sky-900'
}

function pickCompare(id: number) {
  if (!compareLeft.value) {
    compareLeft.value = id
    return
  }
  if (!compareRight.value) {
    compareRight.value = id
    return
  }
  compareLeft.value = id
  compareRight.value = null
}

async function loadUnits() {
  if (!canPickUnit.value) {
    const id = authUser.value?.unit_kerja_id
    if (id) unitKerjaId.value = id
    return
  }
  try {
    const raw = await $fetch<unknown>('/api/unit-kerja')
    const list = Array.isArray(raw) ? raw : []
    unitOptions.value = list
      .map((row) => {
        const o = row as Record<string, unknown>
        return { id: Number(o.id), nama: String(o.nama ?? o.nama_unit ?? '').trim() }
      })
      .filter((u) => Number.isFinite(u.id) && u.id > 0 && u.nama)
      .sort((a, b) => a.nama.localeCompare(b.nama, 'id'))
    const qUnit = Number(route.query.unit)
    if (Number.isFinite(qUnit) && qUnit > 0) unitKerjaId.value = qUnit
    else if (!unitKerjaId.value && unitOptions.value.length) unitKerjaId.value = unitOptions.value[0]!.id
  } catch {
    apiHint.value = 'Gagal memuat daftar unit.'
  }
}

async function refresh() {
  if (!unitKerjaId.value) return
  loading.value = true
  apiHint.value = ''
  try {
    const [versi, riwayat] = await Promise.all([
      fetchPemantauanVersiList({
        tahun: tahun.value,
        unitKerjaId: unitKerjaId.value,
        triwulan: triwulan.value,
      }),
      fetchPemantauanRiwayat({
        tahun: tahun.value,
        unitKerjaId: unitKerjaId.value,
        triwulan: triwulan.value,
      }),
    ])
    versiRows.value = versi
    riwayatRows.value = riwayat
  } catch {
    apiHint.value =
      'API arsip versi tidak tersedia. Pastikan migrasi 0047 diterapkan dan backend aktif (port 8081).'
    versiRows.value = []
    riwayatRows.value = []
  } finally {
    loading.value = false
  }
}

watch([tahun, triwulan, unitKerjaId], () => {
  void refresh()
})

watch(
  () => authUser.value?.unit_kerja_id,
  (id) => {
    if (!canPickUnit.value && id) unitKerjaId.value = id
  },
  { immediate: true },
)

onMounted(async () => {
  await loadUnits()
  await refresh()
})
</script>

<style scoped>
.pv-hub__head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.75rem;
}
.pv-hub__input {
  display: block;
  min-width: 6rem;
  padding: 0.4rem 0.55rem;
  border-radius: 0.5rem;
  border: 1px solid #cbd5e1;
  font-size: 0.8125rem;
}
.pv-hub__btn {
  display: inline-flex;
  align-items: center;
  padding: 0.35rem 0.65rem;
  border-radius: 0.45rem;
  border: 1px solid #cbd5e1;
  font-size: 0.7rem;
  font-weight: 700;
  color: #334155;
  background: #fff;
}
.pv-hub__btn--primary {
  background: #1e4f83;
  border-color: #1e4f83;
  color: #fff;
  text-decoration: none;
}
</style>