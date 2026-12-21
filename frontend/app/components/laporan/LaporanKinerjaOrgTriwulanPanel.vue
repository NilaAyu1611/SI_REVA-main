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
        report-count-label="Laporan TW tersimpan"
        search-placeholder="Cari kode, unit, atau indikator…"
        :tw-range="twRange"
        :tw-period-options="twPeriodOptions"
        @update:tahun="onTahunChange"
        @update:tw-range="twRange = $event"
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
      :unit-summary="triwulanUnitSummary"
      :unit-summary-variant="triwulanUnitSummaryVariant"
      @update:open-units="openUnits = $event"
    >
      <template #unit="{ unit }">
        <div v-if="isAllTriwulanView" class="laporan-org-unit-card__tw-grid">
          <div
            v-for="cell in allPeriodCellsForUnit(unit)"
            :key="cell.tw"
            class="unit-laporan-org-tw-slot"
            :class="{ 'unit-laporan-org-tw-slot--saved': cell.hasReport }"
          >
            <p class="unit-laporan-org-tw-slot__tw-label">Triwulan {{ cell.tw }}</p>
            <template v-if="cell.hasReport && cell.laporanId != null">
              <NuxtLink :to="previewHref(cell.laporanId)" class="unit-laporan-org-tw-slot__btn">
                <IconEye :size="16" stroke-width="2" aria-hidden="true" />
                Lihat
              </NuxtLink>
              <p v-if="cell.savedAt" class="unit-laporan-org-tw-slot__saved">
                Disimpan:
                <time :datetime="cell.savedAt">{{ formatSavedAtDisimpan(cell.savedAt) }}</time>
              </p>
              <p v-else class="unit-laporan-org-tw-slot__saved">Disimpan: —</p>
            </template>
            <span v-else class="unit-laporan-org-tw-slot__empty-badge">
              <IconEyeOff :size="15" stroke-width="2" aria-hidden="true" />
              Belum Ada Laporan
            </span>
          </div>
        </div>
        <table v-else class="laporan-org-unit-card__row-table" :aria-label="`Laporan ${unit.unitKerja}`">
          <thead>
            <tr>
              <th>Triwulan</th>
              <th>Status</th>
              <th>Disimpan</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="cell in cellsForUnit(unit)" :key="cell.tw">
              <td>Triwulan {{ cell.tw }}</td>
              <td>
                <span
                  class="unit-laporan-org-badge"
                  :class="[statusBadgeClass(cell), !cell.hasReport && 'unit-laporan-org-badge--no-report']"
                >
                  {{ cell.statusLabel }}
                </span>
              </td>
              <td>
                <time v-if="cell.hasReport && cell.savedAt" :datetime="cell.savedAt">
                  {{ formatSavedAt(cell.savedAt) }}
                </time>
                <span v-else>—</span>
              </td>
              <td>
                <NuxtLink
                  v-if="cell.hasReport && cell.laporanId != null"
                  :to="previewHref(cell.laporanId)"
                  class="unit-laporan-org__btn-view"
                >
                  <IconEye :size="16" stroke-width="2" aria-hidden="true" />
                  Lihat
                </NuxtLink>
                <span v-else>—</span>
              </td>
            </tr>
          </tbody>
        </table>
      </template>
      </LaporanKinerjaOrgUnitCards>
    </div>

    <aside
      v-if="showTriwulanKeterangan"
      class="unit-laporan-org__keterangan-standalone"
      aria-label="Keterangan laporan triwulan"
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
            — unit kerja belum menyampaikan laporan pada triwulan tersebut.
          </li>
        </ul>
      </div>
    </aside>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { IconEye, IconEyeOff, IconInfoCircle, IconUsersGroup } from '@tabler/icons-vue'
import LaporanKinerjaOrgBrowseToolbar from '@/components/laporan/LaporanKinerjaOrgBrowseToolbar.vue'
import LaporanKinerjaOrgUnitCards from '@/components/laporan/LaporanKinerjaOrgUnitCards.vue'
import { LAPORAN_KINERJA_TW_TRIWULAN } from '@/utils/laporanTriwulanIndexSlots'
import type { LaporanTriwulan } from '@/utils/kinerjaIntegrationStore'
import { APP_TIMEZONE, formatAppDateTime } from '@/utils/appTime'
import {
  buildKelompokTriwulanDirectory,
  filterKelompokBySearch,
  type LaporanOrgBrowseKelompokScope,
  type LaporanOrgKelompokTriwulan,
  type LaporanOrgTriwulanUnitRow,
  type LaporanOrgTwCell,
  type LaporanTriwulanHeaderRecord,
} from '@/utils/laporanKinerjaOrgBrowse'
import {
  isLaporanOrgBrowseMode,
  resolveLaporanKinerjaBrowseMode,
  resolveLaporanBrowseUnitOptions,
} from '@/utils/laporanKinerjaBrowse'
import { resolveDashboardKelompokScope } from '@/utils/dashboardKelompokScope'
import {
  collectUnitNamesFromTriwulanGroups,
  filterTriwulanGroupsByUnitStatus,
  type LaporanOrgFillFilter,
} from '@/utils/laporanOrgBrowseFilters'
import { useAuthUser } from '~/composables/useAuthUser'

const props = withDefaults(
  defineProps<{
    tahun: number
    routeSlug: string
    records: LaporanTriwulanHeaderRecord[]
    units: unknown
    loading?: boolean
    kelompokScope?: LaporanOrgBrowseKelompokScope | null
    /** Unit dalam cakupan dashboard (pimpinan) — tampilkan meski belum ada laporan. */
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
const twRange = ref<'1' | '2' | '3' | 'all'>('all')

const twPeriodOptions = [
  { label: 'TW I', value: '1' as const },
  { label: 'TW II', value: '2' as const },
  { label: 'TW III', value: '3' as const },
  { label: 'Semua triwulan', value: 'all' as const },
]

const isAllTriwulanView = computed(() => twRange.value === 'all')

const showTriwulanKeterangan = computed(
  () => isAllTriwulanView.value && filteredGroups.value.some((g) => g.units.length > 0),
)

const visibleTwOrder = computed((): LaporanTriwulan[] => {
  if (twRange.value === 'all') return [...LAPORAN_KINERJA_TW_TRIWULAN]
  const map: Record<'1' | '2' | '3', LaporanTriwulan> = { '1': 'I', '2': 'II', '3': 'III' }
  return [map[twRange.value]]
})

const clockWib = ref('')
let clockTimer: ReturnType<typeof setInterval> | undefined

function tickClock() {
  clockWib.value = formatAppDateTime(new Date())
}

onMounted(() => {
  tickClock()
  clockTimer = setInterval(tickClock, 30_000)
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
  buildKelompokTriwulanDirectory(
    props.records,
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
  return collectUnitNamesFromTriwulanGroups(groups.value)
})

const showKelompokHeaders = computed(() => kelompokOptions.value.length > 1)

const filteredGroups = computed(() => {
  const list = filterKelompokBySearch(groups.value, search.value)
  return filterTriwulanGroupsByUnitStatus(list, {
    unitFilter: unitFilter.value,
    statusFilter: fillFilter.value,
    twOrder: visibleTwOrder.value,
  })
})

const stats = computed(() => {
  let unitCount = 0
  let reportCount = 0
  for (const g of filteredGroups.value) {
    const units = visibleUnitsInGroup(g)
    unitCount += units.length
    for (const u of units) {
      for (const c of cellsForUnit(u)) {
        if (c.hasReport) reportCount += 1
      }
    }
  }
  return { unitCount, reportCount }
})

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

const showEmptyState = computed(() => {
  if (props.loading) return false
  if (filteredGroups.value.some((g) => g.units.length > 0)) return false
  return true
})

const emptyMessage = computed(() => {
  if (search.value.trim() || unitFilter.value || fillFilter.value !== 'all') {
    return 'Tidak ada unit kerja yang cocok dengan filter.'
  }
  return `Belum ada data laporan triwulan untuk tahun ${props.tahun}.`
})

function onTahunChange(y: number) {
  emit('update:tahun', y)
}

function triwulanUnitSummary(unit: LaporanOrgTriwulanUnitRow) {
  const cells = cellsForUnit(unit)
  const saved = cells.filter((c) => c.hasReport).length
  if (saved === 0) return 'Belum ada laporan'
  if (saved === cells.length) return cells.length === 1 ? 'Tersimpan' : `Lengkap · ${saved}/${cells.length} TW`
  return `Sebagian · ${saved}/${cells.length} TW`
}

function triwulanUnitSummaryVariant(unit: LaporanOrgTriwulanUnitRow) {
  const cells = cellsForUnit(unit)
  const saved = cells.filter((c) => c.hasReport).length
  if (saved === 0) return 'muted' as const
  if (saved === cells.length) return 'ok' as const
  return 'warn' as const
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

function visibleUnitsInGroup(group: LaporanOrgKelompokTriwulan): LaporanOrgTriwulanUnitRow[] {
  return group.units
}

function cellsForUnit(unit: LaporanOrgTriwulanUnitRow): LaporanOrgTwCell[] {
  const order = visibleTwOrder.value
  return unit.cells.filter((c) => order.includes(c.tw))
}

function allPeriodCellsForUnit(unit: LaporanOrgTriwulanUnitRow): LaporanOrgTwCell[] {
  return LAPORAN_KINERJA_TW_TRIWULAN.map(
    (tw) => unit.cells.find((c) => c.tw === tw) ?? {
      tw,
      laporanId: null,
      statusLabel: 'Belum Ada Laporan',
      hasReport: false,
      savedAt: null,
    },
  )
}

function formatSavedAt(iso: string) {
  return formatAppDateTime(iso)
}

function formatSavedAtDisimpan(iso: string) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return String(iso)
  return d.toLocaleString('id-ID', {
    timeZone: APP_TIMEZONE,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  })
}

function previewHref(id: number | string) {
  return `/${props.routeSlug}/laporan/kinerja-triwulan/preview?id=${encodeURIComponent(String(id))}`
}

function statusBadgeClass(cell: LaporanOrgTwCell) {
  if (!cell.hasReport) return 'unit-laporan-org-badge--muted'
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