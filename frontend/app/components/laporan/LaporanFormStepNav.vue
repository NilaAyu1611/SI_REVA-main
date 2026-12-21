<template>
  <nav class="lap-form-steps print:hidden" aria-label="Lompat ke bagian formulir">
    <div class="lap-form-steps__card">
      <p class="lap-form-steps__intro">
        Akses cepat ke setiap bagian laporan.
      </p>
      <ol class="lap-form-steps__list">
        <li
          v-for="(step, index) in steps"
          :key="step.id"
          class="lap-form-steps__item"
        >
          <a
            :href="`#${step.id}`"
            class="lap-form-steps__link"
            :class="{ 'lap-form-steps__link--active': activeIndex === index }"
            :aria-current="activeIndex === index ? 'step' : undefined"
            @click="onStepClick(index, step.id)"
          >
            <span class="lap-form-steps__badge" aria-hidden="true">
              <span class="lap-form-steps__num">{{ formatNum(step.num) }}</span>
            </span>
            <span class="lap-form-steps__label">{{ step.label }}</span>
          </a>
          <span
            v-if="index < steps.length - 1"
            class="lap-form-steps__connector"
            aria-hidden="true"
          />
        </li>
      </ol>
    </div>
  </nav>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'

export type LaporanFormStep = {
  id: string
  num: string | number
  label: string
}

const props = defineProps<{
  steps: readonly LaporanFormStep[]
}>()

const activeId = ref(props.steps[0]?.id ?? '')
/** Setelah klik, jangan timpa dengan scroll sampai pengguna scroll cukup jauh. */
const clickLockUntil = ref(0)

const activeIndex = computed(() => {
  const i = props.steps.findIndex((s) => s.id === activeId.value)
  return i >= 0 ? i : 0
})

function formatNum(num: string | number) {
  return String(num)
}

function onStepClick(index: number, id: string) {
  activeId.value = id
  clickLockUntil.value = Date.now() + 800
}

function resolveActiveStepFromScroll() {
  if (!props.steps.length) return
  if (Date.now() < clickLockUntil.value) return

  const viewportMarker = window.scrollY + Math.min(window.innerHeight * 0.28, 220)

  let current = props.steps[0]!.id
  for (const step of props.steps) {
    const el = document.getElementById(step.id)
    if (!el) continue
    const top = el.getBoundingClientRect().top + window.scrollY
    if (top <= viewportMarker) current = step.id
  }

  activeId.value = current
}

let scrollScheduled = false
function scheduleScrollUpdate() {
  if (scrollScheduled) return
  scrollScheduled = true
  requestAnimationFrame(() => {
    scrollScheduled = false
    resolveActiveStepFromScroll()
  })
}

onMounted(() => {
  window.addEventListener('scroll', scheduleScrollUpdate, { passive: true })
  window.addEventListener('resize', scheduleScrollUpdate, { passive: true })
  requestAnimationFrame(() => {
    resolveActiveStepFromScroll()
    setTimeout(resolveActiveStepFromScroll, 150)
  })
})

onUnmounted(() => {
  window.removeEventListener('scroll', scheduleScrollUpdate)
  window.removeEventListener('resize', scheduleScrollUpdate)
})

watch(
  () => props.steps.map((s) => s.id).join('|'),
  () => {
    activeId.value = props.steps[0]?.id ?? ''
    scheduleScrollUpdate()
  },
)
</script>

<style scoped>
.lap-form-steps {
  margin-bottom: 1rem;
}

.lap-form-steps__card {
  padding: 0.75rem 1rem 0.9rem;
  border-radius: 0.85rem;
  border: 1px solid #dbe4ef;
  background: linear-gradient(180deg, #fff 0%, #f8fafc 100%);
  box-shadow: 0 1px 2px rgb(15 23 42 / 0.05);
}

.lap-form-steps__intro {
  margin: 0 0 0.65rem;
  font-size: 0.6875rem;
  line-height: 1.4;
  color: #94a3b8;
  text-align: center;
}

.lap-form-steps__list {
  display: flex;
  align-items: flex-start;
  gap: 0;
  margin: 0;
  padding: 0;
  list-style: none;
  overflow-x: auto;
  scrollbar-width: thin;
  -webkit-overflow-scrolling: touch;
}

.lap-form-steps__item {
  position: relative;
  display: flex;
  align-items: flex-start;
  flex: 1 1 0;
  min-width: 4.5rem;
  z-index: 1;
}

.lap-form-steps__link {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.4rem;
  width: 100%;
  padding: 0.2rem 0.3rem;
  text-decoration: none;
  border-radius: 0.55rem;
  transition: background 0.15s ease;
}

.lap-form-steps__link:hover {
  background: rgb(30 79 131 / 0.06);
}

.lap-form-steps__link:focus-visible {
  outline: 2px solid #2f6db0;
  outline-offset: 2px;
}

.lap-form-steps__badge {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  border-radius: 999px;
  background: #fff;
  border: 2px solid #e2e8f0;
  transition:
    border-color 0.2s ease,
    background 0.2s ease,
    box-shadow 0.2s ease;
}

.lap-form-steps__num {
  font-size: 0.75rem;
  font-weight: 800;
  color: #94a3b8;
  line-height: 1;
}

.lap-form-steps__label {
  display: block;
  max-width: 5.25rem;
  font-size: 0.6875rem;
  font-weight: 700;
  line-height: 1.25;
  text-align: center;
  color: #94a3b8;
}

/* Hanya langkah yang sedang ditampilkan / diklik */
.lap-form-steps__link--active {
  background: rgb(30 79 131 / 0.07);
}

.lap-form-steps__link--active .lap-form-steps__badge {
  border-color: #1e4f83;
  background: linear-gradient(145deg, #3b7cc4 0%, #1e4f83 100%);
  box-shadow: 0 2px 6px rgb(30 79 131 / 0.28);
}

.lap-form-steps__link--active .lap-form-steps__num {
  color: #fff;
}

.lap-form-steps__link--active .lap-form-steps__label {
  color: #1e4f83;
  font-weight: 800;
}

.lap-form-steps__connector {
  position: absolute;
  top: 1rem;
  left: calc(50% + 1.05rem);
  right: calc(-50% + 1.05rem);
  height: 2px;
  border-radius: 1px;
  background: #e8eef5;
  pointer-events: none;
  z-index: 0;
}

@media (max-width: 720px) {
  .lap-form-steps__item {
    min-width: 3.6rem;
  }

  .lap-form-steps__badge {
    width: 1.75rem;
    height: 1.75rem;
  }

  .lap-form-steps__label {
    font-size: 0.625rem;
  }

  .lap-form-steps__connector {
    top: 0.88rem;
  }
}
</style>