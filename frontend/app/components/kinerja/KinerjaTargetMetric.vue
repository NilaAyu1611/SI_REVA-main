<template>
  <div
    class="ktm"
    :class="{
      'ktm--empty': empty,
      'ktm--pk': variant === 'pk',
      'ktm--baseline': variant === 'baseline',
      'ktm--renstra': variant === 'renstra',
    }"
  >
    <div class="ktm-value-row">
      <span class="ktm-value">{{ displayValue }}</span>
      <span v-if="unitLabel && !empty" class="ktm-unit">{{ unitLabel }}</span>
    </div>
    <p v-if="hint" class="ktm-hint">{{ hint }}</p>
  </div>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    displayValue: string
    unitLabel?: string
    hint?: string
    empty?: boolean
    variant?: 'renstra' | 'pk' | 'baseline'
  }>(),
  {
    unitLabel: '',
    hint: '',
    empty: false,
    variant: 'renstra',
  },
)
</script>

<style scoped>
.ktm {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.15rem;
  min-width: 4.5rem;
}

.ktm-value-row {
  display: inline-flex;
  align-items: baseline;
  justify-content: center;
  gap: 0.2rem;
  line-height: 1.2;
}

.ktm-value {
  font-size: 0.9375rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: #0f172a;
}

.ktm--renstra .ktm-value {
  color: var(--sv-brand-700, #2663a3);
}

.ktm--baseline .ktm-value {
  color: #334155;
}

.ktm--empty .ktm-value {
  color: #94a3b8;
  font-weight: 600;
}

.ktm--pk.ktm--empty .ktm-value {
  color: #64748b;
}

.ktm-unit {
  font-size: 0.6875rem;
  font-weight: 600;
  color: #64748b;
  text-transform: uppercase;
  letter-spacing: 0.03em;
}

.ktm-hint {
  margin: 0;
  max-width: 7.5rem;
  font-size: 0.625rem;
  line-height: 1.35;
  color: #94a3b8;
  text-align: center;
}

.ktm--pk .ktm-hint {
  color: #64748b;
}

.ktm--baseline .ktm-hint {
  color: #94a3b8;
  font-style: normal;
}
</style>
