<template>
  <aside class="vk-ph" aria-label="Panel verifikasi">
    <h2 class="vk-ph-title">Verifikasi laporan</h2>
    <ol class="vk-ph-steps">
      <li>Pilih <strong>sel TW</strong> pada tabel (kuning = menunggu).</li>
      <li>Periksa capaian, analisa, dan rencana aksi di panel ini.</li>
      <li>Gunakan <strong>Setujui laporan</strong> atau <strong>Minta revisi</strong> (+ catatan).</li>
    </ol>
    <p v-if="menungguCount > 0" class="vk-ph-wait">
      {{ menungguCount }} laporan menunggu keputusan.
    </p>
    <p v-else class="vk-ph-muted">Belum ada yang menunggu — gunakan filter status atau tunggu unit mengajukan.</p>
  </aside>
</template>

<script setup lang="ts">
defineProps<{
  menungguCount?: number
}>()
</script>

<style scoped>
.vk-ph {
  position: sticky;
  top: 1rem;
  padding: 1.1rem 1.15rem;
  border: 1px dashed #cbd5e1;
  border-radius: 0.75rem;
  background: #f8fafc;
  min-height: 12rem;
}
.vk-ph-title {
  margin: 0;
  font-size: 0.9375rem;
  font-weight: 800;
  color: #0f172a;
}
.vk-ph-steps {
  margin: 0.75rem 0 0;
  padding-left: 1.15rem;
  font-size: 0.8125rem;
  line-height: 1.5;
  color: #475569;
}
.vk-ph-steps li + li {
  margin-top: 0.35rem;
}
.vk-ph-wait {
  margin: 0.85rem 0 0;
  font-size: 0.8125rem;
  font-weight: 700;
  color: #b45309;
}
.vk-ph-muted {
  margin: 0.85rem 0 0;
  font-size: 0.75rem;
  color: #94a3b8;
}
</style>