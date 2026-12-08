<template>
  <div class="overflow-x-auto">
    <table class="vlt-table">
      <thead>
        <tr>
          <th class="vlt-tw">TW</th>
          <th class="vlt-kode">Kode</th>
          <th>Indikator</th>
          <th class="num">Target PK</th>
          <th class="num">Capaian</th>
          <th class="num">%</th>
          <th>Status</th>
        </tr>
      </thead>
      <tbody>
        <template v-for="section in sections" :key="section.key">
          <tr class="vlt-section">
            <td colspan="7">
              <span class="vlt-sk">{{ section.kode }}</span>
              {{ section.title }}
            </td>
          </tr>
          <tr
            v-for="row in section.rows"
            :key="row.rowKey"
            class="vlt-row"
            :class="{ 'is-selected': selectedRowKey === row.rowKey, 'is-wait': row.status === 'menunggu' }"
            @click="emit('select', row)"
          >
            <td class="vlt-tw">
              <span class="vlt-tw-pill">{{ row.triwulanLabel }}</span>
            </td>
            <td class="vlt-kode">{{ row.kodeIk }}</td>
            <td>{{ row.indikatorLabel }}</td>
            <td class="num">{{ row.targetDisplay }}</td>
            <td class="num">{{ row.realisasiDisplay }}</td>
            <td class="num">{{ row.capaianPct }}%</td>
            <td>
              <span class="vlt-pill" :class="`vlt-pill--${row.status}`">{{ row.statusLabel }}</span>
            </td>
          </tr>
        </template>
      </tbody>
    </table>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { laporanSections, type VerifikatorLaporanRow } from '@/utils/verifikatorLaporanRows'

const props = defineProps<{
  rows: VerifikatorLaporanRow[]
  selectedRowKey?: string | null
}>()

const emit = defineEmits<{
  select: [row: VerifikatorLaporanRow]
}>()

const sections = computed(() => laporanSections(props.rows))
</script>

<style scoped>
.vlt-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.8125rem;
}
.vlt-table th {
  padding: 0.5rem 0.65rem;
  font-size: 0.625rem;
  font-weight: 700;
  text-transform: uppercase;
  color: #64748b;
  background: #f8fafc;
  text-align: left;
}
.vlt-section td {
  padding: 0.5rem 0.65rem;
  background: #eff6ff;
  font-size: 0.75rem;
  font-weight: 700;
  color: #1e40af;
  border-top: 1px solid #dbeafe;
}
.vlt-sk {
  display: inline-block;
  margin-right: 0.45rem;
  padding: 0.08rem 0.4rem;
  border-radius: 0.3rem;
  font-size: 0.625rem;
  background: #dbeafe;
}
.vlt-row {
  cursor: pointer;
}
.vlt-row:hover td {
  background: #fafbfc;
}
.vlt-row.is-selected td {
  background: #eff6ff;
}
.vlt-row.is-wait td {
  box-shadow: inset 3px 0 0 #f59e0b;
}
.vlt-table td {
  padding: 0.5rem 0.65rem;
  border-bottom: 1px solid #f1f5f9;
  vertical-align: middle;
}
.vlt-tw {
  width: 3.25rem;
}
.vlt-tw-pill {
  font-size: 0.6875rem;
  font-weight: 800;
  color: #334155;
}
.vlt-kode {
  font-size: 0.6875rem;
  font-weight: 800;
  color: #0c4a6e;
  white-space: nowrap;
}
.num {
  text-align: right;
  font-variant-numeric: tabular-nums;
  font-weight: 600;
}
.vlt-pill {
  font-size: 0.625rem;
  font-weight: 700;
  padding: 0.12rem 0.45rem;
  border-radius: 999px;
  white-space: nowrap;
}
.vlt-pill--menunggu {
  background: #fef3c7;
  color: #b45309;
}
.vlt-pill--disetujui {
  background: #dcfce7;
  color: #166534;
}
.vlt-pill--ditolak {
  background: #fee2e2;
  color: #991b1b;
}
.vlt-pill--draft,
.vlt-pill--belum {
  background: #f1f5f9;
  color: #64748b;
}
</style>