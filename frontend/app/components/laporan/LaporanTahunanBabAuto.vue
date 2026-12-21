<template>
  <div class="space-y-8">
    <section class="space-y-3">
      <h3 class="text-sm font-black text-slate-800 uppercase tracking-wider">BAB II — Perencanaan Kinerja</h3>
      <p class="text-xs text-slate-500">
        Bagian ini tercantum dalam pratinjau dan dokumen cetak laporan tahunan.
      </p>
    </section>
    <section class="space-y-3">
      <h3 class="text-sm font-black text-slate-800 uppercase tracking-wider">BAB III — Akuntabilitas Kinerja</h3>
      <p class="text-xs text-slate-500">
        Bagian ini tercantum dalam pratinjau dan dokumen cetak laporan tahunan.
      </p>
      <LaporanTriwulanCapaianReadonly
        v-if="capaianTw4Rows.length"
        :rows="capaianTw4Rows"
        :is-tw4="true"
      />
      <p v-else class="text-sm text-slate-500 italic">Belum ada data capaian kinerja untuk periode ini.</p>
    </section>
  </div>
</template>

<script setup lang="ts">
import type { LaporanTriwulanCapaianRow, LaporanTriwulanPkRow } from '@/utils/laporanTriwulanCompile'
import LaporanTriwulanCapaianReadonly from '@/components/laporan/LaporanTriwulanCapaianReadonly.vue'

defineProps<{
  pkRows: LaporanTriwulanPkRow[]
  capaianTw4Rows: LaporanTriwulanCapaianRow[]
}>()
</script>