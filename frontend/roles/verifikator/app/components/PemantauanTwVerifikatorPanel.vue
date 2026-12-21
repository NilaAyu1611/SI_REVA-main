<template>
  <aside
    class="pm-tw-vk"
    :class="{ 'pm-tw-vk--embed': embedded }"
    aria-label="Pengaturan periode pelaporan triwulan"
  >
    <p class="pm-tw-vk-title">Periode pelaporan · tahun {{ tahun }}</p>
    <p class="pm-tw-vk-hint">
      Unit mengisi menurut kalender User Admin (pengisian mulai–akhir). Setelah lewat batas, unit hanya lihat kecuali Anda
      aktifkan <strong>Revisi</strong> (laporan ditolak) atau <strong>Buka</strong> (pengisian di luar jadwal) — tanpa batas
      hari tetap.
    </p>
    <p v-if="activeTwLabel" class="pm-tw-vk-active">
      Menurut kalender hari ini: <strong>{{ activeTwLabel }}</strong>
    </p>
    <div class="pm-tw-vk-grid">
      <div v-for="tw in twOrder" :key="tw" class="pm-tw-vk-row">
        <div class="pm-tw-vk-meta">
          <span class="pm-tw-vk-name">{{ twLabel[tw] }}</span>
          <span class="pm-tw-vk-period">{{ twPeriod[tw] }} · isi {{ twPengisianHint[tw] }}</span>
          <span class="pm-tw-vk-st" :class="twMeta[tw].badgeClass">{{ twMeta[tw].statusLabel }}</span>
          <span v-if="twMeta[tw].footnote" class="pm-tw-vk-foot">{{ twMeta[tw].footnote }}</span>
        </div>
        <button
          type="button"
          class="pm-tw-vk-btn"
          :class="{ 'is-on': access.twPaksaBuka[tw] }"
          :disabled="!!access.twPaksaKunci[tw]"
          title="Buka TW di luar jadwal kalender (TW lalu atau mendatang)"
          @click="toggle('twPaksaBuka', tw)"
        >
          Buka
        </button>
        <button
          type="button"
          class="pm-tw-vk-btn"
          :class="{ 'is-on': access.revBuka[tw] }"
          :disabled="!!access.twPaksaKunci[tw]"
          title="Buka revisi setelah batas kalender — umumnya untuk laporan ditolak; berlaku tanpa batas hari"
          @click="toggle('revBuka', tw)"
        >
          Revisi
        </button>
        <button
          type="button"
          class="pm-tw-vk-btn pm-tw-vk-btn--lock"
          :class="{ 'is-on': access.twPaksaKunci[tw] }"
          title="Kunci pengisian unit untuk TW ini (nonaktifkan Buka/Revisi dulu)"
          @click="toggle('twPaksaKunci', tw)"
        >
          Kunci
        </button>
      </div>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed, ref, onMounted, watch } from 'vue'
import type { KinerjaIntegrationLevel, LaporanTriwulan } from '@/utils/kinerjaIntegrationStore'
import {
  activeTriwulanForDate,
  PEMANTAUAN_TW_LABEL,
  PEMANTAUAN_TW_ORDER,
} from '@/utils/unitPemantauanTriwulan'
import {
  getPemantauanTwAccess,
  loadPemantauanTwAccess,
  togglePemantauanTwFlag,
  type PemantauanTwAccessState,
} from '@/utils/pemantauanTwAccessStore'
import { useKinerjaIntegrationSync } from '~/composables/useKinerjaIntegrationSync'
import { buildVerifikatorTwWindowMeta, pemantauanTwPeriodeForYear } from '@/utils/verifikatorPemantauanTwWindow'
import { formatPengisianRange } from '@/utils/pemantauanTwCalendar'
import { getPemantauanTwCalendarCached, loadPemantauanTwCalendar } from '@/utils/pemantauanTwCalendarStore'

const props = defineProps<{
  level: KinerjaIntegrationLevel
  tahun: string | number
  /** Di dalam panel pemantauan (tanpa kotak ganda). */
  embedded?: boolean
}>()

const twOrder = PEMANTAUAN_TW_ORDER
const twLabel = PEMANTAUAN_TW_LABEL
const tick = ref(0)

const tahunNum = computed(() => Number(props.tahun))

const twPeriod = computed(() => {
  void tick.value
  const y = tahunNum.value
  if (!Number.isFinite(y)) return pemantauanTwPeriodeForYear(new Date().getFullYear())
  return pemantauanTwPeriodeForYear(y)
})

const twPengisianHint = computed(() => {
  void tick.value
  const y = tahunNum.value
  if (!Number.isFinite(y)) return {} as Record<LaporanTriwulan, string>
  const cal = getPemantauanTwCalendarCached(y)
  const map = {} as Record<LaporanTriwulan, string>
  for (const tw of twOrder) {
    map[tw] = formatPengisianRange(cal[tw])
  }
  return map
})

onMounted(() => {
  const y = tahunNum.value
  if (Number.isFinite(y)) {
    void loadPemantauanTwCalendar(y)
    void loadPemantauanTwAccess(props.level, y).then(() => tick.value++)
  }
})
watch(tahunNum, (y) => {
  if (Number.isFinite(y)) {
    void loadPemantauanTwCalendar(y)
    void loadPemantauanTwAccess(props.level, y).then(() => tick.value++)
  }
})

useKinerjaIntegrationSync(() => {
  tick.value++
})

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

const twMeta = computed(() => {
  void tick.value
  const y = tahunNum.value
  const acc = access.value
  const map = {} as Record<LaporanTriwulan, ReturnType<typeof buildVerifikatorTwWindowMeta>>
  if (!Number.isFinite(y)) return map
  for (const tw of twOrder) {
    map[tw] = buildVerifikatorTwWindowMeta(tw, y, acc)
  }
  return map
})

async function toggle(field: keyof PemantauanTwAccessState, tw: LaporanTriwulan) {
  const y = tahunNum.value
  if (!Number.isFinite(y)) return
  await togglePemantauanTwFlag(props.level, y, field, tw)
  await loadPemantauanTwAccess(props.level, y)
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
  padding: 0.35rem 0;
  border-bottom: 1px dashed #e2e8f0;
}
.pm-tw-vk-row:last-child {
  border-bottom: none;
}
.pm-tw-vk-meta {
  display: flex;
  flex-direction: column;
  gap: 0.12rem;
  min-width: 0;
}
.pm-tw-vk-name {
  font-size: 0.75rem;
  font-weight: 700;
  color: #334155;
}
.pm-tw-vk-period {
  font-size: 0.6875rem;
  color: #64748b;
}
.pm-tw-vk-st {
  display: inline-block;
  width: fit-content;
  margin-top: 0.15rem;
  padding: 1px 8px;
  border-radius: 12px;
  font-size: 10px;
  font-weight: 700;
}
.pm-tw-vk-st.mp-badge--wait {
  background: #e5eefc;
  color: #1d5fc4;
}
.pm-tw-vk-st.mp-badge--draft {
  background: #eceff4;
  color: #6a7488;
}
.pm-tw-vk-st.mp-badge--kosong {
  background: #f1f5f9;
  color: #94a3b8;
}
.pm-tw-vk-st.mp-badge--rev {
  background: #fde7ea;
  color: #b42335;
}
.pm-tw-vk-foot {
  font-size: 0.625rem;
  color: #b45309;
  font-weight: 600;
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
.pm-tw-vk-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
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
.pm-tw-vk--embed {
  padding: 0;
  border: none;
  border-radius: 0;
  background: transparent;
}
.pm-tw-vk--embed .pm-tw-vk-title {
  display: none;
}
.pm-tw-vk--embed .pm-tw-vk-hint {
  margin-top: 0;
}
.pm-tw-vk--embed .pm-tw-vk-grid {
  margin-top: 0.5rem;
}
.pm-tw-vk--embed .pm-tw-vk-row {
  border-bottom-color: #e8ecf1;
  border-bottom-style: solid;
}
</style>