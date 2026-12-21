<template>
  <section class="unit-laporan-org">
    <div v-if="scopeHint" class="unit-laporan-org__scope">
      <span class="unit-laporan-org__scope-icon" aria-hidden="true">
        <IconUsersGroup :size="18" />
      </span>
      <div class="unit-laporan-org__scope-body">
        <p class="unit-laporan-org__scope-text">{{ scopeHint }}</p>
        <p class="unit-laporan-org__scope-meta">
          Tahun {{ tahun }} · waktu laporan mengikuti server (WIB) · {{ clockWib }}
        </p>
      </div>
    </div>

    <div class="laporan-org-browse-shell">
      <LaporanKinerjaOrgBrowseToolbar
        v-model:search="search"
        v-model:unit-filter="unitFilter"
        v-model:fill-filter="fillFilter"
        :tahun="tahun"
        :year-options="yearOptions"
        :unit-options="unitOptions"
        :stats="stats"
        :unit-count-label="unitCountLabel"
        report-count-label="Laporan tersimpan"
        search-placeholder="Cari unit kerja…"
        @update:tahun="onTahunChange"
        @expand-all="expandAllUnits"
        @collapse-all="collapseAllUnits"
      />

      <div v-if="showEmptyState" class="unit-laporan-org__empty-state laporan-org-browse-empty">
        <p>{{ emptyMessage }}</p>
      </div>

      <LaporanKinerjaOrgUnitCards
        v-else
      :groups="filteredGroups"
      :open-units="openUnits"
      :show-kelompok-headers="showKelompokHeaders"
      :unit-summary="tahunanUnitSummary"
      :unit-summary-variant="tahunanUnitSummaryVariant"
      @update:open-units="openUnits = $event"
    >
      <template #unit="{ unit }">
        <table class="laporan-org-unit-card__row-table" :aria-label="`Laporan tahunan ${unit.unitKerja}`">
          <tbody>
            <tr>
              <th scope="row">Status</th>
              <td>
                <span
                  class="unit-laporan-org-badge"
                  :class="[statusBadgeClass(unit), !unit.hasReport && 'unit-laporan-org-badge--no-report']"
                >
                  {{ unit.statusLabel }}
                </span>
              </td>
            </tr>
            <tr>
              <th scope="row">Disimpan</th>
              <td>
                <time v-if="unit.hasReport && unit.savedAt" :datetime="unit.savedAt">
                  {{ formatSavedAt(unit.savedAt) }}
                </time>
                <span v-else>—</span>
              </td>
            </tr>
            <tr>
              <th scope="row">Aksi</th>
              <td>
                <NuxtLink
                  v-if="unit.hasReport && unit.laporanId != null"
                  :to="previewHref(unit.laporanId)"
                  class="unit-laporan-org__btn-view"
                >
                  <IconEye :size="16" stroke-width="2" aria-hidden="true" />
                  Lihat laporan
                </NuxtLink>
                <span v-else class="unit-laporan-org-table__act-empty">Belum ada laporan</span>
              </td>
            </tr>
          </tbody>
        </table>
      </template>
      </LaporanKinerjaOrgUnitCards>
    </div>

    <aside
      v-if="showTahunanKeterangan"
      class="unit-laporan-org__keterangan-standalone"
      aria-label="Keterangan laporan tahunan"
    >
      <IconInfoCircle :size="18" stroke-width="2" class="unit-laporan-org__keterangan-icon" aria-hidden="true" />
      <div class="unit-laporan-org__keterangan-text">
        <p class="unit-laporan-org__keterangan-title">Keterangan</p>
        <ul class="unit-laporan-org__keterangan-list">
          <li>
            <strong class="unit-laporan-org__keterangan-act">Lihat</strong>
            — membuka laporan yang telah disimpan.
          </li>
          <li>
            <strong class="unit-laporan-org__keterangan-empty">Belum Ada Laporan</strong>
            — unit kerja belum menyampaikan laporan pada tahun tersebut.
          </li>
        </ul>
      </div>
    </aside>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { IconEye, IconInfoCircle, IconUsersGroup } from '@tabler/icons-vue'
import LaporanKinerjaOrgBrowseToolbar from '@/components/laporan/LaporanKinerjaOrgBrowseToolbar.vue'
import LaporanKinerjaOrgUnitCards from '@/components/laporan/LaporanKinerjaOrgUnitCards.vue'
import { APP_TIMEZONE, formatAppDateTime } from '@/utils/appTime'
import {
  buildKelompokTahunanDirectory,
  filterKelompokBySearch,
  type LaporanOrgBrowseKelompokScope,
  type LaporanOrgTahunanUnitRow,
  type TahunanHeaderLike,
} from '@/utils/laporanKinerjaOrgBrowse'
import {
  isLaporanOrgBrowseMode,
  resolveLaporanKinerjaBrowseMode,
  resolveLaporanBrowseUnitOptions,
} from '@/utils/laporanKinerjaBrowse'
import { resolveDashboardKelompokScope } from '@/utils/dashboardKelompokScope'
import {
  collectUnitNamesFromTahunanGroups,
  filterTahunanGroupsByUnitStatus,
  type LaporanOrgFillFilter,
} from '@/utils/laporanOrgBrowseFilters'
import { useAuthUser } from '~/composables/useAuthUser'

const props = withDefaults(
  defineProps<{
    tahun: number
    routeSlug: string
    headers: TahunanHeaderLike[]
    units: unknown
    loading?: boolean
    kelompokScope?: LaporanOrgBrowseKelompokScope | null
    scopeUnitNames?: string[]
    yearOptions?: (number | string)[]
  }>(),
  { yearOptions: () => [] },
)

const emit = defineEmits<{ 'update:tahun': [number] }>()

const { authUser, role } = useAuthUser()
const search = ref('')
const unitFilter = ref('')
const fillFilter = ref<LaporanOrgFillFilter>('all')
const openUnits = ref<Set<string>>(new Set())

const clockWib = ref('')
let clockTimer: ReturnType<typeof setInterval> | undefined

function tickClock() {
  clockWib.value = new Intl.DateTimeFormat('id-ID', {
    timeZone: APP_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(new Date())
}

onMounted(() => {
  tickClock()
  clockTimer = setInterval(tickClock, 1000)
})

onUnmounted(() => {
  if (clockTimer) clearInterval(clockTimer)
})

const browseMode = computed(() => resolveLaporanKinerjaBrowseMode(authUser.value, role.value))
const includeAllMasterUnits = computed(() => browseMode.value === 'lan')
const kelompokRootId = computed(
  () => resolveDashboardKelompokScope(authUser.value, role.value).unitKerjaId,
)

const groups = computed(() =>
  buildKelompokTahunanDirectory(
    props.headers,
    props.tahun,
    props.units,
    props.kelompokScope ?? null,
    props.scopeUnitNames?.length ? props.scopeUnitNames : null,
    includeAllMasterUnits.value,
  ),
)

const kelompokOptions = computed(() => {
  const names = groups.value.map((g) => g.kelompokName).filter(Boolean)
  return [...new Set(names)].sort((a, b) => a.localeCompare(b, 'id'))
})

const unitOptions = computed(() => {
  const fromMaster = resolveLaporanBrowseUnitOptions(
    browseMode.value,
    props.units,
    kelompokRootId.value,
  )
  if (fromMaster.length) return fromMaster
  return collectUnitNamesFromTahunanGroups(groups.value)
})

const showKelompokHeaders = computed(() => kelompokOptions.value.length > 1)

const filteredGroups = computed(() => {
  const list = filterKelompokBySearch(groups.value, search.value)
  return filterTahunanGroupsByUnitStatus(list, {
    unitFilter: unitFilter.value,
    statusFilter: fillFilter.value,
  })
})

const stats = computed(() => {
  let unitCount = 0
  let reportCount = 0
  for (const g of filteredGroups.value) {
    unitCount += g.units.length
    reportCount += g.units.filter((u) => u.hasReport).length
  }
  return { unitCount, reportCount }
})

const showEmptyState = computed(() => {
  if (props.loading) return false
  if (filteredGroups.value.some((g) => g.units.length > 0)) return false
  return true
})

const showTahunanKeterangan = computed(
  () => !props.loading && filteredGroups.value.some((g) => g.units.length > 0),
)

const unitCountLabel = computed(() => {
  if (browseMode.value === 'lan') return 'Unit kerja (seluruh LAN)'
  if (browseMode.value === 'kelompok') return 'Unit dalam kelompok'
  return 'Unit dalam cakupan'
})

const scopeHint = computed(() => {
  if (browseMode.value === 'lan') {
    return 'Semua unit kerja LAN'
  }
  if (isLaporanOrgBrowseMode(browseMode.value)) {
    const fromKelompok = props.kelompokScope?.kelompokName?.trim()
    if (fromKelompok) return fromKelompok
    const scope = resolveDashboardKelompokScope(authUser.value, role.value)
    if (scope.unitLabel) return scope.unitLabel
  }
  return ''
})

const emptyMessage = computed(() => {
  if (search.value.trim() || unitFilter.value || fillFilter.value !== 'all') {
    return 'Tidak ada unit kerja yang cocok dengan filter.'
  }
  return `Belum ada data laporan tahunan untuk tahun ${props.tahun}.`
})

function onTahunChange(y: number) {
  emit('update:tahun', y)
}

function tahunanUnitSummary(unit: LaporanOrgTahunanUnitRow) {
  if (!unit.hasReport) return 'Belum ada laporan'
  const label = String(unit.statusLabel || '').trim()
  return /tersimpan|draft|simpan/i.test(label) ? 'Tersimpan' : label || 'Tersimpan'
}

function tahunanUnitSummaryVariant(unit: LaporanOrgTahunanUnitRow) {
  return unit.hasReport ? ('ok' as const) : ('muted' as const)
}

function expandAllUnits() {
  const next = new Set<string>()
  for (const g of filteredGroups.value) {
    for (const u of g.units) next.add(u.unitKerja)
  }
  openUnits.value = next
}

function collapseAllUnits() {
  openUnits.value = new Set()
}

function formatSavedAt(iso: string) {
  return formatAppDateTime(iso)
}

function previewHref(id: number) {
  return `/${props.routeSlug}/laporan/kinerja-tahunan/preview?id=${id}`
}

function statusBadgeClass(row: LaporanOrgTahunanUnitRow) {
  if (!row.hasReport) return 'unit-laporan-org-badge--muted'
  return 'unit-laporan-org-badge--ok'
}
</script>

<style src="@/assets/css/unit-laporan.css"></style>
<style scoped>
.laporan-org-browse-shell {
  border: 1px solid #e2e8f0;
  border-radius: 0.625rem;
  overflow: hidden;
  background: #fff;
  min-width: 0;
}
.laporan-org-browse-empty {
  padding: 1.25rem;
  margin: 0;
  background: #f8fafc;
}
</style>