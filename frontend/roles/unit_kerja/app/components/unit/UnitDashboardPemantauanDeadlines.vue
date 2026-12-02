<template>
  <section
    class="uk-deadline-deck"
    :class="{ 'uk-deadline-deck--compact': compact }"
    aria-labelledby="uk-dash-deadline-title"
  >
    <header class="uk-deadline-deck__banner">
      <div class="uk-deadline-deck__ring" aria-hidden="true">
        <IconBellRinging :size="compact ? 16 : 22" stroke-width="2.2" />
      </div>
      <div class="uk-deadline-deck__banner-text">
        <label id="uk-dash-deadline-title" class="uk-deadline-deck__banner-title">Deadline</label>
        <p class="uk-deadline-deck__banner-sub">
          {{
            compact
              ? 'Batas waktu pelaporan · real-time (WIB)'
              : `Batas waktu pelaporan pemantauan · ${unitName || 'Unit kerja'}`
          }}
        </p>
        <p v-if="!compact" class="uk-deadline-deck__banner-meta">Tahun {{ tahun }} · Waktu real-time (WIB)</p>
      </div>
    </header>

    <p v-if="loading" class="uk-deadline-deck__loading">Memuat kalender &amp; status laporan…</p>

    <template v-else-if="compact">
      <div class="uk-deadline-deck__focus-wrap">
        <article
          v-if="focusCard"
          class="uk-deadline-focus"
          :class="[`uk-deadline-focus--${focusCard.tone}`]"
        >
          <p class="uk-deadline-focus__kicker">Pemantauan · Triwulan {{ focusCard.tw }}</p>
          <div class="uk-deadline-focus__date">
            <IconCalendarEvent :size="12" stroke-width="2.2" />
            <span>{{ focusCard.deadlineBadge }}</span>
          </div>
          <div
            v-if="focusCard.showCountdown && focusCard.countdownTarget && countdownIsLive(focusCard)"
            class="uk-deadline-focus__clock-panel"
          >
            <p v-if="focusCard.countdownCaption" class="uk-deadline-focus__clock-hint">
              {{ focusCard.countdownCaption }}
            </p>
            <ClientOnly>
              <UnitTwDeadlineCountdown
                :target="focusCard.countdownTarget"
                :tone="focusCard.tone"
                :mode="focusCard.countdownMode ?? undefined"
                compact
                emphasis
              />
              <template #fallback>
                <div class="uk-deadline-focus__clock-skeleton" aria-hidden="true">
                  <span /><span /><span /><span />
                </div>
              </template>
            </ClientOnly>
          </div>
          <p v-else-if="focusCard.showCountdown && focusCard.countdownTarget" class="uk-deadline-focus__idle">
            Batas pengisian: {{ focusCard.deadlineBadge }}
          </p>
          <p v-else class="uk-deadline-focus__idle">
            {{ focusCard.statusLine }}
          </p>
          <div class="uk-deadline-focus__laporan">
            <span class="uk-deadline-focus__laporan-label">Laporan</span>
            <p class="uk-deadline-focus__laporan-text">{{ focusCard.laporanRingkas }}</p>
            <p class="uk-deadline-focus__laporan-sub">{{ focusCard.statusLine }}</p>
          </div>
          <NuxtLink
            v-if="focusCard.canAct && !readOnly"
            :to="focusCard.actionTo"
            class="uk-deadline-focus__cta"
          >
            {{ focusCard.actionLabel }} →
          </NuxtLink>
        </article>
        <p v-else class="uk-deadline-deck__no-focus">Tidak ada batas waktu aktif saat ini.</p>
      </div>

      <div v-if="!soloFocus" class="uk-deadline-deck__tw-list" aria-label="Triwulan lainnya">
        <article
          v-for="card in otherCards"
          :key="card.tw"
          class="uk-deadline-row"
          :class="`uk-deadline-row--${card.tone}`"
        >
          <div class="uk-deadline-row__head">
            <span class="uk-deadline-row__tw">TW {{ card.tw }}</span>
            <span
              class="uk-deadline-row__badge"
              :class="deadlineRowBadgeClass(card)"
            >{{ rowBadgeLabel(card) }}</span>
          </div>
          <p class="uk-deadline-row__laporan">{{ card.laporanRingkas }}</p>
          <NuxtLink v-if="card.canAct && !readOnly" :to="card.actionTo" class="uk-deadline-row__link">
            {{ card.actionLabel }}
          </NuxtLink>
        </article>
      </div>
    </template>

    <div v-else class="uk-deadline-deck__grid">
      <article
        v-for="card in cards"
        :key="card.tw"
        class="uk-deadline-panel"
        :class="[
          `uk-deadline-panel--${card.tone}`,
          card.isFocusRealtime ? 'uk-deadline-panel--focus' : '',
        ]"
      >
        <p class="uk-deadline-panel__kicker">{{ card.deckTitle }}</p>
        <p class="uk-deadline-panel__period">{{ card.capaianLabel }}</p>

        <div class="uk-deadline-panel__date" :title="card.statusLine">
          <IconCalendarEvent :size="14" stroke-width="2.2" />
          <span class="uk-deadline-panel__date-text">{{ card.deadlineBadge }}</span>
        </div>

        <template v-if="card.isFocusRealtime && card.showCountdown && card.countdownTarget">
          <p v-if="card.countdownCaption" class="uk-deadline-panel__status uk-deadline-panel__status--clock">
            {{ card.countdownCaption }}
          </p>
          <UnitTwDeadlineCountdown
            :target="card.countdownTarget"
            :tone="card.tone"
            :mode="card.countdownMode ?? undefined"
            emphasis
          />
          <div class="uk-deadline-panel__laporan">
            <span class="uk-deadline-panel__laporan-label">Laporan</span>
            <p>{{ card.laporanRingkas }}</p>
          </div>
        </template>

        <template v-else>
          <div class="uk-deadline-panel__laporan uk-deadline-panel__laporan--only">
            <span class="uk-deadline-panel__laporan-label">Laporan</span>
            <p>{{ card.laporanRingkas }}</p>
            <p class="uk-deadline-panel__status">{{ card.statusLine }}</p>
          </div>
          <div v-if="card.tone === 'success' || card.panelState === 'closed'" class="uk-deadline-panel__sealed">
            <IconCircleCheck :size="18" stroke-width="2.5" />
            <span>{{ sealedLabel(card) }}</span>
          </div>
        </template>

        <div class="uk-deadline-panel__foot">
          <NuxtLink
            v-if="card.canAct && !readOnly"
            :to="card.actionTo"
            class="uk-deadline-panel__cta"
            :class="ctaClass(card)"
          >
            <IconPencil v-if="card.tone === 'warn' || card.tone === 'live'" :size="17" stroke-width="2.2" />
            <IconEye v-else :size="17" stroke-width="2.2" />
            {{ card.actionLabel }}
          </NuxtLink>
          <span v-else-if="!readOnly" class="uk-deadline-panel__muted">{{ card.actionLabel }}</span>
        </div>
      </article>
    </div>

    <p v-if="!compact" class="uk-deadline-deck__note">
      Mengacu kalender triwulan admin. Batas akhir pengisian pukul 23:59:59 pada tanggal berakhir.
    </p>
  </section>
</template>

<script setup lang="ts">
import {
  IconBellRinging,
  IconCalendarEvent,
  IconCircleCheck,
  IconEye,
  IconPencil,
} from '@tabler/icons-vue'
import type { UnitTwDashboardCard } from '@/utils/unitDashboardTwCards'
import {
  twRowBadgeClass as rowBadgeClass,
  twRowBadgeLabel as rowBadgeLabel,
  useUnitTwDashboardContext,
} from '@/composables/useUnitTwDashboardContext'
import UnitTwDeadlineCountdown from '@/components/unit/UnitTwDeadlineCountdown.vue'

const props = withDefaults(
  defineProps<{
    tahun: number
    slugBase: string
    compact?: boolean
    /** Hanya TW berjalan (tanpa daftar TW lain di kotak deadline). */
    soloFocus?: boolean
    readOnly?: boolean
  }>(),
  { compact: false, soloFocus: false },
)

const { loading, cards, focusCard, otherCards, unitName } = useUnitTwDashboardContext()

function countdownIsLive(card: UnitTwDashboardCard): boolean {
  if (!card.showCountdown || !card.countdownTarget) return false
  return card.countdownTarget.getTime() > Date.now()
}

function sealedLabel(card: UnitTwDashboardCard): string {
  if (card.tone === 'success') return 'Selesai / diverifikasi'
  if (card.panelState === 'waiting') return 'Menunggu jendela pengisian'
  return 'Selesai / ditutup'
}

function ctaClass(card: UnitTwDashboardCard): string {
  if (card.tone === 'success') return 'uk-deadline-panel__cta--ok'
  if (card.tone === 'live' || card.tone === 'warn') return 'uk-deadline-panel__cta--hot'
  return 'uk-deadline-panel__cta--view'
}

function deadlineRowBadgeClass(card: UnitTwDashboardCard): string {
  const base = rowBadgeClass(card)
  return base.replace('uk-tw-ringkas__', 'uk-deadline-row__')
}
</script>

<style scoped>
.uk-deadline-deck {
  border-radius: 1.1rem;
  overflow: hidden;
  background: #fff;
  box-shadow:
    0 0 0 1px rgba(254, 205, 211, 0.65),
    0 18px 40px rgba(220, 38, 38, 0.14),
    0 4px 14px rgba(15, 23, 42, 0.06);
}

.uk-deadline-deck--compact {
  border-radius: 0.85rem;
  overflow: hidden;
  box-shadow:
    0 0 0 1px rgba(248, 113, 113, 0.35),
    0 12px 28px rgba(15, 23, 42, 0.08),
    0 4px 14px rgba(220, 38, 38, 0.12);
}

.uk-deadline-deck__banner {
  position: relative;
  padding: 1.1rem 1.15rem 1rem;
  text-align: center;
  background: linear-gradient(135deg, #f43f5e 0%, #ef4444 45%, #dc2626 100%);
  color: #fff;
}

.uk-deadline-deck--compact .uk-deadline-deck__banner {
  display: flex;
  align-items: center;
  gap: 0.55rem;
  padding: 0.65rem 0.75rem;
  text-align: left;
  box-shadow: inset 0 -1px 0 rgba(255, 255, 255, 0.15);
}

.uk-deadline-deck__banner-text {
  min-width: 0;
}

.uk-deadline-deck__ring {
  width: 2.5rem;
  height: 2.5rem;
  margin: 0 auto 0.35rem;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.18);
  border: 2px solid rgba(255, 255, 255, 0.45);
  flex-shrink: 0;
}

.uk-deadline-deck--compact .uk-deadline-deck__ring {
  width: 1.75rem;
  height: 1.75rem;
  margin: 0;
}

.uk-deadline-deck__banner-title {
  display: block;
  font-size: 1.65rem;
  font-weight: 900;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.uk-deadline-deck--compact .uk-deadline-deck__banner-title {
  font-size: 0.9375rem;
  letter-spacing: 0.08em;
  line-height: 1.1;
}

.uk-deadline-deck__banner-sub {
  margin-top: 0.2rem;
  font-size: 0.8125rem;
  font-weight: 600;
  opacity: 0.95;
}

.uk-deadline-deck--compact .uk-deadline-deck__banner-sub {
  margin-top: 0.05rem;
  font-size: 0.5625rem;
  font-weight: 700;
  line-height: 1.2;
}

.uk-deadline-deck__banner-meta {
  margin-top: 0.15rem;
  font-size: 0.6875rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  opacity: 0.88;
}

.uk-deadline-deck__loading {
  padding: 2rem;
  text-align: center;
  font-size: 0.8125rem;
  font-weight: 600;
  color: #94a3b8;
}

.uk-deadline-deck__grid {
  display: grid;
  gap: 0.75rem;
  padding: 0.85rem;
  background: linear-gradient(180deg, #fafafa 0%, #fff 100%);
  grid-template-columns: 1fr;
}

@media (min-width: 768px) {
  .uk-deadline-deck__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.uk-deadline-deck__focus-wrap {
  padding: 0.65rem 0.65rem 0.5rem;
  background: #fff;
}

.uk-deadline-focus {
  border-radius: 0.65rem;
  border: 1px solid #ffe4e6;
  background: linear-gradient(180deg, #fff 0%, #fffbfb 100%);
  padding: 0.55rem 0.55rem 0.6rem;
  box-shadow: 0 2px 10px rgba(15, 23, 42, 0.04);
}

.uk-deadline-focus__kicker {
  font-size: 0.625rem;
  font-weight: 900;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: #be123c;
  text-align: center;
}

.uk-deadline-focus__date {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.35rem;
  margin-top: 0.35rem;
  padding: 0.25rem 0.5rem;
  border-radius: 999px;
  font-size: 0.5625rem;
  font-weight: 700;
  color: #334155;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
}

.uk-deadline-focus__clock-panel {
  margin-top: 0.45rem;
  padding: 0.55rem 0.45rem 0.5rem;
  border-radius: 0.55rem;
  background: linear-gradient(165deg, #334155 0%, #1e293b 55%, #0f172a 100%);
  border: 1px solid #475569;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06);
}

.uk-deadline-focus__idle {
  margin-top: 0.45rem;
  padding: 0.5rem;
  border-radius: 0.45rem;
  font-size: 0.625rem;
  font-weight: 600;
  line-height: 1.4;
  color: #475569;
  text-align: center;
  background: #f1f5f9;
  border: 1px solid #e2e8f0;
}

.uk-deadline-focus__clock-hint {
  margin: 0 0 0.15rem;
  font-size: 0.5rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.07em;
  color: #fda4af;
  text-align: center;
}

.uk-deadline-focus__clock-skeleton {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 0.28rem;
  margin-top: 0.35rem;
}

.uk-deadline-focus__clock-skeleton span {
  height: 2.5rem;
  border-radius: 0.4rem;
  background: rgba(255, 255, 255, 0.12);
  animation: uk-skel-pulse 1.2s ease-in-out infinite;
}

.uk-deadline-focus__clock-skeleton span:last-child {
  background: rgba(248, 113, 113, 0.35);
}

@keyframes uk-skel-pulse {
  0%,
  100% {
    opacity: 0.55;
  }
  50% {
    opacity: 1;
  }
}

.uk-deadline-focus__laporan {
  margin-top: 0.5rem;
  padding: 0.45rem 0.5rem;
  border-radius: 0.45rem;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
}

.uk-deadline-focus__laporan-label {
  font-size: 0.5rem;
  font-weight: 900;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: #94a3b8;
}

.uk-deadline-focus__laporan-text {
  margin-top: 0.2rem;
  font-size: 0.6875rem;
  font-weight: 700;
  line-height: 1.4;
  color: #0f172a;
}

.uk-deadline-focus__laporan-sub {
  margin-top: 0.15rem;
  font-size: 0.5625rem;
  font-weight: 600;
  line-height: 1.4;
  color: #64748b;
}

.uk-deadline-focus__cta {
  display: block;
  margin-top: 0.45rem;
  padding: 0.45rem 0.5rem;
  text-align: center;
  font-size: 0.625rem;
  font-weight: 800;
  color: #fff;
  text-decoration: none;
  border-radius: 0.45rem;
  background: linear-gradient(135deg, #f97316 0%, #ea580c 100%);
  box-shadow: 0 4px 10px rgba(234, 88, 12, 0.25);
  transition: filter 0.15s, transform 0.15s;
}

.uk-deadline-focus__cta:hover {
  filter: brightness(1.06);
  transform: translateY(-1px);
}

.uk-deadline-deck__no-focus {
  padding: 0.75rem 0.5rem;
  font-size: 0.625rem;
  font-weight: 600;
  color: #94a3b8;
  text-align: center;
}

.uk-deadline-deck__tw-list {
  max-height: 8.75rem;
  overflow-y: auto;
  padding: 0.4rem 0.65rem 0.55rem;
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  scrollbar-width: thin;
  background: linear-gradient(180deg, #f8fafc 0%, #fff 100%);
  border-top: 1px solid #f1f5f9;
}

.uk-deadline-row {
  border-radius: 0.5rem;
  border: 1px solid #e2e8f0;
  background: #fff;
  padding: 0.45rem 0.5rem 0.5rem;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
}

.uk-deadline-row__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.35rem;
}

.uk-deadline-row__tw {
  font-size: 0.5625rem;
  font-weight: 900;
  color: #334155;
}

.uk-deadline-row__badge {
  font-size: 0.4375rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  padding: 0.1rem 0.35rem;
  border-radius: 999px;
}

.uk-deadline-row__badge--ok {
  background: #dcfce7;
  color: #15803d;
}

.uk-deadline-row__badge--warn {
  background: #ffedd5;
  color: #c2410c;
}

.uk-deadline-row__badge--live {
  background: #fee2e2;
  color: #b91c1c;
}

.uk-deadline-row__badge--muted {
  background: #f1f5f9;
  color: #64748b;
}

.uk-deadline-row__laporan {
  margin-top: 0.2rem;
  font-size: 0.5625rem;
  font-weight: 600;
  line-height: 1.35;
  color: #475569;
}

.uk-deadline-row__link {
  display: inline-block;
  margin-top: 0.2rem;
  font-size: 0.5rem;
  font-weight: 800;
  color: #2563eb;
  text-decoration: none;
}

.uk-deadline-row__link:hover {
  text-decoration: underline;
}

.uk-deadline-panel--focus {
  border-color: #fca5a5;
  box-shadow:
    0 0 0 1px rgba(252, 165, 165, 0.55),
    0 8px 20px rgba(239, 68, 68, 0.1);
}

.uk-deadline-panel__laporan {
  margin-top: 0.5rem;
  padding: 0.45rem 0.5rem;
  border-radius: 0.45rem;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  font-size: 0.6875rem;
  font-weight: 600;
  color: #334155;
  line-height: 1.4;
}

.uk-deadline-panel__laporan--only {
  margin-top: 0.45rem;
}

.uk-deadline-panel__laporan-label {
  display: block;
  font-size: 0.5625rem;
  font-weight: 900;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: #64748b;
  margin-bottom: 0.15rem;
}

.uk-deadline-panel__status--clock {
  margin-top: 0.35rem;
  text-align: center;
  font-size: 0.625rem;
  font-weight: 800;
  color: #b91c1c;
  text-transform: uppercase;
}

.uk-deadline-panel {
  border-radius: 0.85rem;
  border: 1px solid #e8ecf1;
  background: #fff;
  padding: 0.85rem 0.9rem 0.8rem;
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
}

.uk-deadline-deck--compact .uk-deadline-panel {
  padding: 0.45rem 0.4rem 0.4rem;
  border-radius: 0.5rem;
}

.uk-deadline-panel--live,
.uk-deadline-panel--warn {
  border-color: #fecaca;
  box-shadow:
    0 0 0 1px rgba(254, 202, 202, 0.5),
    0 8px 20px rgba(239, 68, 68, 0.08);
}

.uk-deadline-deck--compact .uk-deadline-panel--live,
.uk-deadline-deck--compact .uk-deadline-panel--warn {
  box-shadow: none;
}

.uk-deadline-panel__kicker {
  font-size: 0.625rem;
  font-weight: 900;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #dc2626;
}

.uk-deadline-deck--compact .uk-deadline-panel__kicker {
  font-size: 0.5rem;
  line-height: 1.25;
}

.uk-deadline-panel--success .uk-deadline-panel__kicker {
  color: #16a34a;
}

.uk-deadline-panel--locked .uk-deadline-panel__kicker,
.uk-deadline-panel--muted .uk-deadline-panel__kicker {
  color: #64748b;
}

.uk-deadline-panel__period {
  margin-top: 0.15rem;
  font-size: 0.75rem;
  font-weight: 700;
  color: #334155;
}

.uk-deadline-panel__date {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  margin-top: 0.55rem;
  padding: 0.3rem 0.55rem;
  border-radius: 999px;
  font-size: 0.6875rem;
  font-weight: 700;
  color: #475569;
  background: #f1f5f9;
  border: 1px solid #e2e8f0;
  max-width: 100%;
}

.uk-deadline-deck--compact .uk-deadline-panel__date {
  margin-top: 0.25rem;
  padding: 0.15rem 0.3rem;
  font-size: 0.5rem;
  max-width: 100%;
}

.uk-deadline-panel__date-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.uk-deadline-panel__status {
  margin-top: 0.45rem;
  font-size: 0.75rem;
  font-weight: 600;
  line-height: 1.4;
  color: #64748b;
}

.uk-deadline-panel__sealed {
  margin-top: 0.65rem;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  padding: 0.65rem 0.75rem;
  border-radius: 0.55rem;
  font-size: 0.6875rem;
  font-weight: 900;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #fff;
  background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%);
  box-shadow: 0 4px 12px rgba(22, 163, 74, 0.25);
}

.uk-deadline-deck--compact .uk-deadline-panel__sealed {
  margin-top: 0.3rem;
  padding: 0.35rem 0.25rem;
  font-size: 0.5rem;
  gap: 0.25rem;
}

.uk-deadline-panel__mini-link {
  display: block;
  margin-top: 0.25rem;
  font-size: 0.5625rem;
  font-weight: 800;
  color: #dc2626;
  text-decoration: none;
  text-align: center;
}

.uk-deadline-panel__mini-link:hover {
  text-decoration: underline;
}

.uk-deadline-panel__foot {
  margin-top: 0.65rem;
}

.uk-deadline-panel__cta {
  display: inline-flex;
  width: 100%;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  padding: 0.55rem 0.75rem;
  border-radius: 0.5rem;
  font-size: 0.75rem;
  font-weight: 800;
  text-decoration: none;
  color: #fff;
  transition: filter 0.15s;
}

.uk-deadline-panel__cta--hot {
  background: linear-gradient(135deg, #fb923c 0%, #ea580c 100%);
}

.uk-deadline-panel__cta--ok {
  background: linear-gradient(135deg, #22c55e 0%, #15803d 100%);
}

.uk-deadline-panel__cta--view {
  background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%);
}

.uk-deadline-panel__cta:hover {
  filter: brightness(1.05);
}

.uk-deadline-panel__muted {
  display: block;
  text-align: center;
  font-size: 0.75rem;
  font-weight: 700;
  color: #94a3b8;
}

.uk-deadline-deck__note {
  padding: 0.55rem 0.85rem 0.75rem;
  font-size: 0.625rem;
  font-weight: 600;
  color: #94a3b8;
  text-align: center;
  border-top: 1px solid #f1f5f9;
}
</style>