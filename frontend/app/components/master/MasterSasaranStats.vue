<template>
  <div class="stats-grid">
    <div class="stat-card stat-card-total">
      <div class="stat-icon-wrap stat-icon-total" aria-hidden="true">
        <IconChartBar :size="22" stroke-width="1.75" />
      </div>
      <div class="stat-body">
        <p class="stat-label">Indikator kinerja</p>
        <p class="stat-value">{{ totalIku }}</p>
        <p class="stat-meta">{{ ikuMeta }}</p>
      </div>
    </div>
    <div class="stat-card stat-card-mid">
      <div class="stat-icon-wrap stat-icon-mid" aria-hidden="true">
        <IconTarget :size="22" stroke-width="1.75" />
      </div>
      <div class="stat-body">
        <p class="stat-label">Kelompok sasaran</p>
        <p class="stat-value">{{ totalSasaran }}</p>
        <p class="stat-meta">Sasaran induk {{ levelHint }}</p>
      </div>
    </div>
    <div class="stat-card stat-card-period">
      <div class="stat-icon-wrap stat-icon-period" aria-hidden="true">
        <IconCalendarStats :size="22" stroke-width="1.75" />
      </div>
      <div class="stat-body">
        <p class="stat-label">Periode Renstra</p>
        <p class="stat-value stat-value-period">{{ periodLabel }}</p>
        <p class="stat-meta">Acuan {{ referenceIkuTotal }} indikator kinerja LAN</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { IconChartBar, IconTarget, IconCalendarStats } from '@tabler/icons-vue'
import { RENSTRA_IKU_REFERENCE_TOTAL, RENSTRA_PERIOD_LABEL } from '@/utils/masterSasaranDisplay'

withDefaults(
  defineProps<{
    totalIku: number
    totalSasaran: number
    levelHint?: string
    ikuMeta?: string
    periodLabel?: string
    referenceIkuTotal?: number
  }>(),
  {
    levelHint: 'level ini',
    ikuMeta: 'Baris indikator pada filter aktif',
    periodLabel: RENSTRA_PERIOD_LABEL,
    referenceIkuTotal: RENSTRA_IKU_REFERENCE_TOTAL,
  },
)
</script>

<style scoped>
.stats-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 0.75rem;
  padding: 0 0.5rem;
}

@media (min-width: 640px) {
  .stats-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

.stat-card {
  display: flex;
  align-items: flex-start;
  gap: 0.875rem;
  padding: 1rem 1.125rem;
  border-radius: 0.625rem;
  border: 1px solid #e2e8f0;
  background: #fff;
  box-shadow: 0 1px 2px rgb(15 23 42 / 0.04);
}

.stat-card-total {
  border-left: 4px solid var(--sv-brand-700, #1f4f85);
}

.stat-card-mid {
  border-left: 4px solid #2563eb;
}

.stat-card-period {
  border-left: 4px solid #0d9488;
}

.stat-icon-wrap {
  flex-shrink: 0;
  width: 2.75rem;
  height: 2.75rem;
  border-radius: 0.5rem;
  display: flex;
  align-items: center;
  justify-content: center;
}

.stat-icon-total {
  color: var(--sv-brand-800, #1a3d66);
  background: var(--sv-brand-50, #eef4fb);
}

.stat-icon-mid {
  color: #1d4ed8;
  background: #eff6ff;
}

.stat-icon-period {
  color: #0f766e;
  background: #f0fdfa;
}

.stat-body {
  min-width: 0;
  flex: 1;
}

.stat-label {
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #64748b;
}

.stat-value {
  font-size: 1.5rem;
  font-weight: 700;
  color: #0f172a;
  line-height: 1.2;
  margin-top: 0.15rem;
}

.stat-value-period {
  font-size: 1.125rem;
  letter-spacing: -0.02em;
}

.stat-meta {
  font-size: 0.75rem;
  color: #94a3b8;
  margin-top: 0.25rem;
}
</style>
