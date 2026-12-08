<template>
  <div class="max-w-6xl mx-auto pb-20 space-y-8">
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div>
        <h1 class="text-3xl font-black text-slate-900 tracking-tight">Daftar Laporan Kinerja Triwulanan</h1>
        <p class="text-slate-500 font-medium text-sm mt-1">
          {{
            isElevatedAudience
              ? 'Laporan triwulanan seluruh unit.'
              : 'Empat periode triwulan per tahun Renstra — capaian dari pemantauan yang disetujui.'
          }}
        </p>
      </div>
      <div class="flex items-center gap-3">
        <FilterDropdown
          v-model="tahun"
          :options="yearOptions"
          placeholder="Tahun"
          class="min-w-[7rem]"
        />
      </div>
    </div>

    <div v-if="loading" class="py-20 text-center flex flex-col items-center gap-3">
      <div class="w-10 h-10 border-4 border-slate-200 border-t-[#2663A3] rounded-full animate-spin" />
      <span class="text-sm font-bold text-slate-400 uppercase tracking-wider">Memuat data...</span>
    </div>

    <template v-else-if="!isElevatedAudience">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div
          v-for="slot in twSlots"
          :key="slot.tw"
          class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col gap-3"
          :class="slot.periodLocked && !slot.canLihat ? 'opacity-90' : ''"
        >
          <div class="flex items-start justify-between gap-2">
            <div>
              <h2 class="text-lg font-black text-slate-900">{{ slot.title }}</h2>
              <p class="text-xs text-slate-500 font-medium mt-0.5">Tahun {{ tahun }}</p>
            </div>
            <span
              class="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border shrink-0"
              :class="slotPeriodeBadgeClass(slot.periodePhase, slot.periodLocked)"
            >
              {{ slotPeriodeBadgeLabel(slot.periodePhase, slot.periodLocked) }}
            </span>
          </div>

          <div class="flex flex-wrap gap-2">
            <span
              class="px-2.5 py-1 rounded-full text-xs font-bold border"
              :class="slotStatusBadgeClass(slot.laporanStatusLabel)"
            >
              Laporan: {{ slot.laporanStatusLabel }}
            </span>
          </div>

          <p class="text-xs text-slate-500 leading-relaxed">{{ slot.periodeHint }}</p>

          <div class="flex flex-wrap gap-2 mt-auto pt-2">
            <NuxtLink
              v-if="slot.canBuat"
              :to="buatLaporanTo(slot)"
              class="px-4 py-2 rounded-xl bg-[#2663A3] text-white text-xs font-bold hover:bg-blue-700 transition-colors"
            >
              Buat laporan
            </NuxtLink>
            <NuxtLink
              v-if="slot.canLihat"
              :to="`/${route.params.slug}/laporan/kinerja-triwulan/preview?id=${slot.laporanId}`"
              class="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50 transition-colors inline-flex items-center gap-1"
            >
              <IconEye :size="16" /> Lihat
            </NuxtLink>
            <button
              v-if="slot.canHapus"
              type="button"
              class="px-4 py-2 rounded-xl border border-red-200 text-red-600 text-xs font-bold hover:bg-red-50 transition-colors"
              @click="deleteLaporan(slot.laporanId)"
            >
              Hapus
            </button>
            <span
              v-if="!slot.canBuat && !slot.canLihat"
              class="text-xs text-slate-400 font-medium italic py-2"
            >
              Tidak tersedia
            </span>
          </div>
        </div>
      </div>

      <div v-if="riwayatLainTahun.length" class="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div class="px-6 py-4 bg-slate-50 border-b border-slate-100">
          <h3 class="text-sm font-black text-slate-800 uppercase tracking-wider">Riwayat laporan (tahun lain)</h3>
        </div>
        <table class="w-full text-sm text-left">
          <thead class="bg-slate-50 border-b border-slate-100 text-slate-500 uppercase font-black tracking-wider text-xs">
            <tr>
              <th class="px-6 py-3">Tahun</th>
              <th class="px-6 py-3">Triwulan</th>
              <th class="px-6 py-3">Status</th>
              <th class="px-6 py-3 text-center">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="laporan in riwayatLainTahun"
              :key="laporan.id"
              class="border-b border-slate-50 hover:bg-slate-50/50"
            >
              <td class="px-6 py-3 font-bold text-slate-700">{{ laporan.tahun }}</td>
              <td class="px-6 py-3">{{ laporan.triwulan }}</td>
              <td class="px-6 py-3">
                <span
                  class="px-2 py-0.5 rounded-full text-xs font-bold border"
                  :class="slotStatusBadgeClass(mapStatus(laporan.status))"
                >
                  {{ mapStatus(laporan.status) }}
                </span>
              </td>
              <td class="px-6 py-3 text-center">
                <NuxtLink
                  :to="`/${route.params.slug}/laporan/kinerja-triwulan/preview?id=${laporan.id}`"
                  class="p-2 text-blue-600 hover:bg-blue-50 rounded-lg inline-flex"
                >
                  <IconEye :size="18" />
                </NuxtLink>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>

    <template v-else>
      <div class="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <table class="w-full text-sm text-left">
          <thead class="bg-slate-50 border-b border-slate-100 text-slate-500 uppercase font-black tracking-wider text-xs">
            <tr>
              <th class="px-6 py-4 text-center w-16">No</th>
              <th class="px-6 py-4">Unit kerja</th>
              <th class="px-6 py-4">Triwulan</th>
              <th class="px-6 py-4">Status</th>
              <th class="px-6 py-4 text-center">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="(laporan, idx) in laporanTahunIni"
              :key="laporan.id"
              class="border-b border-slate-50 hover:bg-slate-50/50 transition-colors"
            >
              <td class="px-6 py-4 text-center font-bold text-slate-400">{{ idx + 1 }}</td>
              <td class="px-6 py-4 font-semibold text-slate-700">
                {{ laporan.unitKerja || laporan.unit_kerja || '—' }}
              </td>
              <td class="px-6 py-4 font-bold text-slate-800">
                {{ laporan.triwulan }}
                <span class="text-xs font-medium text-slate-500 block">Tahun {{ laporan.tahun }}</span>
              </td>
              <td class="px-6 py-4">
                <span
                  class="px-3 py-1 rounded-full text-xs font-bold border"
                  :class="slotStatusBadgeClass(mapStatus(laporan.status))"
                >
                  {{ mapStatus(laporan.status) }}
                </span>
              </td>
              <td class="px-6 py-4 flex items-center justify-center">
                <NuxtLink
                  :to="`/${route.params.slug}/laporan/kinerja-triwulan/preview?id=${laporan.id}`"
                  class="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                >
                  <IconEye :size="20" />
                </NuxtLink>
              </td>
            </tr>
            <tr v-if="laporanTahunIni.length === 0">
              <td colspan="5" class="px-6 py-16 text-center text-slate-500">Belum ada laporan untuk tahun {{ tahun }}.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'dashboard' })

import { computed, ref, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { IconEye } from '@tabler/icons-vue'
import FilterDropdown from '@/components/FilterDropdown.vue'
import { useAuthUser } from '~/composables/useAuthUser'
import { isOrgWideKinerjaRole } from '@/utils/kinerjaOrgAudience'
import { getRenstraDefaultYear, RENSTRA_YEARS } from '@/utils/masterSasaranDisplay'
import { resolveUnitKinerjaScope } from '@/utils/unitKinerjaScope'
import type { KinerjaIntegrationLevel } from '@/utils/kinerjaIntegrationStore'
import {
  buildLaporanTriwulanIndexSlots,
  mapLaporanHeaderStatusLabel,
  slotPeriodeBadgeClass,
  slotPeriodeBadgeLabel,
  slotStatusBadgeClass,
  type LaporanTriwulanHeaderRecord,
  type LaporanTriwulanIndexSlot,
} from '@/utils/laporanTriwulanIndexSlots'

const route = useRoute()
const { authUser, role } = useAuthUser()
const laporanList = ref<LaporanTriwulanHeaderRecord[]>([])
const twSlots = ref<LaporanTriwulanIndexSlot[]>([])
const loading = ref(true)
const tahun = ref(getRenstraDefaultYear())
const yearOptions = [...RENSTRA_YEARS]

const isElevatedAudience = computed(() => isOrgWideKinerjaRole(role.value))

const primaryPemantauanLevel = computed((): KinerjaIntegrationLevel => {
  const scope = resolveUnitKinerjaScope(authUser.value)
  const keys = scope.pemantauanKeys
  if (keys.includes('kegiatan')) return 'kegiatan'
  if (keys.includes('program')) return 'program'
  if (keys.includes('strategis')) return 'strategis'
  return 'kegiatan'
})

const laporanTahunIni = computed(() =>
  laporanList.value.filter((l) => Number(l.tahun) === Number(tahun.value)),
)

const riwayatLainTahun = computed(() =>
  laporanList.value
    .filter((l) => Number(l.tahun) !== Number(tahun.value))
    .sort((a, b) => Number(b.tahun) - Number(a.tahun)),
)

function mapStatus(raw?: string) {
  return mapLaporanHeaderStatusLabel(raw)
}

function buatLaporanTo(slot: LaporanTriwulanIndexSlot) {
  const tw = encodeURIComponent(slot.formLabel)
  return `/${route.params.slug}/laporan/kinerja-triwulan/add?tw=${tw}`
}

async function fetchLaporan() {
  if (!isElevatedAudience.value && !authUser.value?.unit_kerja) return
  loading.value = true
  try {
    const query: Record<string, string> = {}
    if (!isElevatedAudience.value && authUser.value?.unit_kerja) {
      query.unitKerja = authUser.value.unit_kerja
    }
    const data = await $fetch<unknown>('/api/laporan-kinerja-triwulan', { query })
    laporanList.value = Array.isArray(data) ? data : ((data as { data?: unknown })?.data as LaporanTriwulanHeaderRecord[]) || []

    if (!isElevatedAudience.value && authUser.value?.unit_kerja) {
      twSlots.value = await buildLaporanTriwulanIndexSlots({
        tahun: Number(tahun.value),
        unitKerja: authUser.value.unit_kerja,
        level: primaryPemantauanLevel.value,
        laporanRecords: laporanList.value,
      })
    }
  } catch {
    laporanList.value = []
    twSlots.value = []
  } finally {
    loading.value = false
  }
}

async function deleteLaporan(id: number | string | null) {
  if (id == null) return
  if (!confirm('Yakin ingin menghapus laporan ini? Data yang dihapus tidak dapat dikembalikan.')) return
  try {
    await $fetch('/api/laporan-kinerja-triwulan', { method: 'DELETE', body: { id } })
    await fetchLaporan()
    alert('Laporan berhasil dihapus.')
  } catch {
    alert('Gagal menghapus laporan.')
  }
}

function tryLoad() {
  if (isElevatedAudience.value) {
    void fetchLaporan()
    return
  }
  if (authUser.value?.unit_kerja) {
    void fetchLaporan()
  }
}

onMounted(tryLoad)

watch(
  () => authUser.value?.unit_kerja,
  (val) => {
    if (val) tryLoad()
  },
)

watch(tahun, () => {
  void fetchLaporan()
})
</script>