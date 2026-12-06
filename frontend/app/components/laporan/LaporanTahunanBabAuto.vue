<template>
  <div class="space-y-8">
    <section class="space-y-3">
      <h3 class="text-sm font-black text-slate-800 uppercase tracking-wider">BAB II — Perencanaan Kinerja</h3>
      <p class="text-xs text-slate-500">Target PK disetujui (otomatis).</p>
      <h4 class="text-xs font-bold text-slate-600">Tabel PK — lihat dokumen resmi / preview.</h4>
    </section>
    <section class="space-y-3">
      <h3 class="text-sm font-black text-slate-800 uppercase tracking-wider">BAB III — Akuntabilitas Kinerja</h3>
      <p class="text-xs text-slate-500">Capaian tahunan = pemantauan <strong>TW IV disetujui</strong> saja.</p>
      <LaporanTriwulanCapaianReadonly
        v-if="capaianTw4Rows.length"
        :rows="capaianTw4Rows"
        :is-tw4="true"
      />
      <p v-else class="text-sm text-slate-500 italic">Belum ada pemantauan TW IV disetujui.</p>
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