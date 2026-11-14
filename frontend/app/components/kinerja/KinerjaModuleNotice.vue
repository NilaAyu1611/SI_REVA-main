<template>
  <aside
    class="kinerja-module-notice"
    :class="`kinerja-module-notice--${scope}`"
    role="note"
  >
    <span class="kinerja-module-notice-badge">{{ copy.moduleBadge }}</span>
    <p class="kinerja-module-notice-text">
      {{ noticeText }}
    </p>
    <nav v-if="siblingLinks.length" class="kinerja-module-notice-links" aria-label="Modul terkait">
      <span class="kinerja-module-notice-links-label">Modul lain (terpisah):</span>
      <NuxtLink
        v-for="link in siblingLinks"
        :key="link.href"
        :to="link.href"
        class="kinerja-module-notice-link"
      >
        {{ link.label }}
      </NuxtLink>
    </nav>
  </aside>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import {
  rencanaAksiModuleCopy,
  rencanaAksiRoutes,
  sasaranStrategisModuleCopy,
  type KinerjaFeatureKey,
  type KinerjaModuleScope,
} from '@/constants/kinerjaModules'

const props = defineProps<{
  feature: KinerjaFeatureKey
  scope: KinerjaModuleScope
}>()

const route = useRoute()
const slug = computed(() => String(route.params.slug ?? ''))

const copy = computed(() =>
  props.feature === 'rencana-aksi'
    ? rencanaAksiModuleCopy(props.scope)
    : sasaranStrategisModuleCopy(props.scope),
)

const noticeText = computed(() => {
  if (props.feature === 'rencana-aksi') {
    if (props.scope === 'master') {
      return 'Halaman ini untuk referensi master (CRUD data induk). Perencanaan unit dan pemantauan capaian memakai menu terpisah.'
    }
    if (props.scope === 'perencanaan') {
      return 'Unit menyusun aktivitas rencana aksi per SK (simpan ke database). Verifikator melihat preview di Verifikasi usulan → Rencana aksi; Setuju/Tolak usulan RA akan mengikuti pola Sasaran Kegiatan setelah API usulan dihubungkan. Pemantauan capaian triwulan terpisah.'
    }
    return 'Halaman pemantauan — mencatat progres/capaian, bukan mengubah master rencana aksi.'
  }
  if (props.scope === 'master') {
    return 'Master sasaran strategis (referensi Renstra). Perencanaan dan pemantauan ada di menu masing-masing.'
  }
  if (props.scope === 'perencanaan') {
    return 'Perencanaan sasaran strategis — terpisah dari master referensi dan pemantauan.'
  }
  return 'Pemantauan sasaran strategis — terpisah dari master dan perencanaan.'
})

const siblingLinks = computed(() => {
  const s = slug.value
  if (!s || props.feature !== 'rencana-aksi') return []
  const scopes: KinerjaModuleScope[] = ['master', 'perencanaan', 'pemantauan']
  return scopes
    .filter((sc) => sc !== props.scope)
    .map((sc) => {
      const c = rencanaAksiModuleCopy(sc)
      return {
        label: c.moduleBadge,
        href: rencanaAksiRoutes(s, sc).list,
      }
    })
})
</script>

<style scoped>
.kinerja-module-notice {
  padding: 0.75rem 1rem;
  border-radius: 0.5rem;
  border: 1px solid var(--sv-brand-100, #cbdeec);
  background: var(--sv-brand-50, #f3f8fc);
}

.kinerja-module-notice--perencanaan {
  border-color: #bfdbfe;
  background: linear-gradient(90deg, #eff6ff 0%, #f8fafc 100%);
}

.kinerja-module-notice--pemantauan {
  border-color: #bbf7d0;
  background: linear-gradient(90deg, #f0fdf4 0%, #f8fafc 100%);
}

.kinerja-module-notice-badge {
  display: inline-block;
  font-size: 0.625rem;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--sv-brand-800, #1d5691);
  background: #fff;
  border: 1px solid var(--sv-brand-100, #cbdeec);
  padding: 0.15rem 0.45rem;
  border-radius: 0.25rem;
}

.kinerja-module-notice-text {
  margin: 0.5rem 0 0;
  font-size: 0.75rem;
  line-height: 1.45;
  color: #475569;
}

.kinerja-module-notice-links {
  margin-top: 0.5rem;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem 0.65rem;
  font-size: 0.6875rem;
}

.kinerja-module-notice-links-label {
  font-weight: 700;
  color: #64748b;
}

.kinerja-module-notice-link {
  font-weight: 600;
  color: var(--sv-brand-700, #2c78c8);
}

.kinerja-module-notice-link:hover {
  color: var(--sv-brand-900, #164a7a);
  text-decoration: underline;
}
</style>
