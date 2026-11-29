<template>
  <div class="sa-pemantauan">
  <header class="sa-pemantauan__head">
    <div>
      <p class="sa-pemantauan__eyebrow">Super Admin</p>
      <p class="sa-pemantauan__hint">
        Isi per triwulan sama dengan halaman verifikator (realisasi, analisa, rencana aksi). Data diambil dari server;
        klik <strong>Kelola</strong> pada baris untuk edit atau hapus.
      </p>
    </div>
    <NuxtLink :to="addPath" class="sa-pemantauan__add">+ Input laporan triwulan</NuxtLink>
  </header>
    <VerifikatorPemantauanPageShell>
      <VerifikatorLaporanLevelWorkbench :variant="level" :read-only="true" />
    </VerifikatorPemantauanPageShell>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import VerifikatorLaporanLevelWorkbench from '@/components/verifikator/VerifikatorLaporanLevelWorkbench.vue'
import VerifikatorPemantauanPageShell from '@/components/verifikator/VerifikatorPemantauanPageShell.vue'

const props = defineProps<{ level: 'strategis' | 'program' | 'kegiatan' }>()
const route = useRoute()
const addPath = computed(
  () => `/${String(route.params.slug ?? 'super_admin')}/pemantauan-kinerja/sasaran-${props.level}/add`,
)
</script>

<style scoped>
.sa-pemantauan {
  display: grid;
  gap: 1rem;
  min-width: 0;
}
.sa-pemantauan__head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.85rem 1rem;
  border: 1px solid #dbe5f0;
  border-radius: 0.65rem;
  background: #f8fafc;
}
.sa-pemantauan__eyebrow {
  margin: 0;
  font-size: 0.6875rem;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #47749c;
}
.sa-pemantauan__hint {
  margin: 0.25rem 0 0;
  font-size: 0.8125rem;
  color: #475569;
  max-width: 42rem;
}
.sa-pemantauan__add {
  display: inline-flex;
  align-items: center;
  padding: 0.55rem 0.9rem;
  border-radius: 0.5rem;
  background: #1e4f83;
  color: #fff;
  font-size: 0.8125rem;
  font-weight: 700;
  text-decoration: none;
}
.sa-pemantauan__add:hover {
  background: #163d66;
}
</style>