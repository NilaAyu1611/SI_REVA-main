<template>
  <div v-if="useSuperAdminVerifikatorPlanning" class="w-full min-w-0 max-w-full pb-12">
    <SuperAdminPerencanaanWorkbench level="strategis" />
  </div>
  <div v-else-if="useUnitCardPlanning" class="w-full min-w-0 max-w-full pb-10">
    <UnitPerencanaanStrategisWorkbench />
  </div>
  <div v-else class="plan-ss-page w-full min-w-0 max-w-full space-y-5 pb-12">
    <div class="px-0.5 space-y-3">
      <KinerjaModuleNav mode="perencanaan" active="strategis" />
      <KinerjaModuleNotice feature="sasaran-strategis" scope="perencanaan" />
    </div>

    <div class="plan-hero flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
      <div class="min-w-0">
        <h1 class="plan-title">
          Perencanaan Sasaran Strategis
          <span class="plan-badge">{{ summary.indikatorCount }} data</span>
        </h1>
        <p v-if="access.canViewAllUnits" class="plan-subtitle">
          Verifikasi usulan Target PK dari unit: status menunjukkan tahap persetujuan hingga nilai disimpan.
          Baseline adalah capaian acuan (bukan hasil mengisi target). Capaian tahun berjalan ada di Pemantauan.
        </p>
        <p v-else class="plan-subtitle">
          Penyusunan sasaran strategis Renstra — terpisah dari master referensi dan pemantauan capaian.
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-2 shrink-0">
        <NuxtLink
          v-if="access.canManageMasterSs"
          :to="`/${route.params.slug}/master-sasaran-strategis`"
          class="btn-secondary-link"
        >
          Kelola master SS
        </NuxtLink>
        <button
          v-if="access.canSubmitPkUsulan"
          type="button"
          class="btn-primary"
          @click="goAjukanPk"
        >
          <IconPlus :size="18" stroke-width="2.25" />
          Ajukan Target PK
        </button>
        <FilterDropdown
          v-model="selectedYear"
          :options="yearOptions"
          :icon="IconCalendarEvent"
          placeholder="Tahun"
          class="rounded-lg border border-slate-200 bg-white text-sm shadow-sm"
        />
      </div>
    </div>

    <div class="stats-grid">
      <div class="stat-card">
        <p class="stat-label">Sasaran strategis</p>
        <p class="stat-value">{{ summary.sasaranCount }}</p>
      </div>
      <div class="stat-card">
        <p class="stat-label">Indikator kinerja</p>
        <p class="stat-value stat-value-accent">{{ summary.indikatorCount }}</p>
      </div>
      <div class="stat-card">
        <p class="stat-label">Tahun perencanaan</p>
        <p class="stat-value stat-value-accent">{{ selectedYear }}</p>
      </div>
    </div>

    <PerencanaanSsLegend :tahun="selectedYear" class="mx-0.5" />

    <div class="plan-panel">
      <div class="plan-toolbar">
        <div class="relative flex-1 min-w-0">
          <IconSearch :size="18" class="search-icon" />
          <input
            v-model="searchQuery"
            type="search"
            placeholder="Cari kode, sasaran, atau indikator…"
            class="search-input"
          />
        </div>
        <FilterDropdown
          v-if="access.canViewAllUnits"
          v-model="selectedUnitKey"
          :options="unitFilterOptions"
          :icon="IconBuilding"
          placeholder="Semua unit"
          class="filter-dd"
          :label-mode="true"
        />
        <FilterDropdown
          v-if="access.canViewAllUnits"
          v-model="selectedStatus"
          :options="statusFilterOptions"
          :icon="IconFilter"
          placeholder="Semua status"
          class="filter-dd"
          :label-mode="true"
        />
      </div>

      <div
        v-if="!loading && filteredGroups.length > 0"
        class="plan-controls"
      >
        <p class="summary-line tabular-nums">
          <strong>{{ filteredGroups.length }}</strong> sasaran ·
          <strong>{{ filteredIndicatorCount }}</strong> indikator
        </p>
        <div class="flex flex-wrap gap-2">
          <button type="button" class="ctrl-btn" @click="expandAll">
            <IconChevronsDown :size="16" stroke-width="2" />
            Buka semua
          </button>
          <button type="button" class="ctrl-btn" @click="collapseAll">
            <IconChevronsUp :size="16" stroke-width="2" />
            Tutup semua
          </button>
        </div>
      </div>

      <div v-if="loading" class="p-12 text-center text-sm text-slate-500">Memuat data…</div>
      <div v-else-if="fetchError" class="p-12 text-center space-y-2">
        <p class="text-red-700 font-semibold text-sm">Data tidak dapat dimuat.</p>
        <button type="button" class="ctrl-btn mx-auto" @click="refresh()">Coba lagi</button>
      </div>
      <div v-else-if="filteredGroups.length === 0" class="p-12 text-center text-sm text-slate-500">
        {{
          searchQuery.trim() || selectedUnitKey !== 'all' || selectedStatus !== 'all'
            ? 'Tidak ada data sesuai filter.'
            : 'Belum ada sasaran strategis. Gunakan Tambah sasaran untuk memulai.'
        }}
      </div>

      <div v-else class="accordion-wrap">
        <article
          v-for="group in paginatedGroups"
          :key="group.groupKey"
          class="ss-card"
          :class="{ 'is-open': isExpanded(group.groupKey) }"
        >
          <button
            type="button"
            class="ss-card-header"
            :aria-expanded="isExpanded(group.groupKey)"
            @click="toggleSs(group.groupKey)"
          >
            <span class="ss-chevron" aria-hidden="true">
              <IconChevronDown :size="18" stroke-width="2" />
            </span>
            <div class="ss-card-grid min-w-0 flex-1">
              <div class="ss-card-col-code">
                <span class="field-label">Kode</span>
                <span class="kode-badge">{{ group.kodeSs }}</span>
              </div>
              <div class="min-w-0">
                <span class="field-label">Sasaran strategis</span>
                <p class="ss-title" :title="group.sasaranTitle">{{ group.sasaranTitle }}</p>
                <p v-if="group.ownerUnitName && access.canViewAllUnits" class="unit-hint">{{ group.ownerUnitName }}</p>
                <div v-if="!isExpanded(group.groupKey)" class="iku-preview">
                  <span class="preview-label">Indikator:</span>
                  <span
                    v-for="ind in group.indicators"
                    :key="ind.rowKey"
                    class="iku-chip"
                  >{{ ind.kodeIk }}</span>
                  <span v-if="!group.indicators.length" class="text-xs text-slate-400">Belum ada</span>
                </div>
              </div>
              <div class="text-center shrink-0">
                <span class="count-badge">{{ group.indicators.length }}</span>
                <span class="field-label block mt-0.5">Indikator</span>
              </div>
            </div>
          </button>

          <div v-show="isExpanded(group.groupKey)" class="ss-card-body">
            <div class="inner-scroll overflow-x-auto">
              <table class="inner-table">
                <thead>
                  <tr>
                    <th scope="col" class="th th-no">No</th>
                    <th scope="col" class="th th-ind">Indikator kinerja</th>
                    <th scope="col" class="th th-num">
                      <span class="th-main">Baseline</span>
                      <span class="th-sub">{{ baselineAcuanYearLabel }}</span>
                    </th>
                    <th scope="col" class="th th-num">
                      <span class="th-main">Target Renstra</span>
                      <span class="th-sub">{{ selectedYear }}</span>
                    </th>
                    <th scope="col" class="th th-num">
                      <span class="th-main">Target PK</span>
                      <span class="th-sub">Usulan unit · {{ selectedYear }}</span>
                    </th>
                    <th scope="col" class="th th-status">
                      <span class="th-main">Status usulan PK</span>
                      <span class="th-sub">Verifikasi super admin</span>
                    </th>
                    <th scope="col" class="th th-act">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-if="!group.indicators.length">
                    <td colspan="7" class="empty-cell">Belum ada indikator pada sasaran ini.</td>
                  </tr>
                  <tr v-for="row in group.indicators" :key="row.rowKey" class="data-row">
                    <td class="td td-no tabular-nums">{{ row.displayNo }}</td>
                    <td class="td td-ind">
                      <span class="iku-chip iku-chip-inline">{{ row.kodeIk }}</span>
                      <span class="ind-text" :title="row.indikator">{{ row.indikator }}</span>
                    </td>
                    <td class="td td-num">
                      <KinerjaTargetMetric
                        variant="baseline"
                        :display-value="rowUi(row).baseline.displayValue"
                        :unit-label="rowUi(row).baseline.unitLabel"
                        :hint="rowUi(row).baseline.hint"
                        :empty="rowUi(row).baseline.empty"
                      />
                    </td>
                    <td class="td td-num">
                      <KinerjaTargetMetric
                        variant="renstra"
                        :display-value="rowUi(row).renstra.displayValue"
                        :unit-label="rowUi(row).renstra.unitLabel"
                        :empty="rowUi(row).renstra.empty"
                      />
                    </td>
                    <td class="td td-num">
                      <KinerjaTargetMetric
                        variant="pk"
                        :display-value="rowUi(row).pk.displayValue"
                        :unit-label="rowUi(row).pk.unitLabel"
                        :hint="rowUi(row).pk.hint"
                        :empty="rowUi(row).pk.empty"
                      />
                    </td>
                    <td class="td td-status">
                      <span
                        class="status-pill"
                        :class="statusToneClass(rowUi(row).status.tone)"
                        :title="rowUi(row).status.label"
                      >
                        {{ rowUi(row).status.label }}
                      </span>
                    </td>
                    <td class="td td-act">
                      <div class="act-row">
                        <button type="button" class="act-link" @click="goView(row)">Lihat</button>
                        <button
                          v-if="canEditRow(row)"
                          type="button"
                          class="act-link act-edit"
                          @click="goEdit(row)"
                        >
                          {{ access.canVerifyPk ? 'Verifikasi' : 'Ubah usulan' }}
                        </button>
                        <template v-if="access.canVerifyPk && rowUi(row).pk.showActions">
                          <button
                            type="button"
                            class="act-btn act-btn-approve"
                            @click="handleApprovePk(row)"
                          >
                            Setujui
                          </button>
                          <button
                            type="button"
                            class="act-btn act-btn-reject"
                            @click="handleRejectPk(row)"
                          >
                            Tolak
                          </button>
                        </template>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div class="ss-footer">
              <button type="button" class="footer-link" @click="goViewSasaran(group)">
                Lihat sasaran
              </button>
              <NuxtLink
                v-if="access.canManageMasterSs"
                :to="`/${route.params.slug}/master-sasaran-strategis/edit?id=${group.ssId}`"
                class="footer-link"
              >
                Ubah di master SS
              </NuxtLink>
            </div>
          </div>
        </article>
      </div>

      <div
        v-if="filteredGroups.length > pageSize"
        class="pagination-bar"
      >
        <button
          type="button"
          class="ctrl-btn"
          :disabled="currentPage <= 1"
          @click="currentPage -= 1"
        >
          Sebelumnya
        </button>
        <span class="text-xs text-slate-500 tabular-nums">
          Halaman {{ currentPage }} / {{ totalPages }}
        </span>
        <button
          type="button"
          class="ctrl-btn"
          :disabled="currentPage >= totalPages"
          @click="currentPage += 1"
        >
          Berikutnya
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import UnitPerencanaanStrategisWorkbench from '@/components/unit/UnitPerencanaanStrategisWorkbench.vue'
import SuperAdminPerencanaanWorkbench from '@/components/superadmin/SuperAdminPerencanaanWorkbench.vue'
import { useSuperAdminVerifikatorPlanningUi } from '~/composables/useSuperAdminVerifikatorPlanningUi'
import { useAuthUser } from '~/composables/useAuthUser'
import { resolveRoleSlug } from '@/utils/roles'

const useSuperAdminVerifikatorPlanning = useSuperAdminVerifikatorPlanningUi()
const { authUser } = useAuthUser()
const useUnitCardPlanning = computed(() => {
  const slug = resolveRoleSlug(authUser.value)
  if (slug === 'super_admin' || slug === 'admin') return false
  return slug === 'unit_kerja' || slug === 'pimpinan'
})

definePageMeta({ layout: 'dashboard' })

import { computed, ref, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  IconPlus,
  IconCalendarEvent,
  IconSearch,
  IconBuilding,
  IconChevronDown,
  IconChevronsDown,
  IconChevronsUp,
  IconFilter,
} from '@tabler/icons-vue'
import KinerjaModuleNav from '@/components/kinerja/KinerjaModuleNav.vue'
import KinerjaModuleNotice from '@/components/kinerja/KinerjaModuleNotice.vue'
import FilterDropdown from '@/components/FilterDropdown.vue'
import { useToast } from '#imports'
import { usePerencanaanSsAccess, pkUsulanEditable } from '~/composables/usePerencanaanSsAccess'
import { getRenstraDefaultYear, RENSTRA_YEARS } from '@/utils/masterSasaranDisplay'
import KinerjaTargetMetric from '@/components/kinerja/KinerjaTargetMetric.vue'
import PerencanaanSsLegend from '@/components/kinerja/PerencanaanSsLegend.vue'
import { usePerencanaanSsBaseline } from '~/composables/usePerencanaanSsBaseline'
import {
  PERENCANAAN_SS_PK_APPROVE_API,
  usePerencanaanSsPkTargets,
} from '~/composables/usePerencanaanSsPkTargets'
import type { BaselineAcuan, PkTargetUsulan } from '@/utils/kinerjaTargetDisplay'
import {
  formatBaselineMetric,
  formatPkTargetMetric,
  formatRenstraTargetMetric,
  perencanaanPkStatusUi,
} from '@/utils/kinerjaTargetDisplay'
import {
  buildSsAccordionGroups,
  mapFlatSasaranRows,
  type SsAccordionGroup,
  type SsAccordionIndicator,
} from '@/utils/buildSsAccordionGroups'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const { access } = usePerencanaanSsAccess()
const searchQuery = ref('')
const selectedYear = ref(getRenstraDefaultYear())
const yearOptions = [...RENSTRA_YEARS]
const selectedUnitKey = ref('all')
const selectedStatus = ref('all')
const currentPage = ref(1)
const pageSize = 6
const expandedSsKeys = ref<Set<string>>(new Set())

const statusFilterOptions = [
  { value: 'all', label: 'Semua status usulan' },
  { value: 'belum', label: 'Belum diusulkan' },
  { value: 'draft', label: 'Draft usulan' },
  { value: 'diusulkan', label: 'Diusulkan' },
  { value: 'disetujui', label: 'Disetujui' },
  { value: 'ditolak', label: 'Ditolak' },
]

const {
  data: ssRaw,
  refresh,
  error: fetchErrorRef,
  status: fetchStatus,
} = useFetch('/api/sasaran-strategis', {
  lazy: true,
  server: false,
  default: () => [],
  getCachedData: () => undefined,
})

const fetchError = computed(() => !!fetchErrorRef.value)
const loading = computed(() => fetchStatus.value === 'pending')

const flatRows = computed(() => mapFlatSasaranRows(ssRaw.value, selectedYear.value))

const allGroups = computed(() => buildSsAccordionGroups(flatRows.value, ssRaw.value))

const { pkByIndikatorId, refreshPk, approvePkUsulan, rejectPkUsulan } =
  usePerencanaanSsPkTargets(selectedYear)
const { baselineByIndikatorId, baselineAcuanYearLabel } = usePerencanaanSsBaseline(selectedYear)

function resolveBaseline(row: SsAccordionIndicator): BaselineAcuan | null {
  const fromApi = baselineByIndikatorId.value.get(row.indId)
  if (fromApi) return fromApi
  if (row.baseline == null) return null
  return {
    indikatorStrategisId: row.indId,
    nilai: row.baseline,
    tahunAcuan: row.baselineTahun,
  }
}

function resolvePk(row: SsAccordionIndicator): PkTargetUsulan | null {
  return pkByIndikatorId.value.get(row.indId) ?? null
}

function rowUi(row: SsAccordionIndicator) {
  const pk = resolvePk(row)
  return {
    renstra: formatRenstraTargetMetric(row.targetRenstra, row.satuanKind),
    baseline: formatBaselineMetric(resolveBaseline(row), row.satuanKind),
    pk: formatPkTargetMetric(pk, row.satuanKind),
    status: perencanaanPkStatusUi(pk),
  }
}

const unitFilterOptions = computed(() => {
  const names = new Set<string>()
  for (const g of allGroups.value) {
    const n = g.ownerUnitName.trim()
    if (n) names.add(n)
  }
  const sorted = [...names].sort((a, b) => a.localeCompare(b, 'id'))
  return [
    { value: 'all', label: 'Semua unit' },
    ...sorted.map((n) => ({ value: n, label: n })),
  ]
})

const filteredGroups = computed(() => {
  let groups = allGroups.value
  const q = searchQuery.value.trim().toLowerCase()
  if (q) {
    groups = groups.filter((g) => {
      if (g.kodeSs.toLowerCase().includes(q)) return true
      if (g.sasaranTitle.toLowerCase().includes(q)) return true
      return g.indicators.some(
        (i) => i.indikator.toLowerCase().includes(q) || i.kodeIk.toLowerCase().includes(q),
      )
    })
  }
  if (selectedUnitKey.value !== 'all') {
    const want = selectedUnitKey.value
    groups = groups.filter((g) => g.ownerUnitName === want)
  }
  if (selectedStatus.value !== 'all') {
    const want = selectedStatus.value
    groups = groups
      .map((g) => ({
        ...g,
        indicators: g.indicators.filter((ind) => rowUi(ind).status.filterKey === want),
      }))
      .filter((g) => g.indicators.length > 0)
  }
  return groups
})

const filteredIndicatorCount = computed(() =>
  filteredGroups.value.reduce((n, g) => n + g.indicators.length, 0),
)

const summary = computed(() => ({
  sasaranCount: allGroups.value.length,
  indikatorCount: allGroups.value.reduce((n, g) => n + g.indicators.length, 0),
}))

const totalPages = computed(() => Math.max(1, Math.ceil(filteredGroups.value.length / pageSize)))
const paginatedGroups = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  return filteredGroups.value.slice(start, start + pageSize)
})

watch([searchQuery, selectedYear, selectedUnitKey, selectedStatus], () => {
  currentPage.value = 1
})

onMounted(() => refresh())

function isExpanded(key: string) {
  return expandedSsKeys.value.has(key)
}

function toggleSs(key: string) {
  const next = new Set(expandedSsKeys.value)
  if (next.has(key)) next.delete(key)
  else next.add(key)
  expandedSsKeys.value = next
}

function expandAll() {
  expandedSsKeys.value = new Set(filteredGroups.value.map((g) => g.groupKey))
}

function collapseAll() {
  expandedSsKeys.value = new Set()
}

function statusToneClass(tone: ReturnType<typeof perencanaanPkStatusUi>['tone']) {
  return {
    'status-neutral': tone === 'neutral',
    'status-draft': tone === 'draft',
    'status-proposed': tone === 'proposed',
    'status-approved': tone === 'approved',
    'status-rejected': tone === 'rejected',
  }
}

function resolvePkUnitKerjaId(indId: number, rowUnitKerjaId: number | null): number | null {
  const pk = pkByIndikatorId.value.get(indId)
  if (pk?.unitKerjaId != null && pk.unitKerjaId > 0) return pk.unitKerjaId
  if (rowUnitKerjaId != null && rowUnitKerjaId > 0) return rowUnitKerjaId
  return null
}

async function handleApprovePk(row: SsAccordionIndicator) {
  const y = Number(selectedYear.value)
  if (!confirm(`Setujui usulan Target PK untuk indikator ${row.kodeIk}?\n\nNilai akan disimpan sebagai Target PK resmi.`)) {
    return
  }
  const unitKerjaId = resolvePkUnitKerjaId(row.indId, row.unitKerjaId)
  if (unitKerjaId == null) {
    toast.error('Data unit', 'unitKerjaId tidak ditemukan untuk usulan ini.')
    return
  }
  try {
    if (!PERENCANAAN_SS_PK_APPROVE_API) {
      toast.info(
        'Integrasi persetujuan',
        'Endpoint persetujuan PK belum aktif. Set PERENCANAAN_SS_PK_APPROVE_API setelah backend siap.',
      )
      return
    }
    await approvePkUsulan(row.indId, y, unitKerjaId)
    await refreshPk()
    toast.success('Usulan disetujui', 'Target PK tersimpan.')
  } catch (e: unknown) {
    const err = e as { message?: string }
    toast.error('Gagal menyetujui', err.message || 'Tidak dapat menyimpan Target PK.')
  }
}

async function handleRejectPk(row: SsAccordionIndicator) {
  const y = Number(selectedYear.value)
  if (!confirm(`Tolak usulan Target PK untuk ${row.kodeIk}?`)) return
  const unitKerjaId = resolvePkUnitKerjaId(row.indId, row.unitKerjaId)
  if (unitKerjaId == null) {
    toast.error('Data unit', 'unitKerjaId tidak ditemukan untuk usulan ini.')
    return
  }
  const catatan = window.prompt('Catatan penolakan (wajib):')
  if (catatan == null) return
  if (!catatan.trim()) {
    toast.error('Catatan wajib', 'Isi alasan penolakan.')
    return
  }
  try {
    if (!PERENCANAAN_SS_PK_APPROVE_API) {
      toast.info('Integrasi penolakan', 'Endpoint penolakan PK belum aktif di backend.')
      return
    }
    await rejectPkUsulan(row.indId, y, catatan.trim(), unitKerjaId)
    await refreshPk()
    toast.success('Usulan ditolak')
  } catch (e: unknown) {
    const err = e as { message?: string }
    toast.error('Gagal menolak', err.message || 'Tidak dapat memperbarui status usulan.')
  }
}

function viewQuery(row: { ssId: number; indId?: number }) {
  const q = new URLSearchParams({ id: String(row.ssId), tahun: selectedYear.value })
  if (row.indId) q.set('indId', String(row.indId))
  return q.toString()
}

function goView(row: SsAccordionIndicator) {
  router.push(`/${route.params.slug}/sasaran-strategis/view?${viewQuery(row)}`)
}

function goEdit(row: SsAccordionIndicator) {
  const q = new URLSearchParams({
    id: String(row.ssId),
    indId: String(row.indId),
    tahun: selectedYear.value,
  })
  router.push(`/${route.params.slug}/sasaran-strategis/edit?${q.toString()}`)
}

function goAjukanPk() {
  router.push(
    `/${route.params.slug}/sasaran-strategis/add?tahun=${encodeURIComponent(selectedYear.value)}`,
  )
}

function canEditRow(row: SsAccordionIndicator) {
  if (access.value.canVerifyPk && rowUi(row).pk.pkStatus === 'proposed') return true
  if (access.value.canSubmitPkUsulan && pkUsulanEditable(rowUi(row).pk.pkStatus)) return true
  return false
}

function goViewSasaran(group: SsAccordionGroup) {
  router.push(
    `/${route.params.slug}/sasaran-strategis/view?id=${group.ssId}&tahun=${encodeURIComponent(selectedYear.value)}`,
  )
}

</script>

<style scoped>
.plan-ss-page {
  --brand: var(--sv-brand-700, #2663a3);
  --brand-soft: var(--sv-brand-50, #f3f8fc);
}

.plan-hero {
  padding: 1rem 1.125rem;
  background: linear-gradient(135deg, var(--brand-soft) 0%, #fff 55%);
  border: 1px solid var(--sv-brand-100, #cbdeec);
  border-radius: 0.625rem;
}

.plan-title {
  margin: 0;
  font-size: 1.375rem;
  font-weight: 700;
  color: #0f172a;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  letter-spacing: -0.02em;
}

.plan-badge {
  font-size: 0.625rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  padding: 0.2rem 0.55rem;
  border-radius: 999px;
  background: #fff;
  color: var(--brand);
  border: 1px solid #cbdeec;
}

.plan-subtitle {
  margin: 0.5rem 0 0;
  font-size: 0.8125rem;
  line-height: 1.5;
  color: #64748b;
  max-width: 42rem;
}

.btn-primary {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.55rem 1rem;
  border-radius: 0.625rem;
  font-size: 0.8125rem;
  font-weight: 600;
  color: #fff;
  background: var(--brand);
  border: none;
  cursor: pointer;
  box-shadow: 0 4px 14px rgb(38 99 163 / 0.22);
}

.btn-primary:hover {
  filter: brightness(1.05);
}

.btn-secondary-link {
  display: inline-flex;
  align-items: center;
  padding: 0.55rem 1rem;
  border-radius: 0.625rem;
  font-size: 0.8125rem;
  font-weight: 600;
  color: #475569;
  border: 1px solid #e2e8f0;
  background: #fff;
  text-decoration: none;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.75rem;
}

@media (max-width: 640px) {
  .stats-grid {
    grid-template-columns: 1fr;
  }
}

.stat-card {
  padding: 0.875rem 1rem;
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
}

.stat-label {
  margin: 0;
  font-size: 0.6875rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #94a3b8;
}

.stat-value {
  margin: 0.25rem 0 0;
  font-size: 1.375rem;
  font-weight: 700;
  color: #0f172a;
}

.stat-value-accent {
  color: var(--brand);
}

.plan-panel {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 0.625rem;
  overflow: hidden;
  box-shadow: 0 1px 3px rgb(15 23 42 / 0.05);
}

.plan-toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  padding: 0.75rem;
  border-bottom: 1px solid #e2e8f0;
  background: linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%);
}

.search-icon {
  position: absolute;
  left: 0.75rem;
  top: 50%;
  transform: translateY(-50%);
  color: #94a3b8;
  pointer-events: none;
}

.search-input {
  width: 100%;
  padding: 0.5rem 0.75rem 0.5rem 2.25rem;
  font-size: 0.8125rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
  background: #fff;
}

.search-input:focus {
  outline: none;
  border-color: var(--brand);
  box-shadow: 0 0 0 3px rgb(38 99 163 / 0.12);
}

.filter-dd {
  min-width: 10rem;
}

.plan-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  padding: 0.625rem 0.75rem;
  border-bottom: 1px solid #e2e8f0;
  background: #fafbfc;
}

.summary-line {
  margin: 0;
  font-size: 0.8125rem;
  color: #64748b;
}

.ctrl-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.75rem;
  font-weight: 600;
  padding: 0.35rem 0.625rem;
  border-radius: 0.375rem;
  border: 1px solid #e2e8f0;
  background: #fff;
  color: #475569;
  cursor: pointer;
}

.ctrl-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.accordion-wrap {
  padding: 0.75rem;
  display: flex;
  flex-direction: column;
  gap: 0.625rem;
}

.ss-card {
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
  background: #fff;
  overflow: hidden;
}

.ss-card-header {
  width: 100%;
  display: flex;
  gap: 0.5rem;
  padding: 0.875rem 1rem;
  text-align: left;
  background: #fff;
  border: none;
  cursor: pointer;
}

.ss-card-header:hover {
  background: #f8fafc;
}

.ss-chevron {
  flex-shrink: 0;
  margin-top: 0.2rem;
  color: #64748b;
  transition: transform 0.2s ease;
}

.ss-card.is-open .ss-chevron {
  transform: rotate(0deg);
  color: var(--brand);
}

.ss-card:not(.is-open) .ss-chevron {
  transform: rotate(-90deg);
}

.ss-card-grid {
  display: grid;
  grid-template-columns: auto 1fr auto;
  gap: 0.75rem 1rem;
  align-items: start;
}

.field-label {
  display: block;
  font-size: 0.625rem;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: #94a3b8;
  margin-bottom: 0.2rem;
}

.kode-badge {
  display: inline-block;
  font-size: 0.75rem;
  font-weight: 700;
  font-family: ui-monospace, monospace;
  color: var(--brand);
  background: var(--brand-soft);
  border: 1px solid #cbdeec;
  padding: 0.15rem 0.45rem;
  border-radius: 0.35rem;
}

.ss-title {
  margin: 0;
  font-size: 0.9375rem;
  font-weight: 700;
  line-height: 1.45;
  color: #0f172a;
}

.unit-hint {
  margin: 0.25rem 0 0;
  font-size: 0.6875rem;
  color: #64748b;
}

.iku-preview {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  margin-top: 0.45rem;
  align-items: center;
}

.preview-label {
  font-size: 0.6875rem;
  color: #64748b;
  font-weight: 600;
}

.iku-chip {
  font-size: 0.625rem;
  font-weight: 700;
  font-family: ui-monospace, monospace;
  padding: 0.1rem 0.35rem;
  border-radius: 0.25rem;
  background: #f1f5f9;
  color: #475569;
}

.count-badge {
  font-size: 1.125rem;
  font-weight: 700;
  color: var(--brand);
}

.ss-card-body {
  border-top: 1px solid #e2e8f0;
}

.inner-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.8125rem;
}

.th {
  padding: 0.55rem 0.65rem;
  font-size: 0.625rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #475569;
  background: #f1f5f9;
  border-bottom: 1px solid #e2e8f0;
  text-align: center;
  white-space: nowrap;
}

.th-ind {
  text-align: left;
}

.td {
  padding: 0.65rem;
  border-bottom: 1px solid #f1f5f9;
  vertical-align: top;
}

.td-no,
.td-num,
.td-status,
.td-act {
  text-align: center;
}

.td-ind {
  text-align: left;
  min-width: 14rem;
}

.iku-chip-inline {
  display: inline-block;
  margin-right: 0.35rem;
  vertical-align: top;
}

.ind-text {
  display: inline;
  line-height: 1.45;
  color: #334155;
}


.status-pill {
  display: inline-block;
  max-width: 9rem;
  line-height: 1.3;
  text-align: center;
  font-size: 0.6875rem;
  font-weight: 600;
  padding: 0.2rem 0.5rem;
  border-radius: 999px;
}

.status-neutral {
  background: #f1f5f9;
  color: #64748b;
}

.status-draft {
  background: #f8fafc;
  color: #475569;
  border: 1px solid #e2e8f0;
}

.status-proposed {
  background: #fffbeb;
  color: #b45309;
  border: 1px solid #fde68a;
}

.status-approved {
  background: #ecfdf5;
  color: #047857;
  border: 1px solid #a7f3d0;
}

.status-rejected {
  background: #fef2f2;
  color: #b91c1c;
  border: 1px solid #fecaca;
}

.act-btn {
  font-size: 0.6875rem;
  font-weight: 700;
  padding: 0.2rem 0.45rem;
  border-radius: 0.35rem;
  border: 1px solid transparent;
  cursor: pointer;
}

.act-btn-approve {
  color: #047857;
  background: #ecfdf5;
  border-color: #a7f3d0;
}

.act-btn-reject {
  color: #b91c1c;
  background: #fef2f2;
  border-color: #fecaca;
}

.th-main {
  display: block;
}

.th-sub {
  display: block;
  margin-top: 0.15rem;
  font-weight: 600;
  text-transform: none;
  letter-spacing: 0;
  color: #94a3b8;
  font-size: 0.5625rem;
}

.act-row {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.35rem 0.5rem;
}

.act-link {
  font-size: 0.75rem;
  font-weight: 600;
  padding: 0.15rem 0.35rem;
  border: none;
  background: none;
  cursor: pointer;
  color: var(--brand);
  border-radius: 0.25rem;
}

.act-link:hover {
  background: var(--brand-soft);
}

.act-edit {
  color: #047857;
}

.act-edit:hover {
  background: #ecfdf5;
}

.act-danger {
  color: #b91c1c;
}

.act-danger:hover {
  background: #fef2f2;
}

.act-danger:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.empty-cell {
  padding: 1.25rem;
  text-align: center;
  color: #94a3b8;
  font-size: 0.8125rem;
}

.ss-footer {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  padding: 0.65rem 1rem;
  border-top: 1px solid #f1f5f9;
  background: #fafbfc;
}

.footer-link {
  font-size: 0.75rem;
  font-weight: 600;
  color: #475569;
  background: none;
  border: none;
  cursor: pointer;
  text-decoration: underline;
  text-underline-offset: 2px;
}

.footer-danger {
  color: #b91c1c;
}

.footer-danger:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.pagination-bar {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 1rem;
  padding: 0.75rem;
  border-top: 1px solid #e2e8f0;
}
</style>
