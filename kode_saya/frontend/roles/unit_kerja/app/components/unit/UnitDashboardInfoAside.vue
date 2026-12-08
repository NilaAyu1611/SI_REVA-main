<template>
  <aside class="uk-dash-aside">
    <header class="uk-dash-aside__head">
      <IconInfoCircle :size="18" stroke-width="2.2" />
      <h2 class="uk-dash-aside__title">Informasi pemantauan</h2>
    </header>

    <div class="uk-dash-aside__sesi">
      <p class="uk-dash-aside__sesi-label">Sesi aktif</p>
      <p class="uk-dash-aside__sesi-value">Triwulan {{ sesiAktif }}</p>
      <p class="uk-dash-aside__sesi-sub">Tahun laporan {{ tahun }}</p>
    </div>

    <ul class="uk-dash-aside__links">
      <li v-for="item in menuItems" :key="item.to">
        <NuxtLink :to="item.to" class="uk-dash-aside__link">
          <component :is="item.icon" :size="16" stroke-width="2.2" />
          <span>{{ item.label }}</span>
        </NuxtLink>
      </li>
    </ul>

    <p class="uk-dash-aside__hint">
      Isi laporan sesuai jendela pengisian di kalender. Setelah ditutup, hanya revisi verifikator yang
      membuka kembali.
    </p>
  </aside>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { IconActivity, IconInfoCircle, IconTarget, IconChartPie } from '@tabler/icons-vue'
import { useAuthUser } from '~/composables/useAuthUser'
import { resolveUnitKinerjaScope } from '@/utils/unitKinerjaScope'
import { activeTriwulanForDate } from '@/utils/unitPemantauanTriwulan'
import { SIDEBAR_MENU_ROUTES } from '@/constants/sidebarMenuRoutes'

const props = defineProps<{
  tahun: number
  slugBase: string
}>()

const { authUser } = useAuthUser()

const sesiAktif = computed(() => activeTriwulanForDate(new Date(), props.tahun))

const menuItems = computed(() => {
  const base = props.slugBase.replace(/\/$/, '')
  const scope = resolveUnitKinerjaScope(authUser.value)
  const keys = scope.pemantauanKeys
  const items: { label: string; to: string; icon: typeof IconTarget }[] = []
  if (keys.includes('strategis')) {
    items.push({
      label: 'Pemantauan SS',
      to: `${base}${SIDEBAR_MENU_ROUTES.pemantauanSasaranStrategis}`,
      icon: IconTarget,
    })
  }
  if (keys.includes('program')) {
    items.push({
      label: 'Pemantauan SP',
      to: `${base}${SIDEBAR_MENU_ROUTES.pemantauanSasaranProgram}`,
      icon: IconChartPie,
    })
  }
  if (keys.includes('kegiatan')) {
    items.push({
      label: 'Pemantauan SK',
      to: `${base}${SIDEBAR_MENU_ROUTES.pemantauanSasaranKegiatan}`,
      icon: IconActivity,
    })
  }
  if (!items.length) {
    items.push({
      label: 'Pemantauan SK',
      to: `${base}${SIDEBAR_MENU_ROUTES.pemantauanSasaranKegiatan}`,
      icon: IconActivity,
    })
  }
  return items
})
</script>

<style scoped>
.uk-dash-aside {
  height: 100%;
  border-radius: 0.75rem;
  border: 1px solid #e2e8f0;
  background: #fff;
  padding: 0.85rem 0.9rem;
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
}

.uk-dash-aside__head {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  color: #1e40af;
}

.uk-dash-aside__title {
  font-size: 0.8125rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: #0f172a;
}

.uk-dash-aside__sesi {
  margin-top: 0.75rem;
  padding: 0.65rem 0.7rem;
  border-radius: 0.55rem;
  background: linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%);
  border: 1px solid #bfdbfe;
}

.uk-dash-aside__sesi-label {
  font-size: 0.625rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: #1d4ed8;
}

.uk-dash-aside__sesi-value {
  margin-top: 0.15rem;
  font-size: 1.125rem;
  font-weight: 900;
  color: #0f172a;
}

.uk-dash-aside__sesi-sub {
  margin-top: 0.1rem;
  font-size: 0.6875rem;
  font-weight: 600;
  color: #475569;
}

.uk-dash-aside__links {
  margin-top: 0.75rem;
  list-style: none;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.uk-dash-aside__link {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.45rem 0.5rem;
  border-radius: 0.45rem;
  font-size: 0.75rem;
  font-weight: 700;
  color: #334155;
  text-decoration: none;
  border: 1px solid #f1f5f9;
  background: #fafafa;
  transition: background 0.15s, border-color 0.15s;
}

.uk-dash-aside__link:hover {
  background: #f1f5f9;
  border-color: #e2e8f0;
}

.uk-dash-aside__hint {
  margin-top: 0.75rem;
  font-size: 0.625rem;
  font-weight: 600;
  line-height: 1.45;
  color: #94a3b8;
}
</style>