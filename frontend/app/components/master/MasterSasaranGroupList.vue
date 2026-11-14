<template>
  <div class="space-y-5">
    <article
      v-for="group in groups"
      :key="group.groupId"
      class="master-ss-card overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm ring-1 ring-slate-100/80 transition-shadow hover:shadow-md"
    >
      <!-- Header grup sasaran -->
      <header
        class="flex flex-col gap-3 border-b border-slate-100 bg-linear-to-r from-slate-50 via-white to-blue-50/40 px-5 py-4 sm:flex-row sm:items-start sm:justify-between"
      >
        <div class="min-w-0 flex-1 space-y-2">
          <div class="flex flex-wrap items-center gap-2">
            <span class="kode-ss-badge">{{ formatKodeTampilan(group.kode) }}</span>
            <span class="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              {{ group.indicators.length }} indikator
            </span>
          </div>
          <p class="text-sm font-semibold leading-snug text-slate-800">
            {{ group.title }}
          </p>
          <p v-if="group.subtitle" class="text-xs font-medium leading-snug text-slate-500">
            {{ group.subtitle }}
          </p>
        </div>
        <div v-if="group.showGroupActions" class="flex shrink-0 items-center gap-1">
          <slot name="group-actions" :group="group" />
        </div>
      </header>

      <!-- Tabel indikator -->
      <div class="overflow-x-auto">
        <table class="master-ss-table w-full min-w-[640px] text-left text-sm">
          <colgroup>
            <col class="w-12" />
            <col />
            <col class="w-[5.5rem]" />
            <col class="w-16" />
            <col class="w-[7rem]" />
          </colgroup>
          <thead>
            <tr class="border-b border-slate-100 bg-slate-50/80">
              <th class="px-3 py-2.5 text-center text-[10px] font-bold uppercase tracking-wider text-slate-500">
                No
              </th>
              <th class="px-3 py-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Indikator kinerja
              </th>
              <th class="px-3 py-2.5 text-center text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Target {{ yearLabel }}
              </th>
              <th class="px-3 py-2.5 text-center text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Satuan
              </th>
              <th class="px-3 py-2.5 text-center text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Aksi
              </th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="(row, idx) in group.indicators"
              :key="row.rowKey"
              class="border-b border-slate-50 last:border-0 transition-colors hover:bg-blue-50/30"
            >
              <td class="px-4 py-3.5 text-center text-xs font-semibold tabular-nums text-slate-400">
                {{ idx + 1 }}
              </td>
              <td class="px-4 py-3.5">
                <p class="line-clamp-2 text-[13px] font-medium leading-relaxed text-slate-700" :title="row.indikator">
                  {{ row.indikator }}
                </p>
              </td>
              <td class="px-3 py-2.5 text-center text-sm font-bold tabular-nums text-[#2663A3]">
                {{ row.target }}
              </td>
              <td class="px-3 py-2.5 text-center">
                <span
                  v-if="row.satuan"
                  class="rounded-md bg-slate-100 px-1.5 py-px text-[9px] font-bold uppercase tracking-wide text-slate-500"
                >
                  {{ row.satuan }}
                </span>
              </td>
              <td class="px-3 py-2.5">
                <div class="flex items-center justify-center gap-0.5">
                  <slot name="row-actions" :row="row" :group="group" />
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </article>
  </div>
</template>

<script setup lang="ts">
import { formatKodeTampilan } from '@/utils/renstraKodeStandar'

export type MasterSasaranIndicatorRow = {
  rowKey: string
  indikator: string
  target: string | number
  satuan: string
  [key: string]: unknown
}

export type MasterSasaranGroup = {
  groupId: number | string
  kode: string
  title: string
  subtitle?: string
  indicators: MasterSasaranIndicatorRow[]
  showGroupActions?: boolean
  [key: string]: unknown
}

defineProps<{
  groups: MasterSasaranGroup[]
  yearLabel: string
}>()
</script>

<style scoped>
.master-ss-table {
  table-layout: fixed;
}

.master-ss-table td:nth-child(2) p {
  font-size: 0.75rem;
  line-height: 1.4;
}

.kode-ss-badge {
  display: inline-flex;
  align-items: center;
  padding: 0.35rem 0.75rem;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 0.875rem;
  font-weight: 800;
  letter-spacing: 0.04em;
  color: #1e4976;
  background: linear-gradient(180deg, #f0f7ff 0%, #e3eef9 100%);
  border: 1px solid #b8d4eb;
  border-radius: 0.625rem;
  box-shadow: 0 1px 0 rgba(255, 255, 255, 0.8) inset;
}
</style>
