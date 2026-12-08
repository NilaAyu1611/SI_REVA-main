<template>
  <nav
    class="km-nav"
    :aria-label="
      mode === 'verifikasi-laporan'
        ? 'Verifikasi laporan capaian'
        : mode === 'verifikasi'
          ? 'Verifikasi usulan perencanaan'
          : mode === 'perencanaan'
            ? 'Modul perencanaan'
            : 'Modul pemantauan'
    "
  >
    <p v-if="mode === 'pemantauan'" class="km-nav__title">Pemantauan kinerja</p>
    <ul class="km-nav__list">
      <li v-for="item in items" :key="item.key">
        <NuxtLink
          :to="item.href"
          class="km-nav__link"
          :class="{ 'km-nav__link--active': active === item.key }"
        >
          <span class="km-nav__label">{{ item.label }}</span>
          <span v-if="mode === 'pemantauan' && item.hint" class="km-nav__hint">{{ item.hint }}</span>
        </NuxtLink>
      </li>
    </ul>
  </nav>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import {
  kinerjaModuleNavItems,
  type KinerjaNavKey,
  type KinerjaNavMode,
} from '@/constants/kinerjaModuleNav'

const props = defineProps<{
  mode: KinerjaNavMode
  active: KinerjaNavKey
  /** Batasi tab (mis. unit eselon II: kegiatan + rencana aksi). */
  includeKeys?: KinerjaNavKey[]
}>()

const route = useRoute()
const slug = computed(() => String(route.params.slug ?? ''))
const items = computed(() => {
  const all = kinerjaModuleNavItems(props.mode, slug.value)
  if (!props.includeKeys?.length) return all
  const allow = new Set(props.includeKeys)
  return all.filter((i) => allow.has(i.key))
})
</script>

<style scoped>
.km-nav {
  border: 1px solid var(--sv-brand-100, #cbdeec);
  background: var(--sv-brand-50, #f3f8fc);
  border-radius: 0.75rem;
  padding: 0.85rem 1rem;
}

.km-nav__title {
  font-size: 0.6875rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--sv-brand-800, #1d5691);
  margin-bottom: 0.65rem;
}

.km-nav__list {
  display: grid;
  grid-template-columns: 1fr;
  gap: 0.4rem;
  list-style: none;
  margin: 0;
  padding: 0;
}

@media (min-width: 768px) {
  .km-nav__list {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (min-width: 1280px) {
  .km-nav__list {
    grid-template-columns: repeat(4, 1fr);
  }
}

.km-nav__link {
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
  padding: 0.55rem 0.65rem;
  border-radius: 0.5rem;
  border: 1px solid transparent;
  text-decoration: none;
  background: #fff;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.km-nav__link:hover {
  border-color: var(--sv-brand-100, #cbdeec);
  box-shadow: 0 2px 8px rgba(44, 120, 200, 0.08);
}

.km-nav__link--active {
  border-color: var(--sv-brand-700, #2c78c8);
  box-shadow: 0 0 0 1px var(--sv-brand-700, #2c78c8);
}

.km-nav__label-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem;
}

.km-nav__label {
  font-size: 0.8125rem;
  font-weight: 700;
  color: #0f172a;
}

.km-nav__badge {
  font-size: 0.5625rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  padding: 0.12rem 0.35rem;
  border-radius: 999px;
}

.km-nav__badge--active {
  background: #ecfdf5;
  color: #047857;
}

.km-nav__badge--preview {
  background: #f1f5f9;
  color: #64748b;
}

.km-nav__hint {
  font-size: 0.625rem;
  color: #64748b;
  line-height: 1.3;
}

.km-nav__link--active .km-nav__label {
  color: var(--sv-brand-900, #164a7a);
}
</style>
