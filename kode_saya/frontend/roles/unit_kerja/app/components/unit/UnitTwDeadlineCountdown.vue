<template>
  <div
    v-if="parts"
    class="uk-deadline-timer"
    :class="[
      `uk-deadline-timer--${tone}`,
      accent === 'open' ? 'uk-deadline-timer--open' : 'uk-deadline-timer--close',
      compact ? 'uk-deadline-timer--compact' : '',
      emphasis ? 'uk-deadline-timer--emphasis' : '',
    ]"
    role="timer"
    aria-live="polite"
  >
    <div class="uk-deadline-timer__box uk-deadline-timer__box--unit">
      <span class="uk-deadline-timer__num">{{ displayDays }}</span>
      <span class="uk-deadline-timer__lbl">hari</span>
    </div>
    <div class="uk-deadline-timer__box uk-deadline-timer__box--unit">
      <span class="uk-deadline-timer__num">{{ pad2(parts.hours) }}</span>
      <span class="uk-deadline-timer__lbl">jam</span>
    </div>
    <div class="uk-deadline-timer__box uk-deadline-timer__box--unit">
      <span class="uk-deadline-timer__num">{{ pad2(parts.minutes) }}</span>
      <span class="uk-deadline-timer__lbl">menit</span>
    </div>
    <div
      class="uk-deadline-timer__box uk-deadline-timer__box--sec"
      :class="{ 'uk-deadline-timer__box--sec-open': accent === 'open' }"
    >
      <span class="uk-deadline-timer__num uk-deadline-timer__num--sec">{{ pad2(parts.seconds) }}</span>
      <span class="uk-deadline-timer__lbl uk-deadline-timer__lbl--sec">detik</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { UnitTwCardTone } from '@/utils/unitDashboardTwCards'
import { useRealtimeCountdown } from '@/composables/useRealtimeCountdown'

const props = withDefaults(
  defineProps<{
    target: Date
    tone: UnitTwCardTone
    mode?: 'until_open' | 'until_close'
    compact?: boolean
    emphasis?: boolean
  }>(),
  { compact: false, emphasis: false },
)

const accent = computed(() => (props.mode === 'until_open' ? 'open' : 'close'))

const { parts } = useRealtimeCountdown(() => props.target)

const displayDays = computed(() => {
  const d = parts.value?.days ?? 0
  return d > 99 ? String(d) : pad2(d)
})

function pad2(n: number) {
  return String(Math.max(0, Math.floor(n))).padStart(2, '0')
}
</script>

<style scoped>
.uk-deadline-timer {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.4rem;
  margin-top: 0.5rem;
}

.uk-deadline-timer__box {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 2.85rem;
  padding: 0.45rem 0.2rem;
  border-radius: 0.5rem;
  border: 1px solid transparent;
}

.uk-deadline-timer__box--unit {
  background: rgba(255, 255, 255, 0.96);
  border-color: rgba(255, 255, 255, 0.35);
  box-shadow:
    0 1px 0 rgba(255, 255, 255, 0.8) inset,
    0 4px 10px rgba(15, 23, 42, 0.12);
}

.uk-deadline-timer--open .uk-deadline-timer__box--unit {
  background: linear-gradient(180deg, #f0f9ff 0%, #e0f2fe 100%);
  border-color: #7dd3fc;
}

.uk-deadline-timer--close .uk-deadline-timer__box--unit {
  background: linear-gradient(180deg, #ffffff 0%, #fff1f2 100%);
  border-color: #fecdd3;
}

.uk-deadline-timer__box--sec {
  background: linear-gradient(145deg, #ff5c5c 0%, #ef4444 45%, #b91c1c 100%);
  border-color: #991b1b;
  box-shadow:
    0 0 0 1px rgba(127, 29, 29, 0.35),
    0 6px 16px rgba(220, 38, 38, 0.45);
  animation: uk-sec-pulse 1s ease-in-out infinite alternate;
}

.uk-deadline-timer__box--sec-open {
  background: linear-gradient(145deg, #60a5fa 0%, #2563eb 45%, #1d4ed8 100%);
  border-color: #1e40af;
  box-shadow: 0 6px 16px rgba(37, 99, 235, 0.45);
  animation-name: uk-sec-pulse-blue;
}

@keyframes uk-sec-pulse {
  from {
    box-shadow:
      0 0 0 1px rgba(127, 29, 29, 0.35),
      0 4px 10px rgba(220, 38, 38, 0.35);
  }
  to {
    box-shadow:
      0 0 0 1px rgba(127, 29, 29, 0.5),
      0 6px 18px rgba(239, 68, 68, 0.65);
  }
}

@keyframes uk-sec-pulse-blue {
  from {
    box-shadow: 0 4px 10px rgba(37, 99, 235, 0.35);
  }
  to {
    box-shadow: 0 6px 18px rgba(59, 130, 246, 0.55);
  }
}

.uk-deadline-timer__num {
  font-size: 1.2rem;
  font-weight: 900;
  color: #0f172a;
  font-variant-numeric: tabular-nums;
  line-height: 1.05;
}

.uk-deadline-timer__num--sec {
  color: #fff;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.25);
}

.uk-deadline-timer__lbl {
  margin-top: 0.22rem;
  font-size: 0.5rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: #64748b;
}

.uk-deadline-timer__lbl--sec {
  color: rgba(255, 255, 255, 0.92);
}

.uk-deadline-timer--compact {
  gap: 0.28rem;
  margin-top: 0.35rem;
}

.uk-deadline-timer--compact .uk-deadline-timer__box {
  min-height: 2.35rem;
  padding: 0.3rem 0.12rem;
  border-radius: 0.4rem;
}

.uk-deadline-timer--compact .uk-deadline-timer__num {
  font-size: 0.8rem;
}

.uk-deadline-timer--compact .uk-deadline-timer__lbl {
  margin-top: 0.12rem;
  font-size: 0.4375rem;
}

.uk-deadline-timer--emphasis.uk-deadline-timer--compact .uk-deadline-timer__num {
  font-size: 0.95rem;
}

.uk-deadline-timer--emphasis.uk-deadline-timer--compact .uk-deadline-timer__box {
  min-height: 2.5rem;
}

.uk-deadline-timer--emphasis:not(.uk-deadline-timer--compact) .uk-deadline-timer__num {
  font-size: 1.45rem;
}
</style>