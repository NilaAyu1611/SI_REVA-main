<template>
  <section class="vk-dir">
    <header class="vk-dir-head">
      <h1 class="vk-dir-title">Verifikasi laporan · Sasaran kegiatan</h1>
      <p class="vk-dir-sub">Pilih unit untuk meninjau capaian indikator dan rencana aksi per triwulan.</p>
    </header>
    <ul class="vk-dir-list">
      <li v-for="g in groups" :key="g.groupKey">
        <button type="button" class="vk-dir-card" @click="emit('open', g)">
          <span class="vk-dir-icon"><IconBuilding :size="22" stroke-width="1.75" /></span>
          <span class="vk-dir-body">
            <span class="vk-dir-name">{{ g.unitLabel }}</span>
            <span class="vk-dir-chips">
              <span v-if="countStatus(g, 'menunggu')" class="chip chip--wait">{{ countStatus(g, 'menunggu') }} menunggu</span>
              <span class="chip">{{ indicatorCount(g) }} indikator</span>
            </span>
          </span>
          <IconChevronRight class="vk-dir-arrow" :size="20" aria-hidden="true" />
        </button>
      </li>
    </ul>
  </section>
</template>

<script setup lang="ts">
import { IconBuilding, IconChevronRight } from '@tabler/icons-vue'
import type { VerifikatorLaporanStatusBucket, VerifikatorLaporanUnitGroup } from '@/utils/verifikatorLaporanRows'

defineProps<{
  groups: VerifikatorLaporanUnitGroup[]
}>()

const emit = defineEmits<{
  open: [group: VerifikatorLaporanUnitGroup]
}>()

function countStatus(g: VerifikatorLaporanUnitGroup, s: VerifikatorLaporanStatusBucket) {
  return g.rows.filter((r) => r.status === s).length
}

function indicatorCount(g: VerifikatorLaporanUnitGroup) {
  return new Set(g.rows.map((r) => String(r.recordId))).size
}
</script>

<style scoped>
.vk-dir-head {
  margin-bottom: 1rem;
}
.vk-dir-title {
  margin: 0;
  font-size: 1.25rem;
  font-weight: 800;
  color: #0f172a;
}
.vk-dir-sub {
  margin: 0.35rem 0 0;
  font-size: 0.875rem;
  color: #64748b;
}
.vk-dir-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}
.vk-dir-card {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 0.85rem;
  padding: 1rem 1.1rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.75rem;
  background: #fff;
  cursor: pointer;
  text-align: left;
  transition: border-color 0.15s, box-shadow 0.15s;
}
.vk-dir-card:hover {
  border-color: #93c5fd;
  box-shadow: 0 4px 14px rgba(37, 99, 235, 0.08);
}
.vk-dir-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2.75rem;
  height: 2.75rem;
  border-radius: 0.55rem;
  background: #ecfdf5;
  color: #0d9488;
  flex-shrink: 0;
}
.vk-dir-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}
.vk-dir-name {
  font-size: 1rem;
  font-weight: 700;
  color: #0f172a;
}
.vk-dir-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
}
.chip {
  font-size: 0.6875rem;
  font-weight: 700;
  padding: 0.12rem 0.45rem;
  border-radius: 999px;
  background: #f1f5f9;
  color: #64748b;
}
.chip--wait {
  background: #fef3c7;
  color: #b45309;
}
.vk-dir-arrow {
  color: #94a3b8;
  flex-shrink: 0;
}
</style>