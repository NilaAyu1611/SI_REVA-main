<template>
  <div
    class="vk-level space-y-4 pb-8"
    :class="{ 'vk-level--pemantauan vk-level--full-bleed': isPemantauanSasaranVariant(variant) }"
  >
    <!-- SS / SP / SK: daftar unit → rekapan lebar → halaman tinjau -->
    <template v-if="isPemantauanSasaranVariant(variant)">
      <template v-if="kegiatanScreen === 'list'">
        <header class="mp-hero mp-hero--pemantauan">
          <h1 class="mp-title">{{ readOnly ? config.title.replace('Verifikasi laporan', 'Pemantauan laporan') : config.title }}</h1>
          <p class="mp-sub">{{
            readOnly
              ? 'Pantau kelengkapan dan status data pemantauan seluruh unit kerja per triwulan sebagai bahan penyusunan laporan kinerja triwulan.'
              : config.subtitle
          }}</p>
        </header>

        <section class="mp-workspace" aria-label="Triwulan dan ringkasan pemantauan">
          <div class="mp-workspace-head">
            <div>
              <p class="mp-workspace-eyebrow">Triwulan aktif · {{ tahun }}</p>
              <p v-if="activeTwCalendarLabel" class="mp-workspace-cal">
                Kalender sistem: <strong>{{ activeTwCalendarLabel }}</strong>
              </p>
            </div>
            <p class="mp-workspace-tw-label">{{ twShort[activeKegiatanTw] }}</p>
          </div>

          <div class="mp-tw-strip" role="tablist" :aria-label="`Pilih triwulan ${tahun}`">
            <button
              v-for="card in kegiatanTwCards"
              :key="card.tw"
              type="button"
              role="tab"
              class="mp-tw-tab"
              :class="{
                'is-on': activeKegiatanTw === card.tw,
                'is-live': card.isCalendarActive,
              }"
              :aria-selected="activeKegiatanTw === card.tw"
              @click="setActiveTw(card.tw)"
            >
              <span class="mp-tw-tab-name">{{ twShort[card.tw] }}</span>
              <span class="mp-tw-tab-period">{{ card.period }}</span>
              <span class="mp-tw-tab-st" :class="card.badgeClass">{{ card.statusLabel }}</span>
            </button>
          </div>

          <p class="mp-workspace-kpi-hint">Klik angka untuk menyaring daftar unit di bawah.</p>
          <div class="mp-stats-bar">
            <button
              type="button"
              class="mp-stat"
              :class="{ 'is-on': statusFilter === 'menunggu' }"
              @click="toggleStatusFilter('menunggu')"
            >
              <b class="mp-stat-n mp-stat-n--a">{{ menungguCount }}</b>
              <span>Menunggu tinjauan</span>
            </button>
            <button
              type="button"
              class="mp-stat"
              :class="{ 'is-on': statusFilter === 'ditolak' }"
              @click="toggleStatusFilter('ditolak')"
            >
              <b class="mp-stat-n mp-stat-n--r">{{ ditolakCount }}</b>
              <span>Dikembalikan</span>
            </button>
            <button
              type="button"
              class="mp-stat"
              :class="{ 'is-on': statusFilter === 'disetujui' }"
              @click="toggleStatusFilter('disetujui')"
            >
              <b class="mp-stat-n mp-stat-n--s">{{ disetujuiCount }}</b>
              <span>Disetujui</span>
            </button>
            <button
              type="button"
              class="mp-stat"
              :class="{ 'is-on': statusFilter === 'belum_lapor' }"
              @click="toggleStatusFilter('belum_lapor')"
            >
              <b class="mp-stat-n">{{ belumLaporCount }}</b>
              <span>Belum diajukan</span>
            </button>
          </div>

          <div class="mp-prog-compact">
            <div class="mp-prog-row">
              <span class="mp-mu">Kelengkapan {{ twShort[activeKegiatanTw] }}</span>
              <span class="mp-mu">{{ disetujuiCount }} / {{ totalIndicatorsKegiatan }} disetujui</span>
            </div>
            <div class="mp-prog-bar"><i :style="{ width: `${kelengkapanPct}%` }" /></div>
          </div>

          <details v-if="!readOnly" class="mp-period-admin">
            <summary>Kelola periode triwulan (buka, kunci, revisi)</summary>
            <PemantauanTwVerifikatorPanel
              v-if="integrationLevel"
              :level="integrationLevel"
              :tahun="tahun"
              embedded
            />
          </details>
        </section>

        <div class="vk-table-panel mp-panel">
          <div class="vk-toolbar mp-flt">
            <div class="mp-flt__main">
              <input
                v-model="searchQuery"
                type="search"
                class="vk-search mp-flt__search"
                placeholder="Cari kode, indikator, atau unit…"
              />
              <div class="mp-flt__controls">
                <FilterDropdown
                  v-model="unitFilter"
                  :options="unitFilterOptions"
                  :icon="IconBuilding"
                  placeholder="Semua unit"
                  class="vk-unit-dd"
                />
                <select v-model="statusFilterUi" class="vk-select mp-flt__status">
                  <option value="all">Semua status</option>
                  <option value="menunggu">Diajukan</option>
                  <option value="ditolak">Perlu revisi</option>
                  <option value="disetujui">Disetujui</option>
                  <option value="belum_lapor">Belum diajukan</option>
                </select>
                <FilterDropdown
                  v-model="tahun"
                  :options="yearOptions"
                  :icon="IconCalendarEvent"
                  placeholder="Tahun"
                  class="vk-year-dd"
                />
              </div>
            </div>
            <div class="mp-flt__aside">
              <VerifikatorInputLockButton
                v-if="!readOnly"
                lock-scope="global"
                :open="allRowsOpen"
                show-label
                @update:open="onGlobalInputOpen"
              />
              <button type="button" class="vk-btn-xs" @click="expandAll">Buka semua</button>
              <button type="button" class="vk-btn-xs" @click="collapseAll">Tutup semua</button>
            </div>
          </div>

          <div v-if="!readOnly && menungguCount > 0" class="mp-antrian-bar" role="region" aria-label="Antrian verifikasi">
            <p class="mp-antrian-copy">
              <strong>{{ menungguCount }}</strong> laporan menunggu di {{ twShort[activeKegiatanTw] }}.
              <strong>Tinjau</strong> untuk setujui atau tolak — tolak selalu butuh catatan.
              Centang (opsional) hanya untuk <strong>setuju massal</strong> tanpa buka tiap form.
            </p>
            <div class="mp-antrian-actions">
              <button
                type="button"
                class="mp-antrian-btn mp-antrian-btn--ok"
                :disabled="acting || !canMutateRenstraData"
                @click="bulkApproveAllAntrian"
              >
                Setujui semua antrian
              </button>
              <button
                v-if="bulkSelected.size > 0"
                type="button"
                class="mp-antrian-btn mp-antrian-btn--ok"
                :disabled="acting || !canMutateRenstraData"
                @click="bulkApprove"
              >
                Setujui terpilih ({{ bulkSelected.size }})
              </button>
              <button
                v-if="bulkSelected.size > 0"
                type="button"
                class="mp-antrian-btn"
                @click="bulkSelected = new Set()"
              >
                Bersihkan centang
              </button>
            </div>
          </div>

          <div v-if="listBootstrapping" class="p-10 text-center text-sm text-slate-500">Memuat…</div>
          <div v-else-if="!sortedKegiatanGroups.length" class="p-10 text-center text-sm text-slate-500">
            {{ pemantauanListEmptyMessage }}
          </div>
          <div v-else class="unit-stack">
            <VerifikatorPemantauanKegiatanUnitAccordion
              v-for="(g, gi) in sortedKegiatanGroups"
              :key="g.groupKey"
              :group="g"
              :active-tw="activeKegiatanTw"
              :triwulan-label="twShort[activeKegiatanTw]"
              :selected="bulkSelected"
              :unit-open="isUnitInputOpen(g.unitLabel)"
              :indikator-open="indikatorOpenFn"
              :filter-indicator="indicatorPassesFilter"
              :bulk-select-enabled="bulkSelectEnabled"
              :read-only="readOnly"
              :default-open="gi < 3 || menungguInGroup(g) > 0"
              :is-super-admin="isSuperAdmin"
              @update:selected="bulkSelected = $event"
              @review="openKegiatanReview"
              @unit-lock="(open) => onUnitLock(g.unitLabel, open)"
              @indikator-lock="onIndikatorLock"
            />
          </div>
        </div>

      </template>

      <div v-else-if="kegiatanScreen === 'tinjau' && selectedRow" class="vk-review-stage">
        <VerifikatorPemantauanReviewPanel
          layout="page"
          :row="selectedRow"
          :tahun="tahun"
          v-model:catatan="catatan"
          :acting="acting"
          :queue-label="queueLabel"
          :queue-prev="queueIndex > 0"
          :queue-next="queueIndex >= 0 && queueIndex < reviewQueue.length - 1"
          :read-only="readOnly"
          :is-super-admin="isSuperAdmin"
          @close="backToList"
          @approve="approveThenQueue"
          @reject="rejectThenQueue"
          @queue-prev="queueNav(-1)"
          @queue-next="queueNav(1)"
          @edit="onEditLaporan"
          @delete="onDeleteLaporan"
          @laporan-updated="onLaporanUpdatedBySuperAdmin"
        />
      </div>
    </template>

    <template v-else>
      <details v-if="integrationLevel" class="vk-tw-period-fold">
        <summary class="vk-tw-period-sum">
          <span class="vk-tw-period-sum-title">Periode pelaporan triwulan</span>
          <span class="vk-tw-period-sum-hint">Atur akses pengisian & revisi · tahun {{ tahun }}</span>
        </summary>
        <PemantauanTwVerifikatorPanel :level="integrationLevel" :tahun="tahun" />
      </details>

      <div class="vk-hero">
        <h1 class="vk-title">{{ config.title }}</h1>
        <VerifikatorInputLockButton
          lock-scope="global"
          :open="allRowsOpen"
          show-label
          @update:open="onGlobalInputOpen"
        />
      </div>

      <div class="vk-stats vk-stats--inline">
        <div class="vk-stat">
          <p class="vk-stat-label">Baris</p>
          <p class="vk-stat-value">{{ totalRows }}</p>
        </div>
        <div class="vk-stat">
          <p class="vk-stat-label">Menunggu</p>
          <p class="vk-stat-value">{{ menungguCount }}</p>
        </div>
        <div class="vk-stat">
          <p class="vk-stat-label">Disetujui</p>
          <p class="vk-stat-value vk-stat-ok">{{ disetujuiCount }}</p>
        </div>
        <div class="vk-stat">
          <p class="vk-stat-label">Revisi</p>
          <p class="vk-stat-value vk-stat-bad">{{ ditolakCount }}</p>
        </div>
      </div>

      <section class="vk-table-panel">
        <div class="vk-toolbar">
          <input
            v-model="searchQuery"
            type="search"
            class="vk-search"
            placeholder="Cari ID, unit, indikator…"
          />
          <FilterDropdown
            v-model="unitFilter"
            :options="unitFilterOptions"
            :icon="IconBuilding"
            placeholder="Semua unit"
            class="vk-unit-dd"
          />
          <select v-model="triwulanFilter" class="vk-select">
            <option value="all">Semua TW</option>
            <option v-for="tw in twOrder" :key="tw" :value="tw">{{ twShort[tw] }}</option>
          </select>
          <select v-model="statusFilter" class="vk-select">
            <option value="all">Semua status</option>
            <option value="menunggu">Menunggu verifikasi</option>
            <option value="disetujui">Disetujui</option>
            <option value="ditolak">Perlu revisi</option>
            <option value="draft">Draft</option>
            <option value="belum">Belum dilaporkan</option>
          </select>
          <FilterDropdown
            v-model="tahun"
            :options="yearOptions"
            :icon="IconCalendarEvent"
            placeholder="Tahun"
            class="vk-year-dd"
          />
          <button type="button" class="vk-btn-xs" @click="expandAll">Buka semua</button>
          <button type="button" class="vk-btn-xs" @click="collapseAll">Tutup semua</button>
        </div>

        <div v-if="loading" class="p-8 text-center text-sm text-slate-500">Memuat laporan…</div>
        <div v-else-if="!filteredGroups.length" class="p-8 text-center text-sm text-slate-500">
          {{ pemantauanListEmptyMessage }}
        </div>
        <div v-else class="unit-stack">
          <article
            v-for="group in filteredGroups"
            :key="group.groupKey"
            class="unit-card"
            :class="{ 'is-open': isExpanded(group.groupKey) }"
          >
            <button type="button" class="unit-card-header" @click="toggleGroup(group.groupKey)">
              <span class="unit-chevron"><IconChevronDown :size="20" /></span>
              <span class="unit-icon"><IconBuilding :size="20" /></span>
              <div class="unit-head-text">
                <p class="unit-name">{{ group.unitLabel }}</p>
                <p v-if="menungguInGroup(group) > 0" class="unit-meta unit-meta--wait">
                  {{ menungguInGroup(group) }} menunggu verifikasi
                </p>
              </div>
            </button>
            <div v-show="isExpanded(group.groupKey)" class="unit-card-body">
              <VerifikatorLaporanUnitTable
                :rows="group.rows"
                :selected-row-key="selectedRow?.rowKey ?? null"
                @select="onSelectRow"
              />
            </div>
          </article>
        </div>
      </section>

      <VerifikatorReviewPanel
        v-if="selectedRow"
        :title="`Tinjau laporan · ${selectedRow.unitLabel}`"
        :subtitle="`${selectedRow.sasaranKode} · ${selectedRow.indikatorLabel}`"
        :record-id="selectedRow.recordId"
        v-model:catatan="catatan"
        :acting="acting"
        @close="selectedRow = null"
        @approve="approve"
        @reject="reject"
      >
        <template #before-actions>
          <div class="grid grid-cols-3 gap-2 text-sm">
            <div class="ref-box">
              <p class="field-label">Target</p>
              <p class="font-bold">{{ selectedRow.targetDisplay }}</p>
            </div>
            <div class="ref-box">
              <p class="field-label">Realisasi</p>
              <p class="font-bold">{{ selectedRow.realisasiDisplay }}</p>
            </div>
            <div class="ref-box">
              <p class="field-label">Capaian</p>
              <p class="font-bold">{{ selectedRow.capaianPct }}%</p>
            </div>
          </div>
        </template>
      </VerifikatorReviewPanel>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch, onMounted } from 'vue'
import { IconBuilding, IconCalendarEvent, IconChevronDown } from '@tabler/icons-vue'
import FilterDropdown from '@/components/FilterDropdown.vue'
import VerifikatorLaporanUnitTable from '@/components/verifikator/VerifikatorLaporanUnitTable.vue'
import PemantauanTwVerifikatorPanel from '@/components/verifikator/PemantauanTwVerifikatorPanel.vue'
import VerifikatorPemantauanReviewPanel from '@/components/verifikator/VerifikatorPemantauanReviewPanel.vue'
import VerifikatorPemantauanKegiatanUnitAccordion from '@/components/verifikator/VerifikatorPemantauanKegiatanUnitAccordion.vue'
import type { VerifikatorPemantauanIndicatorLine } from '@/utils/verifikatorPemantauanKegiatanTable'
import VerifikatorReviewPanel from '@/components/verifikator/VerifikatorReviewPanel.vue'
import VerifikatorInputLockButton from '@/components/verifikator/VerifikatorInputLockButton.vue'
import { useVerifikatorLevelInputAccess } from '~/composables/useVerifikatorLevelInputAccess'
import { useAuthUser } from '~/composables/useAuthUser'
import { VERIFIKATOR_LAPORAN_APPROVE_API } from '~/composables/useVerifikatorLaporanUsulan'
import { getRenstraDefaultYear } from '@/utils/masterSasaranDisplay'
import { useRenstraPeriodScope } from '@/composables/useRenstraPeriodScope'
import {
  buildLaporanGroupsByUnit,
  type VerifikatorLaporanRow,
  type VerifikatorLaporanUnitGroup,
  type VerifikatorLaporanStatusBucket,
} from '@/utils/verifikatorLaporanRows'
import {
  buildKegiatanLaporanVerifikatorGroups,
  buildProgramLaporanVerifikatorGroups,
  buildStrategisLaporanVerifikatorGroups,
  countLaporanByStatus,
} from '@/utils/buildVerifikatorLaporanGroups'
import { buildPemantauanKegiatanRekapSections } from '@/utils/verifikatorPemantauanKegiatanTable'
import type { KinerjaIntegrationLevel, LaporanTriwulan } from '@/utils/kinerjaIntegrationStore'
import {
  activeTriwulanForDate,
  PEMANTAUAN_TW_LABEL,
  PEMANTAUAN_TW_ORDER,
} from '@/utils/unitPemantauanTriwulan'
import { getPemantauanTwAccess } from '@/utils/pemantauanTwAccessStore'
import { loadPemantauanTwCalendar } from '@/utils/pemantauanTwCalendarStore'
import { buildVerifikatorTwWindowMeta } from '@/utils/verifikatorPemantauanTwWindow'
import { pemantauanSearchBlob, type PemantauanVariant } from '@/utils/pemantauanDisplay'
import { useToast } from '#imports'
import {
  getLevelLaporan,
  patchLevelLaporanStatus,
  saveLevelLaporan,
  syncLevelLaporanToBackendAsync,
} from '@/utils/kinerjaIntegrationStore'
import { hydrateKegiatanPkFromApi } from '@/utils/kegiatanPkUsulanApi'
import { hydrateProgramPkFromApi } from '@/utils/programPkUsulanApi'
import { hydrateStrategisPkFromApi } from '@/utils/strategisPkUsulanApi'
import { useKinerjaIntegrationSync } from '~/composables/useKinerjaIntegrationSync'
import {
  normalizeUnitList,
  type UnitKerjaRow,
  unitDirectoryNamesForPemantauanVariant,
  unitLabelMatchesFilter,
} from '@/utils/sasaranUnitFilter'
import { resolveRoleSlug } from '@/utils/roles'
import { hydrateLevelLaporanFromPemantauanApi } from '@/utils/pemantauanLaporanIntegrationBridge'
import {
  hydrateAllSasaranLevelLaporanFromServer,
  hydrateLevelLaporanFromServer,
  deleteLevelLaporanAndCache,
} from '@/utils/levelLaporanApi'

const props = withDefaults(defineProps<{ variant: PemantauanVariant; readOnly?: boolean }>(), { readOnly: false })

function isPemantauanSasaranVariant(v: PemantauanVariant): v is 'strategis' | 'program' | 'kegiatan' {
  return v === 'strategis' || v === 'program' || v === 'kegiatan'
}

const { authUser } = useAuthUser()
const isSuperAdmin = computed(() => resolveRoleSlug(authUser.value) === 'super_admin')

const CONFIG: Record<PemantauanVariant, { title: string; subtitle: string; api: string }> = {
  strategis: {
    title: 'Verifikasi laporan · Sasaran strategis',
    subtitle: 'Periksa realisasi vs target PK/Renstra, link referensi, dan analisa capaian SS.',
    api: '/api/pemantauan-sasaran-strategis',
  },
  program: {
    title: 'Verifikasi laporan · Sasaran program',
    subtitle: 'Verifikasi laporan capaian indikator program per unit.',
    api: '/api/pemantauan-program',
  },
  kegiatan: {
    title: 'Verifikasi laporan · Sasaran kegiatan',
    subtitle: 'Verifikasi laporan capaian indikator kegiatan per unit.',
    api: '/api/pemantauan-kegiatan',
  },
  'rencana-aksi': {
    title: 'Verifikasi laporan · Rencana aksi',
    subtitle: 'Verifikasi capaian aktivitas rencana aksi per triwulan/tahun.',
    api: '/api/pemantauan-rencana-aksi',
  },
}

const config = computed(() => CONFIG[props.variant])
const toast = useToast()
const searchQuery = ref('')
const tahun = ref(getRenstraDefaultYear())
const { yearOptions, canMutateRenstraData } = useRenstraPeriodScope()
const expandedKeys = ref<Set<string>>(new Set())
const selectedRow = ref<VerifikatorLaporanRow | null>(null)
const catatan = ref('')
const acting = ref(false)
const integrationRev = ref(0)
const triwulanFilter = ref<LaporanTriwulan | 'all'>('all')
type StatusFilterKegiatan = 'all' | VerifikatorLaporanStatusBucket | 'belum_lapor'
const statusFilter = ref<StatusFilterKegiatan>('all')
const unitFilter = ref('all')
type KegiatanScreen = 'list' | 'tinjau'
const kegiatanScreen = ref<KegiatanScreen>('list')
const activeKegiatanTw = ref<LaporanTriwulan>('III')
const bulkSelected = ref(new Set<string>())
const twOrder = PEMANTAUAN_TW_ORDER
const twShort: Record<LaporanTriwulan, string> = {
  I: 'Triwulan I',
  II: 'Triwulan II',
  III: 'Triwulan III',
  IV: 'Triwulan IV',
}

const activeTwCalendarLabel = computed(() => {
  if (!isPemantauanSasaranVariant(props.variant)) return ''
  const y = Number(tahun.value)
  if (!Number.isFinite(y)) return ''
  const tw = activeTriwulanForDate(new Date(), y)
  return tw ? PEMANTAUAN_TW_LABEL[tw] : 'Di luar tahun Renstra yang dipilih'
})

const kegiatanTwCards = computed(() => {
  void integrationRev.value
  const level = integrationLevel.value
  if (!level) return []
  const y = Number(tahun.value)
  if (!Number.isFinite(y)) return []
  const access = getPemantauanTwAccess(level, y)
  return PEMANTAUAN_TW_ORDER.map((tw) => buildVerifikatorTwWindowMeta(tw, y, access))
})

const integrationLevel = computed((): KinerjaIntegrationLevel | null => {
  if (props.variant === 'kegiatan') return 'kegiatan'
  if (props.variant === 'program') return 'program'
  if (props.variant === 'strategis') return 'strategis'
  return null
})

const scopeKey = computed(() => `laporan-${props.variant}-${tahun.value}`)
const {
  allRowsOpen,
  isUnitInputOpen,
  isIndikatorInputOpen,
  setUnitInputOpen,
  setIndikatorInputOpen,
  closeAllUnitInput,
  openAllUnitInput,
  persistGlobalAccess,
} = useVerifikatorLevelInputAccess(scopeKey)

const listApiUrl = computed(() => {
  if (props.variant === 'rencana-aksi') return config.value.api
  return `${config.value.api}?tahun=${encodeURIComponent(tahun.value)}`
})

const { data: raw, pending: loading, refresh } = useFetch(() => listApiUrl.value, {
  lazy: true,
  default: () => [],
})

const masterFetchUrl = computed(() => {
  if (props.variant === 'kegiatan') return '/api/sasaran-kegiatan'
  if (props.variant === 'strategis') return '/api/sasaran-strategis'
  if (props.variant === 'program') return '/api/sasaran-program'
  return null
})
const { data: masterRaw, pending: masterLoading } = useFetch(masterFetchUrl, {
  lazy: true,
  default: () => [],
})

const { data: unitDirectory } = useFetch<UnitKerjaRow[]>('/api/unit-kerja', {
  lazy: true,
  default: () => [],
})

const masterUnits = computed(() => normalizeUnitList(unitDirectory.value))

function groupMatchesUnitFilter(g: VerifikatorLaporanUnitGroup): boolean {
  return unitLabelMatchesFilter(g.unitLabel, unitFilter.value, masterUnits.value)
}

/** Blokir event integrasi saat sync massal (hydrate PK memicu level-pk → loop tak terbatas). */
let integrationSyncSuppress = 0

useKinerjaIntegrationSync(() => {
  if (integrationSyncSuppress > 0) return
  void syncVerifierPemantauanCaches()
})

/** Cegah race: beberapa sync paralel bikin daftar kosong lalu muncul lagi. */
let syncGeneration = 0
const cacheSyncing = ref(false)
/** −1 = belum coba; 0 = API kosong/404; >0 = ada baris dari DB */
const serverLaporanRowCount = ref(-1)

function hydrateLaporanCacheForTw(tw: LaporanTriwulan, notifyIntegration = false) {
  const level = integrationLevel.value
  const y = Number(tahun.value)
  if (!level || !Number.isFinite(y)) return
  hydrateLevelLaporanFromPemantauanApi({
    level,
    pemantauanRaw: raw.value,
    tahun: y,
    triwulan: tw,
    notifyIntegration,
  })
  integrationRev.value++
}

async function syncVerifierPemantauanCaches() {
  if (!isPemantauanSasaranVariant(props.variant)) return
  const y = Number(tahun.value)
  if (!Number.isFinite(y)) return
  const gen = ++syncGeneration
  integrationSyncSuppress++
  cacheSyncing.value = true
  try {
    try {
      if (props.variant === 'kegiatan') await hydrateKegiatanPkFromApi({ tahun: y })
      else if (props.variant === 'program') await hydrateProgramPkFromApi({ tahun: y })
      else if (props.variant === 'strategis') await hydrateStrategisPkFromApi({ tahun: y })
    } catch {
      /* cache lokal */
    }
    if (gen !== syncGeneration) return
    const level = integrationLevel.value
    if (level) {
      try {
        const pulled = await hydrateAllSasaranLevelLaporanFromServer(y)
        serverLaporanRowCount.value = pulled.apiMissing ? -2 : (pulled.byLevel[level] ?? 0)
        integrationRev.value++
      } catch {
        serverLaporanRowCount.value = -2
      }
    }
    if (gen !== syncGeneration) return
    try {
      await refresh()
    } catch {
      /* API pemantauan */
    }
    if (gen !== syncGeneration) return
    hydrateLaporanCacheForTw(activeKegiatanTw.value, false)
  } finally {
    integrationSyncSuppress = Math.max(0, integrationSyncSuppress - 1)
    if (gen === syncGeneration) cacheSyncing.value = false
  }
}

const groupsBuildExtra = computed(() => ({
  apiCapaianTriwulan: activeKegiatanTw.value,
  trustServerLaporan: props.readOnly,
}))

const groups = computed(() => {
  void integrationRev.value
  void serverLaporanRowCount.value
  const extra = groupsBuildExtra.value
  if (props.variant === 'kegiatan') {
    return buildKegiatanLaporanVerifikatorGroups(masterRaw.value, tahun.value, 'all', raw.value, extra)
  }
  if (props.variant === 'strategis') {
    return buildStrategisLaporanVerifikatorGroups(masterRaw.value, tahun.value, 'all', raw.value, extra)
  }
  if (props.variant === 'program') {
    return buildProgramLaporanVerifikatorGroups(masterRaw.value, tahun.value, 'all', raw.value, extra)
  }
  return buildLaporanGroupsByUnit(raw.value, props.variant)
})

const listBootstrapping = computed(() => {
  const hasRows = groups.value.some((g) => g.rows.length > 0)
  if (hasRows) return false
  return loading.value || masterLoading.value || cacheSyncing.value
})

const statusFilterUi = computed({
  get: () => statusFilter.value,
  set: (v: StatusFilterKegiatan) => {
    statusFilter.value = v
  },
})

function setActiveTw(tw: LaporanTriwulan) {
  activeKegiatanTw.value = tw
  triwulanFilter.value = tw
  bulkSelected.value = new Set()
  hydrateLaporanCacheForTw(tw)
}

function toggleStatusFilter(s: StatusFilterKegiatan) {
  statusFilter.value = statusFilter.value === s ? 'all' : s
}

function indicatorPassesFilter(line: VerifikatorPemantauanIndicatorLine) {
  const r = line.twCells.find((c) => c.tw === activeKegiatanTw.value)?.row
  if (!r) return statusFilter.value === 'belum_lapor' || statusFilter.value === 'all'
  if (statusFilter.value === 'all') return true
  if (statusFilter.value === 'belum_lapor') return r.status === 'belum' || r.status === 'draft'
  return r.status === statusFilter.value
}

function groupHasVisibleIndicators(g: VerifikatorLaporanUnitGroup) {
  const sections = buildKegiatanSectionsForFilter(g)
  return sections.some((s) => s.indicators.some((line) => indicatorPassesFilter(line)))
}

function buildKegiatanSectionsForFilter(g: VerifikatorLaporanUnitGroup) {
  return buildPemantauanKegiatanRekapSections(g.rows)
}

const sortedKegiatanGroups = computed(() => {
  if (!isPemantauanSasaranVariant(props.variant)) return []
  const q = searchQuery.value.trim().toLowerCase()
  return groups.value
    .filter((g) => groupMatchesUnitFilter(g))
  .filter((g) => {
    if (!q) return groupHasVisibleIndicators(g)
    return g.rows.some((r) => rowMatchesQuery(r, g.unitLabel, q)) && groupHasVisibleIndicators(g)
  })
    .sort((a, b) => menungguInGroupOnTw(b) - menungguInGroupOnTw(a))
})

function menungguInGroupOnTw(g: VerifikatorLaporanUnitGroup) {
  return g.rows.filter((r) => r.triwulan === activeKegiatanTw.value && r.status === 'menunggu').length
}

const allIndicatorsOnActiveTw = computed(() => uniqueRowsOnTw(groups.value))

function uniqueRowsOnTw(src: VerifikatorLaporanUnitGroup[]) {
  const rows: VerifikatorLaporanRow[] = []
  const seenGlobal = new Set<string>()
  for (const g of src) {
    for (const r of g.rows) {
      if (r.triwulan !== activeKegiatanTw.value) continue
      const key = `${g.groupKey}:${r.recordId}`
      if (seenGlobal.has(key)) continue
      seenGlobal.add(key)
      rows.push(r)
    }
  }
  return rows
}

const totalIndicatorsKegiatan = computed(() => allIndicatorsOnActiveTw.value.length)

const kelengkapanPct = computed(() =>
  totalIndicatorsKegiatan.value
    ? Math.round(
        (allIndicatorsOnActiveTw.value.filter((r) => r.status === 'disetujui').length
          / totalIndicatorsKegiatan.value)
          * 100,
      )
    : 0,
)

const reviewQueue = computed(() =>
  sortedKegiatanGroups.value
    .flatMap((g) => g.rows)
    .filter((r) => r.triwulan === activeKegiatanTw.value && r.status === 'menunggu'),
)

const bulkSelectEnabled = computed(() => !props.readOnly && menungguCount.value > 0)

const queueIndex = computed(() =>
  selectedRow.value ? reviewQueue.value.findIndex((r) => r.rowKey === selectedRow.value?.rowKey) : -1,
)

const queueLabel = computed(() => {
  const n = reviewQueue.value.length
  const i = queueIndex.value
  if (i >= 0) return `Antrian ${i + 1} dari ${n}`
  return n ? `${n} dalam antrian` : ''
})

function indikatorOpenFn(line: VerifikatorPemantauanIndicatorLine) {
  const r = line.twCells.find((c) => c.tw === activeKegiatanTw.value)?.row
  if (!r) return true
  return isIndikatorInputOpen(null, r.unitLabel, r.recordId, r.rowKey)
}

async function onUnitLock(unitLabel: string, open: boolean) {
  await setUnitInputOpen(unitLabel, open, { unitLabel })
}

async function onIndikatorLock(line: VerifikatorPemantauanIndicatorLine, open: boolean) {
  const r = line.twCells.find((c) => c.tw === activeKegiatanTw.value)?.row
  if (!r) return
  await setIndikatorInputOpen(r.recordId, r.rowKey, open, { indikatorLabel: r.kodeIk })
}

async function bulkApproveKeys(keys: string[], successLabel: string) {
  if (!keys.length) return
  acting.value = true
  let done = 0
  try {
    for (const key of keys) {
      const r = findRowByKey(key)
      if (!r || r.status !== 'menunggu') continue
      selectedRow.value = r
      catatan.value = ''
      if (await approve()) done++
    }
    bulkSelected.value = new Set()
    if (done) {
      toast.success('Disetujui', `${successLabel} (${done} laporan)`)
    }
  } finally {
    acting.value = false
    selectedRow.value = null
  }
}

async function bulkApprove() {
  await bulkApproveKeys([...bulkSelected.value], 'Terpilih')
}

async function bulkApproveAllAntrian() {
  const keys = reviewQueue.value.map((r) => r.rowKey)
  await bulkApproveKeys(keys, 'Semua antrian')
}

function findRowByKey(rowKey: string) {
  for (const g of groups.value) {
    const hit = g.rows.find((r) => r.rowKey === rowKey)
    if (hit) return hit
  }
  return null
}

const unitFilterOptions = computed(() => {
  const items: { value: string; label: string }[] = [{ value: 'all', label: 'Semua unit' }]
  const seen = new Set<string>(['all'])

  if (isPemantauanSasaranVariant(props.variant) && masterUnits.value.length) {
    for (const n of unitDirectoryNamesForPemantauanVariant(props.variant, masterUnits.value)) {
      const key = n.toLowerCase()
      if (!seen.has(key)) {
        seen.add(key)
        items.push({ value: n, label: n })
      }
    }
  }

  for (const g of groups.value) {
    const n = g.unitLabel.trim()
    const key = n.toLowerCase()
    if (n && !seen.has(key)) {
      seen.add(key)
      items.push({ value: n, label: n })
    }
  }

  return items.sort((a, b) => (a.value === 'all' ? -1 : a.label.localeCompare(b.label, 'id')))
})

const pemantauanListEmptyMessage = computed(() => {
  if (props.readOnly && serverLaporanRowCount.value === -2) {
    return (
      'API laporan server belum aktif (backend lama). Jalankan: npm run backend:stop → backend:build → backend. ' +
      'Lalu buka verifikator (tahun & triwulan sama), refresh super admin.'
    )
  }
  if (props.readOnly && serverLaporanRowCount.value === -1) {
    return 'Memuat data laporan dari server…'
  }
  if (props.readOnly && serverLaporanRowCount.value === 0) {
    return (
      'Database belum punya laporan untuk filter ini. Buka verifikator (tahun & triwulan sama) agar cache ter-upload, ' +
      'lalu Ctrl+F5 di halaman ini.'
    )
  }
  if (props.readOnly && serverLaporanRowCount.value > 0 && !groups.value.some((g) => g.rows.length > 0)) {
    return (
      'Laporan sudah ada di server tetapi daftar kosong. Cek filter tahun/triwulan atau refresh (Ctrl+F5). ' +
      'Jika master sasaran program tidak termuat, muat ulang halaman.'
    )
  }
  if (unitFilter.value !== 'all') {
    const hasUnitInMaster = groups.value.some((g) => groupMatchesUnitFilter(g))
    if (!hasUnitInMaster) {
      return `Belum ada laporan atau indikator siap pemantauan (PK disetujui) untuk ${unitFilter.value} pada tahun ${tahun.value}.`
    }
  }
  return 'Belum ada data pemantauan untuk filter ini.'
})

const filteredGroups = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return groups.value
    .filter((g) => groupMatchesUnitFilter(g))
    .map((g) => ({
      ...g,
      rows: g.rows.filter((r) => {
        if (statusFilter.value === 'belum_lapor') {
          if (r.status !== 'belum' && r.status !== 'draft') return false
        } else if (statusFilter.value !== 'all' && r.status !== statusFilter.value) return false
        if (!q) return true
        return rowMatchesQuery(r, g.unitLabel, q)
      }),
    }))
    .filter((g) => g.rows.length > 0)
})

const totalRows = computed(() => filteredGroups.value.reduce((n, g) => n + g.rows.length, 0))
const menungguCount = computed(() =>
  isPemantauanSasaranVariant(props.variant)
    ? allIndicatorsOnActiveTw.value.filter((r) => r.status === 'menunggu').length
    : countLaporanByStatus(filteredGroups.value, 'menunggu'),
)
const disetujuiCount = computed(() =>
  isPemantauanSasaranVariant(props.variant)
    ? allIndicatorsOnActiveTw.value.filter((r) => r.status === 'disetujui').length
    : countLaporanByStatus(filteredGroups.value, 'disetujui'),
)
const ditolakCount = computed(() =>
  isPemantauanSasaranVariant(props.variant)
    ? allIndicatorsOnActiveTw.value.filter((r) => r.status === 'ditolak').length
    : countLaporanByStatus(filteredGroups.value, 'ditolak'),
)
const belumLaporCount = computed(() =>
  isPemantauanSasaranVariant(props.variant)
    ? allIndicatorsOnActiveTw.value.filter((r) => r.status === 'belum' || r.status === 'draft').length
    : 0,
)

function menungguInGroup(g: VerifikatorLaporanUnitGroup) {
  return g.rows.filter((r) => r.status === 'menunggu').length
}

function rowMatchesQuery(r: VerifikatorLaporanRow, unit: string, q: string) {
  return (
    String(r.recordId).toLowerCase().includes(q)
    || unit.toLowerCase().includes(q)
    || r.indikatorLabel.toLowerCase().includes(q)
    || r.kodeIk.toLowerCase().includes(q)
    || r.triwulanLabel.toLowerCase().includes(q)
    || pemantauanSearchBlob(r as unknown as Record<string, unknown>, props.variant).includes(q)
  )
}

function isExpanded(key: string) {
  return expandedKeys.value.has(key)
}

function toggleGroup(key: string) {
  const next = new Set(expandedKeys.value)
  if (next.has(key)) next.delete(key)
  else next.add(key)
  expandedKeys.value = next
}

function expandAll() {
  const src = isPemantauanSasaranVariant(props.variant) ? sortedKegiatanGroups.value : filteredGroups.value
  expandedKeys.value = new Set(src.map((g) => g.groupKey))
}

function collapseAll() {
  expandedKeys.value = new Set()
}

function autoExpand() {
  expandedKeys.value = new Set(filteredGroups.value.slice(0, 3).map((g) => g.groupKey))
}

function onSelectRow(row: VerifikatorLaporanRow) {
  selectedRow.value = row
  const y = Number(tahun.value)
  const lap =
    integrationLevel.value != null
      ? getLevelLaporan(integrationLevel.value, row.recordId, y, row.triwulan)
      : null
  catatan.value = lap?.catatanVerifikator ?? ''
}

function openKegiatanReview(row: VerifikatorLaporanRow) {
  onSelectRow(row)
  kegiatanScreen.value = 'tinjau'
}

function backToList() {
  kegiatanScreen.value = 'list'
  selectedRow.value = null
  catatan.value = ''
}

function afterKegiatanDecision(goQueue = false) {
  if (!isPemantauanSasaranVariant(props.variant)) return
  if (goQueue && reviewQueue.value.length) {
    const next = reviewQueue.value.find((r) => r.rowKey !== selectedRow.value?.rowKey) ?? reviewQueue.value[0]
    if (next) {
      openKegiatanReview(next)
      return
    }
  }
  backToList()
}

function queueNav(delta: number) {
  const q = reviewQueue.value
  const i = queueIndex.value
  if (!q.length || i < 0) return
  const nx = q[(i + delta + q.length) % q.length]
  if (nx) openKegiatanReview(nx)
}

async function approveThenQueue() {
  if (await approve() && isPemantauanSasaranVariant(props.variant)) afterKegiatanDecision(true)
}

async function rejectThenQueue() {
  await reject()
  if (isPemantauanSasaranVariant(props.variant)) afterKegiatanDecision(true)
}

async function onLaporanUpdatedBySuperAdmin() {
  const y = Number(tahun.value)
  const level = integrationLevel.value
  if (level && Number.isFinite(y)) {
    try {
      await hydrateLevelLaporanFromServer({ tahun: y, level }, { force: true })
    } catch {
      /* cache lokal sudah diperbarui */
    }
  }
  integrationRev.value++
  void refresh()
  if (selectedRow.value) onSelectRow(selectedRow.value)
}

function onEditLaporan() {
  /* panel Kelola membuka VerifikatorPemantauanEditModal */
}

async function onDeleteLaporan() {
  const r = selectedRow.value
  const level = integrationLevel.value
  if (!r || !level) return
  const y = Number(tahun.value)
  if (!Number.isFinite(y)) return
  const ok = window.confirm(
    `Hapus laporan TW ${r.triwulanLabel} untuk ${r.indikatorLabel} (${r.unitLabel})? Tindakan ini menghapus data di server.`,
  )
  if (!ok) return
  acting.value = true
  try {
    const deleted = await deleteLevelLaporanAndCache({
      level,
      recordId: r.recordId,
      tahun: y,
      triwulan: r.triwulan,
      unitKerja: r.unitLabel,
    })
    if (!deleted) {
      toast.error('Laporan tidak dihapus', 'Server tidak menemukan atau tidak mengonfirmasi penghapusan laporan ini.')
      return
    }
    integrationRev.value++
    toast.success('Laporan dihapus', `${r.kodeIk} · TW ${r.triwulan}`)
    backToList()
    void syncVerifierPemantauanCaches()
  } catch (error) {
    console.error('Gagal menghapus laporan:', error)
    toast.error('Gagal menghapus laporan', 'Penghapusan di server gagal. Silakan coba lagi.')
  } finally {
    acting.value = false
  }
}

async function onGlobalInputOpen(open: boolean) {
  await persistGlobalAccess(open)
  if (open) openAllUnitInput()
  else closeAllUnitInput()
}

async function approve() {
  const r = selectedRow.value
  if (!r) return
  acting.value = true
  try {
    if (!VERIFIKATOR_LAPORAN_APPROVE_API) {
      if (integrationLevel.value) {
        const level = integrationLevel.value
        const y = Number(tahun.value)
        const existing = getLevelLaporan(level, r.recordId, y, r.triwulan)
        if (!existing) {
          toast.error('Gagal', 'Laporan tidak ditemukan.')
          return
        }
        const updated = {
          ...existing,
          status: 'approved',
          catatanVerifikator: catatan.value.trim() || undefined,
          updatedAt: new Date().toISOString(),
        } as const
        if (!await syncLevelLaporanToBackendAsync(updated)) {
          toast.error('Gagal menyetujui laporan', 'Server belum mengonfirmasi penyimpanan. Silakan coba lagi.')
          return
        }
        saveLevelLaporan(updated, { sync: false, riwayatActor: 'verifikator' })
        integrationRev.value++
        toast.success(
          'Laporan disetujui',
          'Tersimpan untuk unit & role lain setelah server backend terbaru aktif.',
        )
        if (!isPemantauanSasaranVariant(props.variant) || kegiatanScreen.value !== 'tinjau') selectedRow.value = null
        return true
      }
      toast.info('Setuju', `Laporan ID ${r.recordId} — hubungkan VERIFIKATOR_LAPORAN_APPROVE_API.`)
      return
    }
    await $fetch(VERIFIKATOR_LAPORAN_APPROVE_API, {
      method: 'POST',
      body: { variant: props.variant, recordId: r.recordId, tahun: Number(tahun.value), action: 'approve' },
    })
    toast.success('Laporan disetujui', `ID ${r.recordId}`)
    selectedRow.value = null
    await refresh()
    return true
  } finally {
    acting.value = false
  }
}

async function reject() {
  const r = selectedRow.value
  if (!r || !catatan.value.trim()) {
    toast.error('Catatan wajib', 'Isi catatan saat menolak laporan.')
    return
  }
  acting.value = true
  try {
    if (!VERIFIKATOR_LAPORAN_APPROVE_API) {
      if (integrationLevel.value) {
        const level = integrationLevel.value
        const y = Number(tahun.value)
        patchLevelLaporanStatus(level, r.recordId, y, r.triwulan, {
          status: 'rejected',
          catatanVerifikator: catatan.value.trim(),
        })
        integrationRev.value++
        toast.info('Keputusan tersimpan di browser', 'Permintaan revisi belum tersinkron ke server.')
        if (!isPemantauanSasaranVariant(props.variant) || kegiatanScreen.value !== 'tinjau') selectedRow.value = null
        return
      }
      toast.info('Tolak', `Laporan ID ${r.recordId} — hubungkan API verifikasi laporan.`)
      return
    }
    await $fetch(VERIFIKATOR_LAPORAN_APPROVE_API, {
      method: 'POST',
      body: {
        variant: props.variant,
        recordId: r.recordId,
        tahun: Number(tahun.value),
        action: 'reject',
        catatan: catatan.value.trim(),
      },
    })
    toast.success('Laporan ditolak', `ID ${r.recordId}`)
    selectedRow.value = null
    await refresh()
  } finally {
    acting.value = false
  }
}

watch(tahun, (y) => {
  if (isPemantauanSasaranVariant(props.variant)) backToList()
  else selectedRow.value = null
  bulkSelected.value = new Set()
  void syncVerifierPemantauanCaches()
  const n = Number(y)
  if (Number.isFinite(n)) void loadPemantauanTwCalendar(n)
})

watch(filteredGroups, () => {
  if (!isPemantauanSasaranVariant(props.variant)) autoExpand()
}, { flush: 'post' })

onMounted(() => {
  void syncVerifierPemantauanCaches()
  const y = Number(tahun.value)
  if (Number.isFinite(y)) void loadPemantauanTwCalendar(y)
  const active = Number.isFinite(y) ? activeTriwulanForDate(new Date(), y) : null
  if (active) {
    triwulanFilter.value = active
    activeKegiatanTw.value = active
  }
  if (!isPemantauanSasaranVariant(props.variant)) autoExpand()
})
</script>

<style scoped>
.vk-hero {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 1rem;
  padding: 1rem 1.125rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.625rem;
  background: linear-gradient(135deg, #f8fafc 0%, #fff 70%);
}
.vk-eyebrow {
  margin: 0;
  font-size: 0.625rem;
  font-weight: 700;
  text-transform: uppercase;
  color: #64748b;
}
.vk-title {
  margin: 0.25rem 0 0;
  font-size: 1.375rem;
  font-weight: 700;
}
.vk-sub {
  margin: 0.35rem 0 0;
  font-size: 0.875rem;
  font-weight: 600;
  color: #334155;
}
.vk-note {
  margin: 0.5rem 0 0;
  font-size: 0.75rem;
  color: #64748b;
  max-width: 42rem;
}
.vk-tw-period-fold {
  font-size: 0.8125rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.65rem;
  background: #fff;
  padding: 0.45rem 0.75rem;
  max-width: 22rem;
}
.vk-tw-period-sum {
  cursor: pointer;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  padding: 0.25rem 0;
}
.vk-tw-period-sum::-webkit-details-marker {
  display: none;
}
.vk-tw-period-sum-title {
  font-weight: 800;
  color: #1c4b7d;
  font-size: 0.8125rem;
}
.vk-tw-period-sum-hint {
  font-size: 0.6875rem;
  color: #6a7488;
  font-weight: 500;
  line-height: 1.35;
}
.mp-cal-hint {
  margin: 0 0 0.5rem;
  font-size: 0.75rem;
  color: #6a7488;
}
.mp-cal-hint strong {
  color: #1c4b7d;
}
.vk-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.75rem;
}
.vk-stats--inline .vk-stat {
  padding: 0.5rem 0.75rem;
}
.vk-stats--inline .vk-stat-value {
  font-size: 1.25rem;
}
.vk-stat {
  padding: 0.75rem 1rem;
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
}
.vk-stat-label {
  margin: 0;
  font-size: 0.6875rem;
  font-weight: 600;
  color: #94a3b8;
  text-transform: uppercase;
}
.vk-stat-value {
  margin: 0.25rem 0 0;
  font-size: 1.5rem;
  font-weight: 700;
}
.vk-stat-ok {
  color: #047857;
}
.vk-stat-bad {
  color: #b91c1c;
}
.vk-select {
  font-size: 0.75rem;
  padding: 0.35rem 0.5rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
  background: #fff;
}
.vk-unit-dd {
  min-width: 9rem;
}
.vk-table-panel {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 0.625rem;
  overflow: hidden;
}
.vk-toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  padding: 0.75rem;
  border-bottom: 1px solid #e2e8f0;
  background: #f8fafc;
}
.vk-search {
  flex: 1;
  min-width: 10rem;
  padding: 0.45rem 0.65rem;
  font-size: 0.8125rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
}
.vk-year-dd {
  min-width: 7rem;
}
.unit-meta--wait {
  color: #b45309;
}
.vk-lock-inline {
  flex-shrink: 0;
}
.unit-stack {
  padding: 0.75rem;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  background: #f8fafc;
}
.unit-card {
  border: 1px solid #e2e8f0;
  border-radius: 0.75rem;
  overflow: hidden;
  background: #fff;
}
.unit-card-header {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 0.65rem;
  padding: 0.85rem 1rem;
  border: none;
  background: linear-gradient(90deg, #f8fafc 0%, #fff 100%);
  cursor: pointer;
  text-align: left;
  border-left: 4px solid #0d9488;
}
.unit-card.is-open .unit-chevron {
  transform: rotate(180deg);
}
.unit-chevron {
  transition: transform 0.15s ease;
  color: #64748b;
}
.unit-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2.25rem;
  height: 2.25rem;
  border-radius: 0.5rem;
  background: #ecfdf5;
  color: #0d9488;
}
.unit-head-text {
  flex: 1;
  min-width: 0;
}
.unit-name {
  margin: 0;
  font-size: 0.9375rem;
  font-weight: 700;
}
.unit-meta {
  margin: 0.15rem 0 0;
  font-size: 0.6875rem;
  font-weight: 600;
  color: #94a3b8;
  text-transform: uppercase;
}
.unit-card-body {
  border-top: 1px solid #e2e8f0;
}
.vk-btn-outline,
.vk-btn-xs {
  font-size: 0.8125rem;
  font-weight: 600;
  padding: 0.5rem 0.85rem;
  border-radius: 0.5rem;
  border: 1px solid #e2e8f0;
  background: #fff;
  cursor: pointer;
}
.vk-btn-xs {
  font-size: 0.75rem;
  padding: 0.35rem 0.55rem;
}
.vk-main {
  display: grid;
  grid-template-columns: 1fr;
  gap: 1rem;
}
.vk-crumb {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem;
  padding: 0.65rem 0.85rem;
  border-bottom: 1px solid #e2e8f0;
  font-size: 0.8125rem;
  background: #fff;
}
.vk-crumb-link {
  border: none;
  background: none;
  padding: 0;
  font: inherit;
  font-weight: 600;
  color: var(--sv-brand-700, #2663a3);
  cursor: pointer;
}
.vk-crumb-link.is-current {
  color: #0f172a;
  cursor: default;
}
.vk-crumb-sep {
  color: #cbd5e1;
}
.vk-crumb-here {
  font-weight: 700;
  color: #0f172a;
}
.vk-unit-stage {
  padding: 1rem 1.15rem 1.5rem;
}
.vk-review-stage {
  padding: 0.75rem 1rem 1.5rem;
}
.vk-review-stage :deep(.vk-review-panel--full) {
  position: static;
  max-height: none;
  max-width: 52rem;
  margin: 0 auto;
}
.ref-box {
  padding: 0.5rem;
  border: 1px dashed #e2e8f0;
  border-radius: 0.5rem;
}
.field-label {
  font-size: 0.6875rem;
  font-weight: 600;
  text-transform: uppercase;
  color: #94a3b8;
  margin: 0 0 0.25rem;
}
.mp-hero {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 0.75rem;
}
.mp-hero--pemantauan {
  display: block;
  margin-bottom: 0.65rem;
}
.mp-workspace {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 0.75rem;
  padding: 1rem 1rem 0.85rem;
  margin-bottom: 0.85rem;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
}
.mp-workspace-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.5rem;
  margin-bottom: 0.75rem;
}
.mp-workspace-eyebrow {
  margin: 0;
  font-size: 0.6875rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: #94a3b8;
}
.mp-workspace-cal {
  margin: 0.25rem 0 0;
  font-size: 0.75rem;
  color: #64748b;
}
.mp-workspace-cal strong {
  color: #1d5691;
  font-weight: 700;
}
.mp-workspace-tw-label {
  margin: 0;
  font-size: 1.125rem;
  font-weight: 800;
  color: #1d5691;
}
.mp-tw-strip {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.35rem;
  margin-bottom: 0.85rem;
}
@media (max-width: 900px) {
  .mp-tw-strip {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
.mp-tw-tab {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.15rem;
  padding: 0.55rem 0.65rem;
  border: 1px solid #e8ecf1;
  border-radius: 0.5rem;
  background: #f8fafc;
  cursor: pointer;
  font: inherit;
  color: #334155;
  text-align: left;
  transition: border-color 0.15s, background 0.15s;
}
.mp-tw-tab:hover {
  background: #f1f5f9;
}
.mp-tw-tab.is-on {
  background: #eff6ff;
  border-color: #2663a3;
}
.mp-tw-tab.is-live:not(.is-on) {
  border-color: #93c5fd;
}
.mp-tw-tab-name {
  font-size: 0.8125rem;
  font-weight: 800;
  color: #0f172a;
}
.mp-tw-tab-period {
  font-size: 0.6875rem;
  color: #64748b;
}
.mp-tw-tab-st {
  display: inline-block;
  margin-top: 0.1rem;
  padding: 1px 8px;
  border-radius: 999px;
  font-size: 0.625rem;
  font-weight: 700;
  background: #e2e8f0;
  color: #475569;
}
.mp-tw-tab-st.mp-badge--wait {
  background: #dbeafe;
  color: #1d4ed8;
}
.mp-tw-tab-st.mp-badge--draft,
.mp-tw-tab-st.mp-badge--kosong {
  background: #f1f5f9;
  color: #64748b;
}
.mp-tw-tab-st.mp-badge--rev {
  background: #fee2e2;
  color: #b91c1c;
}
.mp-workspace-kpi-hint {
  margin: 0 0 0.4rem;
  font-size: 0.6875rem;
  color: #94a3b8;
}
.mp-stats-bar {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  border: 1px solid #e8ecf1;
  border-radius: 0.5rem;
  overflow: hidden;
  background: #fafbfc;
}
@media (max-width: 768px) {
  .mp-stats-bar {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
.mp-stat {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.1rem;
  padding: 0.55rem 0.75rem;
  border: none;
  border-right: 1px solid #e8ecf1;
  border-bottom: 1px solid #e8ecf1;
  background: transparent;
  cursor: pointer;
  font: inherit;
  text-align: left;
  color: #475569;
  font-size: 0.6875rem;
  font-weight: 600;
}
.mp-stats-bar .mp-stat:nth-child(4n) {
  border-right: none;
}
@media (max-width: 768px) {
  .mp-stats-bar .mp-stat:nth-child(2n) {
    border-right: none;
  }
  .mp-stats-bar .mp-stat:nth-child(n + 3) {
    border-bottom: none;
  }
}
.mp-stat.is-on {
  background: #eff6ff;
  box-shadow: inset 0 0 0 1px #93c5fd;
}
.mp-stat-n {
  font-size: 1.25rem;
  font-weight: 800;
  line-height: 1.1;
  color: #0f172a;
}
.mp-stat-n--a {
  color: #1d4ed8;
}
.mp-stat-n--r {
  color: #b91c1c;
}
.mp-stat-n--s {
  color: #047857;
}
.mp-prog-compact {
  margin-top: 0.75rem;
}
.mp-prog-compact .mp-prog-bar {
  margin-bottom: 0;
}
.mp-period-admin {
  margin-top: 0.85rem;
  padding-top: 0.75rem;
  border-top: 1px solid #e8ecf1;
}
.mp-period-admin summary {
  cursor: pointer;
  list-style: none;
  font-size: 0.75rem;
  font-weight: 600;
  color: #475569;
  user-select: none;
}
.mp-period-admin summary::-webkit-details-marker {
  display: none;
}
.mp-period-admin summary::before {
  content: '▸ ';
  color: #94a3b8;
}
.mp-period-admin[open] summary::before {
  content: '▾ ';
}
.mp-period-admin[open] summary {
  margin-bottom: 0.65rem;
  color: #1d5691;
}
.mp-title {
  margin: 0;
  font-size: 1.25rem;
  font-weight: 800;
  color: #17233a;
}
.mp-sub {
  margin: 0.35rem 0 0;
  font-size: 0.8125rem;
  color: #6a7488;
  max-width: 42rem;
}
.mp-tws {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
  margin-bottom: 10px;
}
@media (max-width: 700px) {
  .mp-tws {
    grid-template-columns: repeat(2, 1fr);
  }
}
.mp-tw {
  border: 1px solid #e3e7ee;
  background: #fff;
  border-radius: 10px;
  padding: 8px 12px;
  text-align: left;
  cursor: pointer;
  font: inherit;
  color: #17233a;
}
.mp-tw.is-on {
  border-color: #1c4b7d;
  box-shadow: inset 0 -3px 0 #1c4b7d;
}
.mp-tw b {
  display: block;
  font-size: 14px;
}
.mp-tw-period {
  display: block;
  font-size: 11px;
  color: #6a7488;
  margin-top: 2px;
}
.mp-tw-st {
  display: inline-block;
  margin-top: 6px;
  padding: 2px 10px;
  border-radius: 12px;
  font-size: 10px;
  font-weight: 700;
}
.mp-tw-st.mp-badge--wait {
  background: #e5eefc;
  color: #1d5fc4;
}
.mp-tw-st.mp-badge--draft {
  background: #eceff4;
  color: #6a7488;
}
.mp-tw-st.mp-badge--kosong {
  background: #f1f5f9;
  color: #94a3b8;
}
.mp-tw-st.mp-badge--rev {
  background: #fde7ea;
  color: #b42335;
}
.mp-tw-foot {
  display: block;
  font-size: 10px;
  color: #b45309;
  font-weight: 600;
  margin-top: 4px;
}
.mp-tw.is-live {
  border-color: #1c4b7d;
}
.mp-mu {
  color: #6a7488;
  font-size: 12px;
}
.mp-kpi {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
  margin: 10px 0;
}
@media (max-width: 700px) {
  .mp-kpi {
    grid-template-columns: repeat(2, 1fr);
  }
}
.mp-k {
  background: #fff;
  border: 1px solid #e3e7ee;
  border-radius: 10px;
  padding: 8px 12px;
  text-align: left;
  cursor: pointer;
  font: inherit;
  color: #17233a;
}
.mp-k.is-on {
  border-color: #1c4b7d;
}
.mp-k b {
  font-size: 20px;
  display: block;
}
.mp-k--a b {
  color: #1d5fc4;
}
.mp-k--r b {
  color: #b42335;
}
.mp-k--s b {
  color: #0f7a4a;
}
.mp-prog-row {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: #6a7488;
}
.mp-prog-bar {
  height: 6px;
  background: #eceff4;
  border-radius: 4px;
  overflow: hidden;
  margin: 6px 0 12px;
}
.mp-prog-bar i {
  display: block;
  height: 100%;
  background: #0f7a4a;
}
.vk-level--pemantauan {
  width: 100%;
  max-width: none;
  min-width: 0;
}
.vk-level--full-bleed {
  box-sizing: border-box;
  width: 100%;
  max-width: none;
}
.vk-level--pemantauan .vk-table-panel.mp-panel {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 0.625rem;
  overflow: visible;
  min-width: 0;
}
.vk-level--pemantauan .vk-toolbar.mp-flt {
  min-width: 0;
  align-items: center;
  gap: 0.5rem 0.65rem;
}
.mp-flt__main {
  display: flex;
  flex: 1 1 18rem;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  min-width: 0;
}
.mp-flt__search {
  flex: 1 1 10rem;
  min-width: 9rem;
  max-width: 100%;
}
@media (min-width: 900px) {
  .mp-flt__search {
    max-width: 17rem;
  }
}
.mp-flt__controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}
.mp-flt__status {
  min-width: 8.75rem;
  max-width: 11rem;
  padding-top: 0.5rem;
  padding-bottom: 0.5rem;
  border-radius: 0.75rem;
  font-weight: 700;
  color: #334155;
}
.mp-flt__aside {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem;
  margin-left: auto;
}
.vk-level--pemantauan .vk-search.mp-flt__search {
  flex: 1 1 10rem;
  min-width: 0;
  max-width: 100%;
}
.vk-level--pemantauan .unit-stack {
  padding: 0.75rem;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  background: #f8fafc;
  min-width: 0;
}
.mp-panel {
  width: 100%;
  min-width: 0;
}
.mp-antrian-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.65rem 1rem;
  margin: 0 0.75rem 0.65rem;
  padding: 0.65rem 0.85rem;
  border: 1px solid #bfdbfe;
  border-radius: 0.5rem;
  background: #eff6ff;
}
.mp-antrian-copy {
  margin: 0;
  flex: 1 1 16rem;
  font-size: 0.75rem;
  line-height: 1.45;
  color: #1e3a5f;
}
.mp-antrian-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  align-items: center;
}
.mp-antrian-btn {
  padding: 0.35rem 0.65rem;
  font-size: 0.6875rem;
  font-weight: 700;
  border-radius: 0.4rem;
  border: 1px solid #cbd5e1;
  background: #fff;
  color: #0f172a;
  cursor: pointer;
}
.mp-antrian-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
.mp-antrian-btn--ok {
  background: #0f7a4a;
  border-color: #0f7a4a;
  color: #fff;
}
</style>
