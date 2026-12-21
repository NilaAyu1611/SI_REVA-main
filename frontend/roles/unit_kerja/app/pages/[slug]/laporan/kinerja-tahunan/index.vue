<template>
  <div class="unit-laporan">
    <header class="unit-laporan-hero">
      <div class="unit-laporan-hero__row">
        <div>
          <h1 class="unit-laporan-hero__title">Laporan kinerja tahunan</h1>
          <p class="unit-laporan-hero__sub">
            {{
              isElevatedAudience
                ? browseMode === 'kelompok'
                  ? 'Laporan tahunan seluruh unit dalam kelompok penugasan Anda (Eselon I). Hanya pratinjau — unit mengisi laporan masing-masing.'
                  : 'Daftar laporan kinerja tahunan seluruh unit kerja LAN. Halaman ini hanya untuk melihat laporan yang telah disimpan oleh unit.'
                : isPimpinanReadOnly
                  ? 'Pratinjau laporan tahunan unit Anda (baca saja).'
                  : 'Laporan tahunan memuat capaian triwulan IV. Tabel target dan capaian mengikuti data yang sudah diverifikasi.'
            }}
          </p>
        </div>
        <div v-if="!isElevatedAudience" class="unit-laporan-hero__actions">
          <FilterDropdown
            v-model="tahun"
            :options="yearOptions"
            :icon="IconCalendarEvent"
            placeholder="Tahun"
            class="unit-laporan-year"
          />
        </div>
      </div>
    </header>

    <div v-if="loading" class="unit-laporan-loading">
      <div class="unit-laporan-spinner" aria-hidden="true" />
      <span>Memuat…</span>
    </div>

    <template v-else-if="!isElevatedAudience">
      <LaporanTahunanKesiapanPanel
        :pk-disetujui="kesiapan.summary.pkDisetujui"
        :pemantauan-tw4-disetujui="kesiapan.summary.pemantauanTw4Disetujui"
        :can-submit-tahunan="kesiapan.canSubmitTahunan"
        :tahun="Number(tahun)"
      />

      <section class="unit-laporan-panel flex flex-wrap items-center justify-between gap-4">
        <div>
          <p class="text-sm font-bold text-slate-800">Laporan tahun {{ tahun }}</p>
          <p class="text-xs text-slate-500 mt-1">
            Status:
            <span class="font-bold">{{ headerStatus }}</span>
          </p>
          <p v-if="headerRecord?.id && headerSavedAt" class="unit-laporan-tahunan-meta mt-1">
            Terakhir disimpan:
            <time class="unit-laporan-saved-time" :datetime="headerSavedAt">
              {{ formatHeaderSavedAt }}
            </time>
          </p>
          <p v-else-if="headerRecord?.id" class="unit-laporan-tahunan-meta unit-laporan-tahunan-meta--muted mt-1">
            Terakhir disimpan: —
          </p>
        </div>
        <div class="unit-laporan-tahunan-crud">
          <template v-if="headerRecord?.id">
            <NuxtLink :to="previewHref" class="unit-laporan-tahunan-crud__btn">
              Lihat
            </NuxtLink>
            <template v-if="!isPimpinanReadOnly">
              <NuxtLink
                :to="tahunanAddHref"
                class="unit-laporan-tahunan-crud__btn unit-laporan-tahunan-crud__btn--primary"
              >
                Edit
              </NuxtLink>
              <button
                type="button"
                class="unit-laporan-tahunan-crud__btn unit-laporan-tahunan-crud__btn--danger"
                @click="deleteTahunan(headerRecord.id)"
              >
                Hapus
              </button>
            </template>
          </template>
          <NuxtLink
            v-else-if="!isPimpinanReadOnly"
            :to="`/${routeSlug}/laporan/kinerja-tahunan/add`"
            class="unit-laporan-tahunan-crud__btn unit-laporan-tahunan-crud__btn--primary"
          >
            Isi laporan
          </NuxtLink>
        </div>
      </section>
    </template>

    <LaporanKinerjaOrgTahunanPanel
      v-else
      v-model:tahun="tahun"
      :year-options="yearOptions"
      :route-slug="routeSlug"
      :headers="unitHeaders"
      :units="unitList"
      :loading="loading"
      :kelompok-scope="kelompokBrowseScope"
      :scope-unit-names="scopeUnitNames"
    />
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'dashboard' })

import { computed, ref, watch, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import FilterDropdown from '@/components/FilterDropdown.vue'
import LaporanTahunanKesiapanPanel from '@/components/laporan/LaporanTahunanKesiapanPanel.vue'
import { IconCalendarEvent } from '@tabler/icons-vue'
import { useAuthUser } from '~/composables/useAuthUser'
import {
  isLaporanOrgBrowseMode,
  isPimpinanUnitLaporanReadOnly,
  needsKelompokLaporanBrowseScope,
  resolveLaporanKinerjaBrowseMode,
  unitNamesUnderKelompokRoot,
} from '@/utils/laporanKinerjaBrowse'
import { resolveDashboardKelompokScope } from '@/utils/dashboardKelompokScope'
import {
  capaianUnitNamesFromDashboardStats,
  filterLaporanByKelompokUnitNames,
  resolveLaporanKelompokDisplayScope,
} from '@/utils/laporanKelompokDashboardScope'
import type { LaporanOrgBrowseKelompokScope } from '@/utils/laporanKinerjaOrgBrowse'
import { getRenstraDefaultYear, RENSTRA_YEARS } from '@/utils/masterSasaranDisplay'
import { compileLaporanTahunanData } from '@/utils/laporanTahunanCompile'
import { mapLaporanHeaderStatusLabel } from '@/utils/laporanTriwulanIndexSlots'
import { resolveRoleSlug } from '@/utils/roles'
import LaporanKinerjaOrgTahunanPanel from '@/components/laporan/LaporanKinerjaOrgTahunanPanel.vue'
import { normalizeUnitList } from '@/utils/sasaranUnitFilter'
import {
  normalizeLaporanSummaryHeader,
  resolveLaporanHeaderSavedAt,
} from '@/utils/laporanHeaderSavedAt'
import { formatAppDateTime } from '@/utils/appTime'
import type { TahunanHeaderLike } from '@/utils/laporanKinerjaOrgBrowse'

const route = useRoute()
const { authUser, role } = useAuthUser()
const tahun = ref(getRenstraDefaultYear())
const yearOptions = [...RENSTRA_YEARS]
const loading = ref(true)
const browseMode = computed(() => resolveLaporanKinerjaBrowseMode(authUser.value, role.value))
const isElevatedAudience = computed(() => isLaporanOrgBrowseMode(browseMode.value))
const isPimpinanReadOnly = computed(() =>
  isPimpinanUnitLaporanReadOnly(authUser.value, role.value),
)

const routeSlug = computed(() => {
  const fromRoute = String(route.params.slug ?? '').trim()
  if (fromRoute) return fromRoute
  return resolveRoleSlug({ role_kode: role.value })
})

type HeaderRow = TahunanHeaderLike & { id: number }

const headerRecord = ref<HeaderRow | null>(null)
const unitHeaders = ref<HeaderRow[]>([])

function mapTahunanHeaders(raw: unknown): HeaderRow[] {
  const list = Array.isArray(raw) ? raw : []
  return list
    .map((row) => normalizeLaporanSummaryHeader(row as Record<string, unknown>))
    .filter((row) => Number(row.id) > 0 && String(row.unitKerja ?? '').trim())
    .map((row) => {
      const saved = resolveLaporanHeaderSavedAt(row)
      return {
        id: Number(row.id),
        tahun: Number(row.tahun),
        unitKerja: String(row.unitKerja),
        status: String(row.status ?? ''),
        ...(saved ? { savedAt: saved, createdAt: saved } : {}),
      }
    })
}
const kelompokBrowseScope = ref<LaporanOrgBrowseKelompokScope | null>(null)
const scopeUnitNames = ref<string[]>([])

async function loadKelompokAllowedUnitNames(y: number): Promise<string[]> {
  if (!needsKelompokLaporanBrowseScope(authUser.value, role.value)) {
    kelompokBrowseScope.value = null
    scopeUnitNames.value = []
    return []
  }
  const scope = resolveDashboardKelompokScope(authUser.value, role.value)
  const stats = await $fetch<unknown>('/api/dashboard/stats', {
    query: {
      tahun: y,
      ...(scope.unitKerjaId ? { unitKelompokId: scope.unitKerjaId } : {}),
    },
  })
  kelompokBrowseScope.value = resolveLaporanKelompokDisplayScope(scope.unitKerjaId, stats)
  const fromStats = capaianUnitNamesFromDashboardStats(stats)
  const fromMaster =
    scope.unitKerjaId != null
      ? unitNamesUnderKelompokRoot(unitList.value, scope.unitKerjaId)
      : []
  const names = [...new Set([...fromStats, ...fromMaster])]
  scopeUnitNames.value = names
  return names
}
const { data: unitListRaw } = useFetch('/api/unit-kerja', {
  lazy: !isElevatedAudience.value,
  default: () => [],
})
const unitList = computed(() => normalizeUnitList(unitListRaw.value))
const kesiapan = ref({
  summary: { pkDisetujui: 0, pemantauanTw4Disetujui: 0 },
  statusMessage: '',
  canSubmitTahunan: false,
  tw4LaporanId: null as number | null,
  dataSource: 'kosong',
})

const headerStatus = computed(() =>
  headerRecord.value?.status
    ? mapLaporanHeaderStatusLabel(headerRecord.value.status)
    : 'Belum dibuat',
)

const headerSavedAt = computed(() =>
  headerRecord.value ? resolveLaporanHeaderSavedAt(headerRecord.value) : null,
)

const formatHeaderSavedAt = computed(() =>
  headerSavedAt.value ? formatAppDateTime(headerSavedAt.value) : '—',
)
const previewHref = computed(() => {
  if (headerRecord.value?.id) {
    return `/${routeSlug.value}/laporan/kinerja-tahunan/preview?id=${headerRecord.value.id}`
  }
  return `/${routeSlug.value}/laporan/kinerja-tahunan/preview?mode=draft`
})

const tahunanAddHref = computed(() => {
  const base = `/${routeSlug.value}/laporan/kinerja-tahunan/add`
  if (!headerRecord.value?.id) return base
  return `${base}?id=${headerRecord.value.id}`
})

async function deleteTahunan(id: number) {
  if (!confirm('Yakin ingin menghapus laporan tahunan ini? Data yang dihapus tidak dapat dikembalikan.')) return
  try {
    await $fetch('/api/laporan-kinerja-tahunan', { method: 'DELETE', query: { id } })
    headerRecord.value = null
    alert('Laporan berhasil dihapus.')
    await loadAll()
  } catch {
    alert('Gagal menghapus laporan.')
  }
}

async function loadAll() {
  loading.value = true
  try {
    const y = Number(tahun.value)
    if (isElevatedAudience.value) {
      const [raw, allowedNames] = await Promise.all([
        $fetch<unknown>('/api/laporan-kinerja-tahunan', { query: { tahun: y } }),
        loadKelompokAllowedUnitNames(y),
      ])
      let headers = mapTahunanHeaders(raw)
      if (allowedNames.length && needsKelompokLaporanBrowseScope(authUser.value, role.value)) {
        headers = filterLaporanByKelompokUnitNames(headers, allowedNames)
      }
      unitHeaders.value = headers
      return
    }
    const unit = authUser.value?.unit_kerja
    if (!unit) return
    const [headersRaw, compiled] = await Promise.all([
      $fetch<unknown>('/api/laporan-kinerja-tahunan', { query: { tahun: y, unitKerja: unit } }),
      compileLaporanTahunanData({
        tahun: y,
        unitKerja: unit,
        unitKerjaId: Number(authUser.value?.unit_kerja_id) || null,
      }),
    ])
    const headers = mapTahunanHeaders(headersRaw)
    headerRecord.value = headers[0] ?? null
    kesiapan.value = {
      summary: compiled.summary,
      statusMessage: compiled.statusMessage,
      canSubmitTahunan: compiled.canSubmitTahunan,
      tw4LaporanId: compiled.tw4LaporanId,
      dataSource: compiled.dataSource,
    }
  } finally {
    loading.value = false
  }
}

function applyTahunFromRoute() {
  const q = Number(route.query.tahun)
  if (Number.isFinite(q) && q > 0) tahun.value = q
}

onMounted(() => {
  applyTahunFromRoute()
  void loadAll()
})
watch(() => route.query.tahun, applyTahunFromRoute)
watch(tahun, loadAll)
watch(() => authUser.value?.unit_kerja, loadAll)
</script>

<style scoped>
.unit-laporan-tahunan-crud {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 0.4rem;
}

.unit-laporan-tahunan-crud__btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 2.05rem;
  padding: 0 0.85rem;
  border-radius: 0.45rem;
  font-size: 0.8125rem;
  font-weight: 700;
  text-decoration: none;
  cursor: pointer;
  border: 1px solid #e2e8f0;
  background: #fff;
  color: #475569;
}

.unit-laporan-tahunan-crud__btn--primary {
  color: #fff;
  background: linear-gradient(180deg, #2f6db0 0%, #1e4f83 100%);
  border-color: #17406b;
}

.unit-laporan-tahunan-crud__btn--danger {
  color: #b91c1c;
  border-color: #fecaca;
  background: #fff;
}

.unit-laporan-tahunan-crud__btn--danger:hover:not(:disabled) {
  background: #fef2f2;
}

.unit-laporan-tahunan-crud__btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
  pointer-events: none;
}
</style>

<style scoped src="../../../../../../../app/assets/css/unit-laporan.css"></style>