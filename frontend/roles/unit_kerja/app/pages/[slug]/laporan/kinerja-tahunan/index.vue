<template>
  <div class="max-w-6xl mx-auto pb-16 space-y-6 px-1">
    <header>
      <h1 class="text-2xl font-black text-slate-900 tracking-tight">Laporan kinerja tahunan</h1>
      <p class="text-slate-600 text-sm mt-1 leading-relaxed">
        Rangkuman capaian setelah pemantauan TW IV (analisis tahunan) diverifikasi — menjadi dasar perencanaan tahun berikutnya.
      </p>
    </header>

    <div class="flex flex-wrap gap-3 items-center">
      <FilterDropdown
        v-model="tahun"
        :options="yearOptions"
        placeholder="Tahun"
        class="min-w-[7rem]"
      />
      <NuxtLink
        v-if="isElevatedAudience"
        :to="`/${route.params.slug}/verifikasi-laporan/kegiatan`"
        class="text-sm font-bold text-[#2663A3] hover:underline"
      >
        Buka verifikasi pemantauan TW IV →
      </NuxtLink>
    </div>

    <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-100 text-slate-500 uppercase font-bold text-xs">
          <tr>
            <th class="px-5 py-3">Unit kerja</th>
            <th class="px-5 py-3">Laporan TW IV disetujui</th>
            <th class="px-5 py-3">Indikator</th>
            <th class="px-5 py-3 text-right">Aksi</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="row in rows"
            :key="row.unitLabel"
            class="border-b border-slate-50 hover:bg-slate-50/60"
          >
            <td class="px-5 py-3 font-bold text-slate-800">{{ row.unitLabel }}</td>
            <td class="px-5 py-3 tabular-nums">{{ row.approvedTw4 }} / {{ row.totalTw4 }}</td>
            <td class="px-5 py-3 text-slate-600">{{ row.summary }}</td>
            <td class="px-5 py-3 text-right">
              <NuxtLink
                v-if="isElevatedAudience"
                :to="`/${route.params.slug}/verifikasi-laporan/kegiatan`"
                class="text-xs font-bold text-[#2663A3]"
              >
                Tinjau
              </NuxtLink>
            </td>
          </tr>
          <tr v-if="!rows.length">
            <td colspan="4" class="px-5 py-12 text-center text-slate-500 text-sm">
              Belum ada laporan tahunan (TW IV) yang diverifikasi untuk tahun {{ tahun }}.
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'dashboard' })

import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import FilterDropdown from '@/components/FilterDropdown.vue'
import { useAuthUser } from '~/composables/useAuthUser'
import { getRenstraDefaultYear, RENSTRA_YEARS } from '@/utils/masterSasaranDisplay'
import { listLevelLaporan } from '@/utils/kinerjaIntegrationStore'
import { useKinerjaIntegrationSync } from '~/composables/useKinerjaIntegrationSync'

const route = useRoute()
const { role } = useAuthUser()
const tahun = ref(getRenstraDefaultYear())
const yearOptions = [...RENSTRA_YEARS]
const tick = ref(0)

useKinerjaIntegrationSync(() => {
  tick.value++
})

const isElevatedAudience = computed(() => {
  const r = String(role.value ?? '').toLowerCase()
  return r === 'verifikator' || r === 'super_admin'
})

type AnnualRow = {
  unitLabel: string
  approvedTw4: number
  totalTw4: number
  summary: string
}

const rows = computed((): AnnualRow[] => {
  void tick.value
  const y = Number(tahun.value)
  if (!Number.isFinite(y)) return []
  const laps = listLevelLaporan().filter((l) => l.tahun === y && l.triwulan === 'IV')
  const byUnit = new Map<string, { approved: number; total: number; ids: Set<string> }>()
  for (const l of laps) {
    const u = l.unitKerja?.trim() || 'Unit'
    let bag = byUnit.get(u)
    if (!bag) {
      bag = { approved: 0, total: 0, ids: new Set() }
      byUnit.set(u, bag)
    }
    bag.total++
    if (l.status === 'approved') bag.approved++
    bag.ids.add(String(l.recordId))
  }
  return [...byUnit.entries()]
    .map(([unitLabel, bag]) => ({
      unitLabel,
      approvedTw4: bag.approved,
      totalTw4: bag.total,
      summary: `${bag.ids.size} indikator`,
    }))
    .sort((a, b) => a.unitLabel.localeCompare(b.unitLabel, 'id'))
})

watch(tahun, () => {
  /* recompute */
})
</script>