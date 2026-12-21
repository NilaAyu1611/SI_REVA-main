<template>
  <div class="laporan-org-mp-panel">
    <div class="laporan-org-mp-stats" role="list" aria-label="Ringkasan">
      <div class="laporan-org-mp-stat" role="listitem">
        <span class="laporan-org-mp-stat__value">{{ stats.unitCount }}</span>
        <span class="laporan-org-mp-stat__label">{{ unitCountLabel || 'Unit dalam cakupan' }}</span>
      </div>
      <div class="laporan-org-mp-stat" role="listitem">
        <span class="laporan-org-mp-stat__value">{{ stats.reportCount }}</span>
        <span class="laporan-org-mp-stat__label">{{ reportCountLabel }}</span>
      </div>
    </div>

    <div class="laporan-org-mp-flt">
      <div class="laporan-org-mp-flt__main">
        <input
          :value="search"
          type="search"
          class="laporan-org-mp-flt__search"
          :placeholder="searchPlaceholder"
          @input="onSearchInput"
        />
        <div class="laporan-org-mp-flt__controls">
          <FilterDropdown
            :model-value="unitFilter"
            :options="unitOptions"
            :icon="IconBuilding"
            placeholder="Semua unit"
            @update:model-value="emit('update:unitFilter', String($event ?? ''))"
          />
          <select
            :value="fillFilter"
            class="laporan-org-mp-flt__fill"
            aria-label="Filter kelengkapan laporan"
            @change="onFillFilterChange"
          >
            <option v-for="opt in LAPORAN_ORG_FILL_FILTER_OPTIONS" :key="opt.value" :value="opt.value">
              {{ opt.label }}
            </option>
          </select>
          <FilterDropdown
            v-if="yearOptions.length"
            :model-value="tahun"
            :options="yearOptions"
            :icon="IconCalendarEvent"
            placeholder="Tahun"
            @update:model-value="onYearPick"
          />
          <div v-if="twPeriodOptions?.length" class="laporan-org-mp-tw">
            <button
              v-for="opt in twPeriodOptions"
              :key="opt.value"
              type="button"
              class="laporan-org-mp-tw__btn"
              :class="{ 'laporan-org-mp-tw__btn--on': twRange === opt.value }"
              @click="emit('update:twRange', opt.value)"
            >
              {{ opt.label }}
            </button>
          </div>
        </div>
      </div>
      <div class="laporan-org-mp-flt__aside">
        <button type="button" class="laporan-org-mp-flt__btn" @click="emit('expand-all')">
          Buka semua
        </button>
        <button type="button" class="laporan-org-mp-flt__btn" @click="emit('collapse-all')">
          Tutup semua
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { IconBuilding, IconCalendarEvent } from '@tabler/icons-vue'
import FilterDropdown from '@/components/FilterDropdown.vue'
import {
  LAPORAN_ORG_FILL_FILTER_OPTIONS,
  type LaporanOrgFillFilter,
} from '@/utils/laporanOrgBrowseFilters'

type TwRange = '1' | '2' | '3' | 'all'

defineProps<{
  search: string
  unitFilter: string
  fillFilter: LaporanOrgFillFilter
  tahun: number | string
  yearOptions?: (number | string)[]
  unitOptions: string[]
  stats: { unitCount: number; reportCount: number }
  unitCountLabel?: string
  reportCountLabel: string
  searchPlaceholder?: string
  twRange?: TwRange
  twPeriodOptions?: { label: string; value: TwRange }[]
}>()

const emit = defineEmits<{
  'update:search': [string]
  'update:unitFilter': [string]
  'update:fillFilter': [LaporanOrgFillFilter]
  'update:tahun': [number]
  'update:twRange': [TwRange]
  'expand-all': []
  'collapse-all': []
}>()

function onSearchInput(e: Event) {
  emit('update:search', String((e.target as HTMLInputElement).value ?? ''))
}

function onFillFilterChange(e: Event) {
  const v = String((e.target as HTMLSelectElement).value ?? 'all') as LaporanOrgFillFilter
  emit('update:fillFilter', v)
}

function onYearPick(v: string | number | null) {
  const n = Number(v)
  if (Number.isFinite(n)) emit('update:tahun', n)
}
</script>

<style scoped>
.laporan-org-mp-panel {
  background: #fff;
  min-width: 0;
}
.laporan-org-mp-stats {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem 1.25rem;
  padding: 0.75rem 0.85rem;
  border-bottom: 1px solid #e2e8f0;
  background: #f8fafc;
}
.laporan-org-mp-stat {
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
  min-width: 5rem;
}
.laporan-org-mp-stat__value {
  font-size: 1.35rem;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  color: #0f172a;
  line-height: 1.1;
}
.laporan-org-mp-stat__label {
  font-size: 0.6875rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #64748b;
}

.laporan-org-mp-flt {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 0.65rem;
  padding: 0.75rem;
  background: #f8fafc;
  border-bottom: 1px solid #e2e8f0;
}
.laporan-org-mp-flt__main {
  display: flex;
  flex: 1 1 16rem;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  min-width: 0;
}
.laporan-org-mp-flt__search {
  flex: 1 1 10rem;
  min-width: 9rem;
  max-width: 100%;
  padding: 0.5rem 0.65rem;
  font-size: 0.8125rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
  background: #fff;
}
@media (min-width: 900px) {
  .laporan-org-mp-flt__search {
    max-width: 17rem;
  }
}
.laporan-org-mp-flt__controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}
.laporan-org-mp-flt__fill {
  min-width: 9.5rem;
  max-width: 12rem;
  padding: 0.5rem 0.5rem;
  font-size: 0.75rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.75rem;
  font-weight: 700;
  color: #334155;
  background: #fff;
}
.laporan-org-mp-flt__aside {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem;
  margin-left: auto;
}
.laporan-org-mp-flt__btn {
  font-size: 0.75rem;
  font-weight: 600;
  padding: 0.4rem 0.65rem;
  border-radius: 0.5rem;
  border: 1px solid #e2e8f0;
  background: #fff;
  color: #334155;
  cursor: pointer;
  white-space: nowrap;
}
.laporan-org-mp-flt__btn:hover {
  border-color: #cbd5e1;
  background: #f8fafc;
}

.laporan-org-mp-tw {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 0.25rem;
  padding: 0.15rem;
  border-radius: 0.65rem;
  border: 1px solid #e2e8f0;
  background: #fff;
}
.laporan-org-mp-tw__btn {
  border: none;
  background: transparent;
  padding: 0.35rem 0.55rem;
  font-size: 0.6875rem;
  font-weight: 800;
  color: #64748b;
  border-radius: 0.45rem;
  cursor: pointer;
}
.laporan-org-mp-tw__btn--on {
  background: #1e4f83;
  color: #fff;
}
</style>