<template>
  <div
    v-if="isArchiveView"
    class="renstra-archive-banner"
    role="status"
  >
    <span class="renstra-archive-banner__text">
      Mode arsip. Data PK dan laporan pada periode ini hanya dapat dilihat, tidak dapat diubah.
    </span>
    <button
      type="button"
      class="renstra-archive-banner__btn"
      @click="returnToOperationalPeriode"
    >
      Kembali ke Renstra aktif
    </button>
  </div>
</template>

<script setup lang="ts">
import { useRenstraPeriode } from '@/composables/useRenstraPeriode'

const { isArchiveView, returnToOperationalPeriode } = useRenstraPeriode()
</script>

<style scoped>
.renstra-archive-banner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 0.75rem 1rem;
  padding: 0.5rem 1rem;
  font-size: 0.8125rem;
  font-weight: 600;
  color: #7c2d12;
  background: #ffedd5;
  border-bottom: 1px solid #fdba74;
}
.renstra-archive-banner__text {
  text-align: center;
}
.renstra-archive-banner__btn {
  font-size: 0.75rem;
  font-weight: 700;
  color: #fff;
  background: #c2410c;
  border: none;
  border-radius: 0.5rem;
  padding: 0.35rem 0.75rem;
  cursor: pointer;
}
.renstra-archive-banner__btn:hover {
  background: #9a3412;
}
</style>