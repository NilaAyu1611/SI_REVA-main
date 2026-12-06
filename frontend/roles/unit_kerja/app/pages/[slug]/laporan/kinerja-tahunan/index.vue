<template>
  <div class="max-w-6xl mx-auto pb-16 space-y-6 px-1">
    <header class="flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div>
        <h1 class="text-2xl font-black text-slate-900 tracking-tight">Laporan kinerja tahunan</h1>
        <p class="text-slate-600 text-sm mt-1 leading-relaxed max-w-2xl">
          Susun, tinjau, dan cetak laporan kinerja tahunan unit kerja Anda. Data capaian bersumber dari
          pemantauan yang telah disetujui.
        </p>
      </div>
      <FilterDropdown v-model="tahun" :options="yearOptions" placeholder="Tahun" class="min-w-[7rem]" />
    </header>

    <div v-if="loading" class="py-12 text-center text-slate-400 text-sm">Memuat…</div>

    <template v-else-if="!isElevatedAudience">
      <div class="bg-white border rounded-xl p-4 text-sm text-slate-700 space-y-2">
        <p class="text-[10px] font-black uppercase text-slate-400">Kesiapan data tahunan</p>
        <p class="text-xs whitespace-pre-wrap">{{ kesiapan.statusMessage }}</p>
        <p
          v-if="kesiapan.summary.pkDisetujui || kesiapan.summary.pemantauanTw4Disetujui"
          class="text-xs font-semibold text-slate-800"
        >
          PK disetujui: {{ kesiapan.summary.pkDisetujui }} · Pemantauan TW IV disetujui:
          {{ kesiapan.summary.pemantauanTw4Disetujui }}
        </p>
        <p v-if="kesiapan.canSubmitTahunan" class="text-xs text-emerald-700 font-semibold">
          Siap mengajukan laporan tahunan (data otomatis lengkap).
        </p>
      </div>

      <div class="bg-white border rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p class="text-sm font-bold text-slate-800">Laporan tahun {{ tahun }}</p>
          <p class="text-xs text-slate-500 mt-1">
            Status:
            <span class="font-bold">{{ headerStatus }}</span>
          </p>
        </div>
        <div class="flex flex-wrap gap-2">
          <NuxtLink
            :to="previewHref"
            class="px-4 py-2 rounded-xl bg-slate-800 text-white text-xs font-bold"
          >
            Pratinjau dokumen
          </NuxtLink>
          <NuxtLink
            v-if="canBuat"
            :to="`/${route.params.slug}/laporan/kinerja-tahunan/add`"
            class="px-4 py-2 rounded-xl bg-[#2663A3] text-white text-xs font-bold"
          >
            {{ headerRecord ? 'Perbarui / ajukan' : 'Buat laporan' }}
          </NuxtLink>
        </div>
      </div>
    </template>

    <template v-else>
      <div class="bg-white rounded-2xl border overflow-hidden">
        <table class="w-full text-sm text-left">
          <thead class="bg-slate-50 text-xs uppercase font-bold text-slate-500">
            <tr>
              <th class="px-5 py-3">Unit</th>
              <th class="px-5 py-3">Status</th>
              <th class="px-5 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in unitHeaders" :key="row.id" class="border-t border-slate-50">
              <td class="px-5 py-3 font-semibold">{{ row.unitKerja }}</td>
              <td class="px-5 py-3">{{ mapLaporanHeaderStatusLabel(row.status) }}</td>
              <td class="px-5 py-3 text-right">
                <NuxtLink
                  :to="`/${route.params.slug}/laporan/kinerja-tahunan/preview?id=${row.id}`"
                  class="text-xs font-bold text-[#2663A3]"
                >
                  Lihat
                </NuxtLink>
              </td>
            </tr>
            <tr v-if="!unitHeaders.length">
              <td colspan="3" class="px-5 py-12 text-center text-slate-500">Belum ada laporan tahun {{ tahun }}.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'dashboard' })

import { computed, ref, watch, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import FilterDropdown from '@/components/FilterDropdown.vue'
import { useAuthUser } from '~/composables/useAuthUser'
import { isOrgWideKinerjaRole } from '@/utils/kinerjaOrgAudience'
import { getRenstraDefaultYear, RENSTRA_YEARS } from '@/utils/masterSasaranDisplay'
import { compileLaporanTahunanData } from '@/utils/laporanTahunanCompile'
import { mapLaporanHeaderStatusLabel } from '@/utils/laporanTriwulanIndexSlots'

const route = useRoute()
const { authUser, role } = useAuthUser()
const tahun = ref(getRenstraDefaultYear())
const yearOptions = [...RENSTRA_YEARS]
const loading = ref(true)
const isElevatedAudience = computed(() => isOrgWideKinerjaRole(role.value))

type HeaderRow = { id: number; unitKerja: string; status: string; tahun: number }

const headerRecord = ref<HeaderRow | null>(null)
const unitHeaders = ref<HeaderRow[]>([])
const kesiapan = ref({
  summary: { pkDisetujui: 0, pemantauanTw4Disetujui: 0 },
  statusMessage: '',
  canSubmitTahunan: false,
  tw4LaporanId: null as number | null,
  dataSource: 'kosong',
})

const headerStatus = computed(() =>
  headerRecord.value?.status
    ? mapLaporanHeaderStatusLabel(headerRecord.value.status)
    : 'Belum dibuat',
)
const canBuat = computed(() => {
  if (isElevatedAudience.value || !authUser.value?.unit_kerja) return false
  const st = String(headerRecord.value?.status ?? '').toLowerCase()
  return st !== 'disetujui' && st !== 'approved'
})

const previewHref = computed(() => {
  const slug = route.params.slug
  if (headerRecord.value?.id) {
    return `/${slug}/laporan/kinerja-tahunan/preview?id=${headerRecord.value.id}`
  }
  return `/${slug}/laporan/kinerja-tahunan/preview?mode=draft`
})

async function loadAll() {
  loading.value = true
  try {
    const y = Number(tahun.value)
    if (isElevatedAudience.value) {
      const raw = await $fetch<HeaderRow[]>('/api/laporan-kinerja-tahunan', { query: { tahun: y } })
      unitHeaders.value = Array.isArray(raw) ? raw : []
      return
    }
    const unit = authUser.value?.unit_kerja
    if (!unit) return
    const [headersRaw, compiled] = await Promise.all([
      $fetch<HeaderRow[]>('/api/laporan-kinerja-tahunan', { query: { tahun: y, unitKerja: unit } }),
      compileLaporanTahunanData({
        tahun: y,
        unitKerja: unit,
        unitKerjaId: Number(authUser.value?.unit_kerja_id) || null,
      }),
    ])
    const headers = Array.isArray(headersRaw) ? headersRaw : []
    headerRecord.value = headers[0] ?? null
    kesiapan.value = {
      summary: compiled.summary,
      statusMessage: compiled.statusMessage,
      canSubmitTahunan: compiled.canSubmitTahunan,
      tw4LaporanId: compiled.tw4LaporanId,
      dataSource: compiled.dataSource,
    }
  } finally {
    loading.value = false
  }
}

onMounted(loadAll)
watch(tahun, loadAll)
watch(() => authUser.value?.unit_kerja, loadAll)
</script>