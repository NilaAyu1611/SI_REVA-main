<template>
  <aside class="pm-tw-vk" aria-label="Kelola jendela triwulan">
    <p class="pm-tw-vk-title">Jendela triwulan · {{ tahun }}</p>
    <p class="pm-tw-vk-hint">
      Sesuai kalender: TW berjalan otomatis dibuka; TW lalu arsip; TW depan terkunci. Override di bawah.
    </p>
    <p v-if="activeTwLabel" class="pm-tw-vk-active">
      Triwulan berjalan saat ini: <strong>{{ activeTwLabel }}</strong>
    </p>
    <div class="pm-tw-vk-grid">
      <div v-for="tw in twOrder" :key="tw" class="pm-tw-vk-row">
        <span class="pm-tw-vk-name">{{ twLabel[tw] }}</span>
        <button
          type="button"
          class="pm-tw-vk-btn"
          :class="{ 'is-on': access.twPaksaBuka[tw] }"
          title="Paksa buka pengisian (termasuk TW lalu/depan)"
          @click="toggle('twPaksaBuka', tw)"
        >
          Buka
        </button>
        <button
          type="button"
          class="pm-tw-vk-btn"
          :class="{ 'is-on': access.revBuka[tw] }"
          title="Jendela revisi untuk laporan ditolak"
          @click="toggle('revBuka', tw)"
        >
          Revisi
        </button>
        <button
          type="button"
          class="pm-tw-vk-btn pm-tw-vk-btn--lock"
          :class="{ 'is-on': access.twPaksaKunci[tw] }"
          title="Kunci — unit tidak bisa membuka TW"
          @click="toggle('twPaksaKunci', tw)"
        >
          Kunci
        </button>
      </div>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type { KinerjaIntegrationLevel, LaporanTriwulan } from '@/utils/kinerjaIntegrationStore'
import {
  activeTriwulanForDate,
  PEMANTAUAN_TW_LABEL,
  PEMANTAUAN_TW_ORDER,
} from '@/utils/unitPemantauanTriwulan'
import {
  getPemantauanTwAccess,
  togglePemantauanTwFlag,
  type PemantauanTwAccessState,
} from '@/utils/pemantauanTwAccessStore'
import { useKinerjaIntegrationSync } from '~/composables/useKinerjaIntegrationSync'

const props = defineProps<{
  level: KinerjaIntegrationLevel
  tahun: string | number
}>()

const twOrder = PEMANTAUAN_TW_ORDER
const twLabel = PEMANTAUAN_TW_LABEL
const tick = ref(0)

useKinerjaIntegrationSync(() => {
  tick.value++
})

const tahunNum = computed(() => Number(props.tahun))

const access = computed((): PemantauanTwAccessState => {
  void tick.value
  const y = tahunNum.value
  return Number.isFinite(y) ? getPemantauanTwAccess(props.level, y) : getPemantauanTwAccess(props.level, 0)
})

const activeTwLabel = computed(() => {
  const y = tahunNum.value
  if (!Number.isFinite(y)) return ''
  const tw = activeTriwulanForDate(new Date(), y)
  return tw ? twLabel[tw] : ''
})

function toggle(field: keyof PemantauanTwAccessState, tw: LaporanTriwulan) {
  const y = tahunNum.value
  if (!Number.isFinite(y)) return
  togglePemantauanTwFlag(props.level, y, field, tw)
  tick.value++
}
</script>

<style scoped>
.pm-tw-vk {
  padding: 0.85rem 1rem;
  border-radius: 0.75rem;
  border: 1px solid #e2e8f0;
  background: #f8fafc;
}
.pm-tw-vk-title {
  margin: 0;
  font-size: 0.8125rem;
  font-weight: 800;
  color: #0f172a;
}
.pm-tw-vk-hint,
.pm-tw-vk-active {
  margin: 0.35rem 0 0;
  font-size: 0.75rem;
  color: #64748b;
  line-height: 1.45;
}
.pm-tw-vk-active strong {
  color: var(--sv-brand-800, #1d5691);
}
.pm-tw-vk-grid {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  margin-top: 0.65rem;
}
.pm-tw-vk-row {
  display: grid;
  grid-template-columns: 1fr repeat(3, auto);
  gap: 0.35rem;
  align-items: center;
}
.pm-tw-vk-name {
  font-size: 0.75rem;
  font-weight: 600;
  color: #334155;
}
.pm-tw-vk-btn {
  padding: 0.2rem 0.45rem;
  border-radius: 0.35rem;
  border: 1px solid #cbd5e1;
  background: #fff;
  font-size: 0.625rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.02em;
  cursor: pointer;
  color: #475569;
}
.pm-tw-vk-btn.is-on {
  border-color: var(--sv-brand-600, #2663a3);
  background: #eff6ff;
  color: #1d4ed8;
}
.pm-tw-vk-btn--lock.is-on {
  border-color: #fca5a5;
  background: #fef2f2;
  color: #b91c1c;
}
</style>