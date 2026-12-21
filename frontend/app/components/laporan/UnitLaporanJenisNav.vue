<template>
  <nav class="ul-lap-jenis" aria-label="Jenis laporan kinerja">
    <div class="ul-lap-jenis__tabs">
      <span
        v-if="active === 'triwulan'"
        class="ul-lap-jenis__tab ul-lap-jenis__tab--active"
      >
        Triwulan I–III
      </span>
      <NuxtLink
        v-else
        :to="triwulanHref"
        class="ul-lap-jenis__tab"
      >
        Triwulan I–III
      </NuxtLink>

      <span
        v-if="active === 'tahunan'"
        class="ul-lap-jenis__tab ul-lap-jenis__tab--active"
      >
        Laporan tahunan
      </span>
      <NuxtLink
        v-else
        :to="tahunanHref"
        class="ul-lap-jenis__tab"
      >
        Laporan tahunan
      </NuxtLink>
    </div>
    <p class="ul-lap-jenis__note">
      <template v-if="active === 'triwulan'">
        Halaman ini untuk triwulan I, II, dan III. Capaian triwulan IV disusun melalui
        <NuxtLink :to="tahunanHref" class="ul-lap-jenis__inline">laporan kinerja tahunan</NuxtLink>.
      </template>
      <template v-else>
        Laporan tahunan memuat capaian triwulan IV. Laporan triwulan I–III ada di
        <NuxtLink :to="triwulanHref" class="ul-lap-jenis__inline">menu triwulan</NuxtLink>.
      </template>
    </p>
  </nav>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthUser } from '@/composables/useAuthUser'
import { resolveRoleSlug } from '@/utils/roles'

defineProps<{
  active: 'triwulan' | 'tahunan'
}>()

const route = useRoute()
const { role } = useAuthUser()

const roleSlug = computed(() => {
  const fromRoute = String(route.params.slug ?? '').trim()
  if (fromRoute) return fromRoute
  return resolveRoleSlug({ role_kode: role.value })
})

const triwulanHref = computed(() => `/${roleSlug.value}/laporan/kinerja-triwulan`)
const tahunanHref = computed(() => `/${roleSlug.value}/laporan/kinerja-tahunan`)
</script>

<style scoped>
.ul-lap-jenis {
  margin-bottom: 1.15rem;
  padding: 0.85rem 1rem;
  border-radius: 0.85rem;
  border: 1px solid #dbe4ef;
  background: #fff;
  box-shadow: 0 1px 2px rgb(15 23 42 / 0.04);
}

.ul-lap-jenis__tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
}

.ul-lap-jenis__tab {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 2.35rem;
  padding: 0.4rem 1.05rem;
  border-radius: 0.55rem;
  border: 1px solid #cfe0f2;
  background: #f8fafc;
  font-size: 0.8125rem;
  font-weight: 700;
  color: #475569;
  text-decoration: none;
  transition: background 0.12s ease, border-color 0.12s ease, color 0.12s ease;
}

.ul-lap-jenis__tab:hover {
  border-color: #93c5fd;
  color: #1e4f83;
  background: #f0f7ff;
}

.ul-lap-jenis__tab--active {
  color: #fff;
  border-color: #17406b;
  background: linear-gradient(180deg, #2f6db0 0%, #1e4f83 100%);
  box-shadow: 0 1px 3px rgb(30 79 131 / 0.3);
  cursor: default;
}

.ul-lap-jenis__note {
  margin: 0.65rem 0 0;
  font-size: 0.8125rem;
  line-height: 1.5;
  color: #64748b;
}

.ul-lap-jenis__inline {
  font-weight: 700;
  color: #1e4f83;
  text-decoration: none;
}

.ul-lap-jenis__inline:hover {
  text-decoration: underline;
}
</style>