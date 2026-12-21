<template>
  <section class="ul-kesiapan" :class="`ul-kesiapan--${display.tone}`">
    <header class="ul-kesiapan__head">
      <h2 class="ul-kesiapan__title">{{ display.headline }}</h2>
      <p class="ul-kesiapan__lead">{{ display.lead }}</p>
    </header>

    <div v-if="loading" class="ul-kesiapan__loading">
      <div class="ul-kesiapan__spin" aria-hidden="true" />
      <span>Memeriksa kelengkapan data…</span>
    </div>

    <template v-else>
      <ul class="ul-kesiapan__rows">
        <li v-for="row in display.rows" :key="row.label" class="ul-kesiapan__row">
          <span class="ul-kesiapan__row-icon" :class="row.ok ? 'is-ok' : 'is-pending'" aria-hidden="true">
            <IconCheck v-if="row.ok" :size="14" stroke-width="3" />
            <span v-else class="ul-kesiapan__dot" />
          </span>
          <div class="ul-kesiapan__row-text">
            <span class="ul-kesiapan__row-label">{{ row.label }}</span>
            <span class="ul-kesiapan__row-value">{{ row.value }}</span>
          </div>
        </li>
      </ul>

      <footer class="ul-kesiapan__status">
        <p class="ul-kesiapan__status-title">{{ display.statusTitle }}</p>
        <p class="ul-kesiapan__status-detail">{{ display.statusDetail }}</p>
      </footer>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { IconCheck } from '@tabler/icons-vue'
import { buildLaporanTahunanKesiapanUi } from '@/utils/laporanTahunanKesiapanUi'

const props = withDefaults(
  defineProps<{
    pkDisetujui: number
    pemantauanTw4Disetujui: number
    canSubmitTahunan: boolean
    tahun?: number
    loading?: boolean
  }>(),
  { loading: false },
)

const display = computed(() =>
  buildLaporanTahunanKesiapanUi({
    pkDisetujui: props.pkDisetujui,
    pemantauanTw4Disetujui: props.pemantauanTw4Disetujui,
    canSubmitTahunan: props.canSubmitTahunan,
    tahun: props.tahun,
  }),
)
</script>

<style scoped>
.ul-kesiapan {
  margin-bottom: 1rem;
  padding: 1.15rem 1.25rem;
  border-radius: 1rem;
  border: 1px solid #dbe4ef;
  background: #fff;
  box-shadow: 0 1px 3px rgb(15 23 42 / 0.04);
}

.ul-kesiapan--ok {
  border-color: #bbf7d0;
  background: linear-gradient(180deg, #f0fdf4 0%, #fff 55%);
}

.ul-kesiapan--warn {
  border-color: #fde68a;
  background: linear-gradient(180deg, #fffbeb 0%, #fff 55%);
}

.ul-kesiapan__title {
  margin: 0;
  font-size: 0.9375rem;
  font-weight: 800;
  color: #0f172a;
}

.ul-kesiapan__lead {
  margin: 0.35rem 0 0;
  font-size: 0.8125rem;
  line-height: 1.55;
  color: #64748b;
  max-width: 40rem;
}

.ul-kesiapan__rows {
  list-style: none;
  margin: 1rem 0 0;
  padding: 0;
  display: grid;
  gap: 0.55rem;
}

@media (min-width: 640px) {
  .ul-kesiapan__rows {
    grid-template-columns: 1fr 1fr;
    gap: 0.65rem;
  }
}

.ul-kesiapan__row {
  display: flex;
  align-items: flex-start;
  gap: 0.55rem;
  padding: 0.65rem 0.75rem;
  border-radius: 0.65rem;
  border: 1px solid #e2e8f0;
  background: rgb(255 255 255 / 0.85);
}

.ul-kesiapan__row-icon {
  flex-shrink: 0;
  width: 1.35rem;
  height: 1.35rem;
  border-radius: 999px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: 0.1rem;
}

.ul-kesiapan__row-icon.is-ok {
  background: #dcfce7;
  color: #15803d;
}

.ul-kesiapan__row-icon.is-pending {
  background: #f1f5f9;
}

.ul-kesiapan__dot {
  width: 0.35rem;
  height: 0.35rem;
  border-radius: 999px;
  background: #94a3b8;
}

.ul-kesiapan__row-text {
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
  min-width: 0;
}

.ul-kesiapan__row-label {
  font-size: 0.6875rem;
  font-weight: 800;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: #64748b;
}

.ul-kesiapan__row-value {
  font-size: 0.8125rem;
  font-weight: 600;
  color: #0f172a;
}

.ul-kesiapan__status {
  margin-top: 1rem;
  padding-top: 0.85rem;
  border-top: 1px solid rgb(15 23 42 / 0.06);
}

.ul-kesiapan--ok .ul-kesiapan__status-title {
  color: #166534;
}

.ul-kesiapan--warn .ul-kesiapan__status-title {
  color: #b45309;
}

.ul-kesiapan__status-title {
  margin: 0;
  font-size: 0.8125rem;
  font-weight: 800;
}

.ul-kesiapan__status-detail {
  margin: 0.25rem 0 0;
  font-size: 0.8125rem;
  line-height: 1.5;
  color: #475569;
}

.ul-kesiapan__loading {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  margin-top: 1rem;
  font-size: 0.8125rem;
  color: #64748b;
}

.ul-kesiapan__spin {
  width: 1rem;
  height: 1rem;
  border: 2px solid #e2e8f0;
  border-top-color: #1e4f83;
  border-radius: 999px;
  animation: ul-kesiapan-spin 0.65s linear infinite;
}

@keyframes ul-kesiapan-spin {
  to {
    transform: rotate(360deg);
  }
}
</style>