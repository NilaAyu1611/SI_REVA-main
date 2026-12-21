<template>
  <div class="vk-level space-y-5 pb-8" :class="{ 'vk-level--ra': isRaLevel, 'vk-level--ra-detail': raDetailActive }">
    <template v-if="!raDetailActive">
      <div v-if="isRaLevel && !isSuperAdminAudience" class="vk-hero vk-hero--ra">
        <div class="vk-hero-ra-main">
          <h1 class="vk-title vk-title--ra">{{ displayTitle }}</h1>
          <p class="vk-hero-ra-meta">
            Tahun {{ tahun }} · <span class="tabular-nums">{{ filteredGroups.length }}</span> unit ·
            <span class="tabular-nums">{{ totalRowsAll }}</span> indikator rencana aksi
          </p>
        </div>
      </div>
      <div v-else class="vk-hero">
        <div>
          <p v-if="displayEyebrow" class="vk-eyebrow">{{ displayEyebrow }}</p>
          <h1 class="vk-title">
            {{ displayTitle }}
            <span class="vk-data-badge">{{ totalRowsAll }} DATA</span>
          </h1>
          <p v-if="heroSubtitle" class="vk-sub">{{ heroSubtitle }}</p>
        </div>
      </div>

      <div class="vk-stats" :class="{ 'vk-stats--ra': isRaLevel }">
        <div class="vk-stat">
          <p class="vk-stat-label">{{ statLabels?.total ?? 'Data' }}</p>
          <p class="vk-stat-value">{{ totalRowsAll }}</p>
        </div>
        <div class="vk-stat">
          <p class="vk-stat-label">{{ statLabels.menunggu }}</p>
          <p class="vk-stat-value">{{ meta.verifyUsulanActive ? stats.menunggu : '—' }}</p>
        </div>
        <div class="vk-stat">
          <p class="vk-stat-label">{{ statLabels.disetujui }}</p>
          <p class="vk-stat-value vk-stat-ok">{{ meta.verifyUsulanActive ? stats.disetujui : '—' }}</p>
        </div>
        <div class="vk-stat">
          <p class="vk-stat-label">{{ statLabels.ditolak }}</p>
          <p class="vk-stat-value vk-stat-bad">{{ meta.verifyUsulanActive ? stats.ditolak : '—' }}</p>
        </div>
      </div>
    </template>

    <div class="vk-main" :class="{ 'has-panel': selectedRow && !raDetailActive }">
    <VerifikatorRencanaAksiReviewPanel
      v-if="raDetailActive && selectedRow"
      layout="page"
      class="ra-detail-shell"
      :row="selectedRow"
      :tahun="tahun"
      :activities="selectedRaActivities"
      v-model:catatan="catatan"
      :acting="acting"
      :approve-disabled="!canApproveSelected"
      :reject-disabled="!canRejectSelected"
      :action-hint="reviewActionHint"
      :manage-activities="isSuperAdminAudience"
      @close="selectedRowKey = null"
      @approve="approve"
      @reject="reject"
    >
      <template v-if="isSuperAdminAudience" #activity-notice>
        <div class="ra-management-notice" role="note">
          <UiAlert variant="info" title="Ketentuan pengelolaan aktivitas">
            <p class="ra-management-notice-text">
              Paket yang telah diajukan atau disetujui tidak dapat diubah. Untuk melakukan perbaikan,
              verifikator perlu menolak paket terlebih dahulu agar dapat diajukan kembali.
            </p>
            <p class="ra-management-notice-text">
              Aktivitas dengan unit kerja atau tahun yang belum diketahui tidak dapat diubah pada halaman ini.
            </p>
          </UiAlert>
        </div>
        <p v-if="rawRencanaAksiError" class="m-2 text-sm text-red-700" role="alert">Gagal memuat aktivitas dari server.</p>
      </template>
      <template v-if="isSuperAdminAudience" #activity-description="{ activity }">
        <textarea v-if="adminEditId === activity.id" v-model="adminEditText" rows="3" class="w-full rounded border border-slate-300 p-2" aria-label="Uraian aktivitas" />
        <template v-else>{{ activity.uraian }}</template>
        <p v-if="!adminActivityHasScope(activity.id)" class="m-0 text-xs text-amber-700">Tahun atau unit aktivitas tidak sesuai atau belum diketahui.</p>
      </template>
      <template v-if="isSuperAdminAudience" #activity-actions="{ activity }">
        <div v-if="adminEditId === activity.id" class="flex flex-wrap gap-2">
          <button type="button" class="vk-btn-xs" :disabled="adminSaving" @click="saveAdminActivity(activity.id)">Simpan</button>
          <button type="button" class="vk-btn-xs" :disabled="adminSaving" @click="adminEditId = null">Batal</button>
        </div>
        <div v-else class="flex flex-wrap gap-2">
          <button type="button" class="vk-btn-xs" :disabled="!canManageAdminActivity(activity.id)" @click="startAdminEdit(activity)">Ubah</button>
          <button type="button" class="vk-btn-xs" :disabled="!canManageAdminActivity(activity.id)" @click="adminDeleteId = activity.id">Hapus</button>
        </div>
      </template>
    </VerifikatorRencanaAksiReviewPanel>
    <section v-show="!raDetailActive" class="vk-table-panel">
      <div
        class="vk-toolbar"
        :class="{
          'vk-toolbar--ra': isRaLevel,
          'vk-toolbar--sa-pk': superAdminPkToolbar,
        }"
      >
        <template v-if="isRaLevel">
          <div class="vk-filter-grid">
            <input
              v-model="searchQuery"
              type="search"
              class="vk-search"
              placeholder="Cari unit, kode, indikator…"
            />
            <FilterDropdown
              v-model="unitFilter"
              :options="unitFilterOptions"
              :icon="IconBuilding"
              placeholder="Semua unit"
              class="vk-unit-dd"
            />
            <FilterDropdown
              v-model="tahun"
              :options="yearOptions"
              :icon="IconCalendarEvent"
              placeholder="Tahun"
              class="vk-year-dd"
            />
            <select v-if="isSuperAdminAudience" v-model="raLevelFilter" class="vk-select" aria-label="Level sasaran">
              <option value="all">Semua level</option>
              <option value="strategis">Strategis (SS)</option>
              <option value="program">Program (SP)</option>
              <option value="kegiatan">Kegiatan (SK)</option>
            </select>
            <select v-if="meta.verifyUsulanActive" v-model="statusFilter" class="vk-select vk-select--status">
              <option value="all">Semua status</option>
              <option value="menunggu_pk">Menunggu target PK</option>
              <option value="diusulkan">Menunggu verifikasi</option>
              <option value="disetujui">Disetujui</option>
              <option value="ditolak">Ditolak</option>
              <option value="belum">Belum diusulkan</option>
              <option value="draft">Draft</option>
            </select>
          </div>
          <div class="vk-action-bar">
            <div class="vk-action-group">
              <span class="vk-action-label">Daftar unit</span>
              <button type="button" class="vk-btn-xs" @click="expandAll">Buka semua</button>
              <button type="button" class="vk-btn-xs" @click="collapseAll">Tutup semua</button>
            </div>
            <div class="vk-action-group">
              <NuxtLink v-if="isSuperAdminAudience" :to="adminAddLink" class="vk-btn-add-ra">
                <IconPlus :size="16" aria-hidden="true" />
                Tambah rencana aksi
              </NuxtLink>
              <span v-if="!isSuperAdminAudience" class="vk-action-label">Input unit</span>
              <VerifikatorInputLockButton
                v-if="!isSuperAdminAudience"
                lock-scope="global"
                :open="allRowsOpen"
                :show-label="true"
                @update:open="onGlobalInputOpen"
              />
              <button
                v-if="meta.verifyUsulanActive"
                type="button"
                class="vk-btn-xs vk-btn-sync vk-btn-reload"
                :disabled="syncingPk"
                :title="pkReloadTitle"
                :aria-label="pkReloadTitle"
                @click="pullPkFromDatabase({ userInitiated: true })"
              >
                <IconRefresh :size="16" :class="{ 'vk-spin': syncingPk }" aria-hidden="true" />
              </button>
            </div>
          </div>
        </template>
        <template v-else>
          <button
            v-if="superAdminPkToolbar"
            type="button"
            class="vk-btn-add-usulan vk-toolbar-sa-add"
            @click="focusManualUsulanAdd"
          >
            + Tambah usulan
          </button>
          <div class="vk-toolbar-filters">
            <input
              v-model="searchQuery"
              type="search"
              class="vk-search"
              placeholder="Cari kode IK, unit, sasaran, indikator…"
            />
            <FilterDropdown
              v-model="unitFilter"
              :options="unitFilterOptions"
              :icon="IconBuilding"
              placeholder="Unit"
              class="vk-unit-dd"
            />
            <FilterDropdown
              v-model="tahun"
              :options="yearOptions"
              :icon="IconCalendarEvent"
              placeholder="Tahun"
              class="vk-year-dd"
            />
            <select v-if="meta.verifyUsulanActive" v-model="statusFilter" class="vk-select">
              <option value="all">Semua yang ada usulan</option>
              <option v-if="isSuperAdminAudience" value="master">Semua indikator (master)</option>
              <option value="diusulkan">Diusulkan</option>
              <option value="disetujui">Disetujui</option>
              <option value="ditolak">Ditolak</option>
              <option value="belum">Belum ada usulan</option>
              <option value="draft">Draft</option>
            </select>
            <div class="vk-expand-btns">
              <VerifikatorInputLockButton
                v-if="!isSuperAdminAudience"
                lock-scope="global"
                :open="allRowsOpen"
                show-label
                @update:open="onGlobalInputOpen"
              />
              <button type="button" class="vk-btn-xs" @click="expandAll">Buka semua unit</button>
              <button type="button" class="vk-btn-xs" @click="collapseAll">Tutup semua unit</button>
              <button
                v-if="(props.level === 'program' || props.level === 'kegiatan') && meta.verifyUsulanActive"
                type="button"
                class="vk-btn-xs vk-btn-sync vk-btn-reload"
                :disabled="syncingPk"
                :title="pkReloadTitle"
                :aria-label="pkReloadTitle"
                @click="pullPkFromDatabase({ userInitiated: true })"
              >
                <IconRefresh :size="16" :class="{ 'vk-spin': syncingPk }" aria-hidden="true" />
              </button>
            </div>
          </div>
        </template>
      </div>

      <div v-if="loading || (isRaLevel && !raPaketApiLoaded && !raPaketLoadError)" class="p-8 text-center text-sm text-slate-500">Memuat data…</div>
      <div v-else-if="isRaLevel && raPaketLoadError" class="vk-empty">
        <p class="vk-empty-title">Gagal memuat status rencana aksi</p>
        <p class="vk-empty-text">Periksa koneksi ke server, lalu gunakan tombol muat ulang.</p>
      </div>
      <div v-else-if="!filteredGroups.length" class="vk-empty">
        <p class="vk-empty-title">Tidak ada data</p>
        <p class="vk-empty-text">
          <template v-if="isRaLevel && statusFilter === 'diusulkan'">
            Tidak ada aktivitas yang menunggu verifikasi. Ubah filter status atau tahun.
          </template>
          <template v-else-if="isRaLevel">
            Tidak ada indikator rencana aksi pada filter ini.
          </template>
          <template v-else-if="statusFilter === 'master'">
            Tidak ada baris master untuk filter ini.
          </template>
          <template v-else>
            Tidak ada usulan target PK pada filter ini.
          </template>
        </p>
      </div>
      <div v-else class="unit-stack">
        <article
          v-for="group in filteredGroups"
          :key="group.groupKey"
          class="unit-card"
          :class="{ 'is-open': isExpanded(group.groupKey) }"
        >
          <div class="unit-card-header-row">
            <button
              type="button"
              class="unit-card-header"
              @click="toggleGroup(group.groupKey)"
            >
              <span class="unit-chevron"><IconChevronDown :size="20" stroke-width="2" /></span>
              <span class="unit-icon" aria-hidden="true"><IconBuilding :size="20" /></span>
              <div class="unit-head-text">
                <p class="unit-name">{{ group.unitLabel }}</p>
                <p class="unit-meta">
                  {{ group.rows.length }} indikator · {{ sasaranCount(group) }} sasaran · {{ tahun }}
                </p>
              </div>
            </button>
            <VerifikatorInputLockButton
              v-if="!isSuperAdminAudience"
              class="unit-lock"
              :open="unitInputOpenForGroup(group)"
              :unit-label="group.unitLabel"
              @update:open="(v) => onUnitInputOpen(group, v)"
            />
          </div>
          <div v-if="isExpanded(group.groupKey)" class="unit-card-body">
            <VerifikatorRencanaAksiUnitPreviewTable
              v-if="props.level === 'rencana-aksi'"
              :rows="group.rows"
              :tahun="tahun"
              :selected-row-key="selectedRow?.rowKey ?? null"
              :show-input-column="!isSuperAdminAudience"
              :has-unknown-activity-year="isSuperAdminAudience ? hasUnknownRaYear : undefined"
              :is-indikator-input-open="(row) => indikatorInputOpenForRow(group, row)"
              @select="onSelectRow"
              @toggle-indikator="(row, open) => onIndikatorInputOpen(group, row, open)"
            />
            <VerifikatorUnitPreviewTable
              v-else
              :rows="group.rows"
              :tahun="tahun"
              :selected-row-key="selectedRow?.rowKey ?? null"
              :show-link-column="meta.verifyUsulanActive"
              :show-input-column="!isSuperAdminAudience"
              :is-indikator-input-open="(row) => indikatorInputOpenForRow(group, row)"
              @select="onSelectRow"
              @toggle-indikator="(row, open) => onIndikatorInputOpen(group, row, open)"
            />
          </div>
        </article>
      </div>
    </section>
    <MasterConfirmDialog
      v-if="isSuperAdminAudience && isRaLevel"
      :open="adminDeleteId !== null"
      title="Hapus aktivitas?"
      message="Aktivitas ini akan dihapus."
      hint="Entri pemantauan/laporan yang terhubung juga ikut terhapus."
      confirm-text="Ya, hapus"
      :loading="adminSaving"
      @update:open="(open) => { if (!open) adminDeleteId = null }"
      @confirm="deleteAdminActivity"
    />

    <SuperAdminPkReviewPanel
      v-if="selectedRow && isSuperAdminAudience && (props.level === 'kegiatan' || props.level === 'program')"
      :key="`${selectedRow.rowKey}-${tahun}`"
      :level="props.level === 'program' ? 'program' : 'kegiatan'"
      :row="selectedRow"
      :tahun="String(tahun)"
      @close="selectedRowKey = null"
      @saved="onAdminPkChanged"
      @deleted="onAdminPkChanged"
    />

    <VerifikatorReviewPanel
      v-else-if="selectedRow && props.level !== 'rencana-aksi'"
      title="Tinjau usulan"
      :subtitle="`${selectedRow.unitLabel} · ${selectedRow.sasaranKode}`"
      :record-id="selectedRow.recordId"
      v-model:catatan="catatan"
      :acting="acting"
      :approve-disabled="!canApproveSelected"
      :reject-disabled="!canRejectSelected"
      :action-hint="reviewActionHint"
      :api-hint="meta.verifyUsulanActive ? undefined : 'Setuju/tolak aktif setelah API usulan level ini dihubungkan.'"
      @close="selectedRowKey = null"
      @approve="approve"
      @reject="reject"
    >
      <template #before-actions>
        <p v-if="selectedRow.indikatorKode" class="review-ik-pill">
          <span class="ik-pill">{{ selectedRow.indikatorKode }}</span>
          <span class="review-ss-kode">{{ selectedRow.sasaranKode }}</span>
        </p>
        <p class="review-ind-title">{{ selectedRow.indikatorLabel }}</p>
        <div class="review-metrics">
          <div class="review-metric">
            <span class="review-metric-label">Baseline</span>
            <span class="review-metric-val">
              {{ baselinePanelText }}
              <span v-if="selectedBaselineSumberLabel" class="review-bl-src">{{ selectedBaselineSumberLabel }}</span>
            </span>
          </div>
          <div class="review-metric">
            <span class="review-metric-label">Target Renstra {{ tahun }}</span>
            <span class="review-metric-val">{{ selectedRow.targetDisplay }}</span>
          </div>
          <div class="review-metric">
            <span class="review-metric-label">Target PK</span>
            <span class="review-metric-val">{{ selectedRow.usulanDisplay }}</span>
          </div>
        </div>
        <p class="review-status-line">
          <span class="review-status-pill">{{ selectedRow.statusLabel }}</span>
        </p>
        <div v-if="selectedRow.hasBaselineLink" class="review-link-block">
          <span class="review-link-label">Link kertas kerja baseline</span>
          <a
            :href="selectedRow.baselineLinkReferensi"
            class="text-blue-700 underline break-all"
            target="_blank"
            rel="noopener noreferrer"
          >{{ selectedRow.baselineLinkReferensi }}</a>
        </div>
        <div v-if="selectedRow.hasLink" class="review-link-block">
          <span class="review-link-label">Link kertas kerja usulan PK</span>
          <a
            :href="selectedRow.linkReferensi"
            class="text-blue-700 underline break-all"
            target="_blank"
            rel="noopener noreferrer"
          >{{ selectedRow.linkReferensi }}</a>
        </div>
        <p v-else-if="!selectedRow.hasLink && !selectedRow.hasBaselineLink" class="review-link-muted">Belum ada link kertas kerja.</p>
        <KegiatanPkUsulanRiwayat
          v-if="props.level === 'kegiatan' && meta.verifyUsulanActive"
          class="review-history-panel"
          :indikator-kinerja-id="selectedHistoryIndikatorId"
          :pk-usulan-id="selectedHistoryPkUsulanId"
          :unit-kerja-id="selectedHistoryUnitId"
          :tahun="Number(tahun)"
          :refresh-token="historyRefreshToken"
          audience="verifikator"
        />
      </template>
    </VerifikatorReviewPanel>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch, onMounted, onUnmounted } from 'vue'
import { useRoute } from 'vue-router'
import { IconBuilding, IconCalendarEvent, IconChevronDown, IconPlus, IconRefresh } from '@tabler/icons-vue'
import UiAlert from '@/components/UI/UiAlert.vue'
import FilterDropdown from '@/components/FilterDropdown.vue'
import MasterConfirmDialog from '@/components/UI/MasterConfirmDialog.vue'
import { extractApiErrorMessage } from '@/utils/apiErrorMessage'
import {
  parseRencanaAksiApiList,
  rencanaAksiAnchorKind,
  rencanaAksiIndikatorKinerjaIdKegiatan,
  rencanaAksiIndikatorProgramId,
  rencanaAksiIndikatorStrategisId,
} from '@/utils/masterRencanaAksiRows'
import { adminRaActivityMatchesScope, adminRaPackageEditable } from '@/utils/superAdminRaActivity'
import VerifikatorInputLockButton from '@/components/verifikator/VerifikatorInputLockButton.vue'
import KegiatanPkUsulanRiwayat from '@/components/kinerja/KegiatanPkUsulanRiwayat.vue'
import SuperAdminPkReviewPanel from '@/components/superadmin/SuperAdminPkReviewPanel.vue'
import VerifikatorReviewPanel from '@/components/verifikator/VerifikatorReviewPanel.vue'
import VerifikatorRencanaAksiReviewPanel from '@/components/verifikator/VerifikatorRencanaAksiReviewPanel.vue'
import VerifikatorRencanaAksiUnitPreviewTable from '@/components/verifikator/VerifikatorRencanaAksiUnitPreviewTable.vue'
import VerifikatorUnitPreviewTable from '@/components/verifikator/VerifikatorUnitPreviewTable.vue'
import { useVerifikatorLevelInputAccess } from '~/composables/useVerifikatorLevelInputAccess'
import { unitInputAccessKey } from '@/utils/verifikatorInputAccessKeys'
import {
  VERIFIKATOR_PERENCANAAN_LEVEL,
  type VerifikatorPerencanaanLevelKey,
} from '@/constants/verifikatorPerencanaanLevel'
import { getRenstraDefaultYear } from '@/utils/masterSasaranDisplay'
import { useRenstraPeriodScope } from '@/composables/useRenstraPeriodScope'
import {
  buildKegiatanPreviewByUnit,
  buildProgramPreviewByUnit,
  type VerifikatorPreviewUnitGroup,
  type VerifikatorPreviewUnitRow,
} from '@/utils/verifikatorLevelPreviewRows'
import { resolveRaPlanningLevelFromPreviewRow } from '@/utils/raPlanningLevel'
import {
  buildRencanaAksiIndikatorPreviewByUnit,
  computeRaPaketStats,
  fetchRaActivityLinesForPreviewRow,
  mergeRaPaketIntoRows,
  overlayRaPaketApiOnPreviewRow,
  resolveRaPaketStatusForPreviewRow,
  resolveRaPaketUnitKerjaIdForPreviewRow,
  recordRaPaketVerifierDecision,
  rencanaAksiLinesForIndikator,
  resolveRaActivityLinesForIndikator,
  rowMatchesRaPaketStatus,
  verifikatorRaRowMatchesFilter,
} from '@/utils/rencanaAksiPaketIntegration'
import { getRaPaketUsulanFromStore, raPaketStoreRecordId } from '@/utils/raPaketRecordId'
import { VERIFIKATOR_LEVEL_USULAN_APPROVE_API } from '~/composables/useVerifikatorLevelUsulan'
import { useToast } from '#imports'
import {
  computeLevelUsulanStats,
  mergeLevelUsulanIntoRows,
} from '@/utils/mergeLevelUsulanPreview'
import {
  getLevelPkUsulan,
  patchLevelPkStatus,
  saveLevelPkUsulan,
  type LevelRencanaAksiLine,
} from '@/utils/kinerjaIntegrationStore'
import { useKinerjaIntegrationSync } from '~/composables/useKinerjaIntegrationSync'
import {
  apiApproveKegiatanPk,
  apiRejectKegiatanPk,
  hydrateKegiatanPkFromApi,
  kegiatanPkApiMessage,
  mapApiRowToLevelRecord,
  resolveKegiatanIndikatorIdForApi,
} from '@/utils/kegiatanPkUsulanApi'
import {
  apiApproveProgramPk,
  apiRejectProgramPk,
  hydrateProgramPkFromApi,
  mapApiRowToLevelRecord as mapProgramApiRowToLevelRecord,
  programPkApiMessage,
  resolveProgramIndikatorIdForApi,
  upsertProgramPkApiRow,
  type ProgramPkUsulanApiRow,
} from '@/utils/programPkUsulanApi'
import { hydrateStrategisPkFromApi } from '@/utils/strategisPkUsulanApi'
import {
  apiDecideRaPaketWithBackfill,
  hydrateRaPaketFromApi,
  mapRaPaketApiRowToLevelRecord,
  raPaketAnchorIndikatorId,
  RA_PAKET_USULAN_API,
  raPaketApiMessage,
  type RaPaketUsulanApiRow,
  type RaPlanningLevel,
} from '@/utils/raPaketUsulanApi'
import { overlayProgramPkFromApi } from '@/utils/verifikatorProgramPkOverlay'
import {
  enrichRowsWithBaselineAcuan,
  fetchPemantauanCapaianForLevel,
} from '@/utils/verifikatorBaselineAcuan'
import { usePlanningBaselineManualOverridesAllUnits } from '@/composables/usePlanningBaselineManualOverrides'
import type { PlanningBaselineLevel } from '@/utils/planningBaselineResolve'
import { pkUsulanStoreRecordId } from '@/utils/kinerjaPkRecordId'
import { resolveUnitKerjaIdFromLabel, type UnitKerjaRow } from '@/utils/sasaranUnitFilter'
import { verifikatorPreviewRowHasUsulan } from '@/utils/verifikatorUsulanVisibility'
import {
  injectKegiatanPkOrphansIntoGroups,
  overlayKegiatanPkFromApi,
} from '@/utils/verifikatorKegiatanPkOverlay'
import type { KegiatanPkUsulanApiRow } from '@/utils/kegiatanPkUsulanApi'

const props = withDefaults(
  defineProps<{
    level: Exclude<VerifikatorPerencanaanLevelKey, 'strategis'>
    /** Super admin: tampilan lintas unit (baseline, usulan, link) sama verifikator. */
    audience?: 'verifikator' | 'super_admin'
  }>(),
  { audience: 'verifikator' },
)

const meta = computed(
  () =>
    VERIFIKATOR_PERENCANAAN_LEVEL[props.level] ??
    VERIFIKATOR_PERENCANAAN_LEVEL['rencana-aksi'],
)
const isSuperAdminAudience = computed(() => props.audience === 'super_admin')

/** Super Admin PK (SS/SP/SK): tombol tambah di baris terpisah di atas filter. */
const superAdminPkToolbar = computed(
  () =>
    isSuperAdminAudience.value &&
    !isRaLevel.value &&
    meta.value.verifyUsulanActive &&
    props.level !== 'rencana-aksi',
)
const toast = useToast()
const route = useRoute()
const { data: unitDirectory } = useFetch<UnitKerjaRow[]>('/api/unit-kerja', {
  lazy: true,
  default: () => [],
})

function enrichGroupsWithUnitKerjaId(groups: VerifikatorPreviewUnitGroup[]): VerifikatorPreviewUnitGroup[] {
  const units = unitDirectory.value ?? []
  return groups.map((g) => ({
    ...g,
    rows: g.rows.map((r) => ({
      ...r,
      unitKerjaId:
        r.unitKerjaId ??
        resolveUnitKerjaIdFromLabel(g.unitLabel, units) ??
        resolveUnitKerjaIdFromLabel(r.unitLabel, units),
    })),
  }))
}
const searchQuery = ref('')
const unitFilter = ref('all')
const statusFilter = ref('all')
const raLevelFilter = ref('all')

const propsWithAudience = props
if (propsWithAudience.audience === 'super_admin') {
  statusFilter.value = 'master'
}

const isRaLevel = computed(() => props.level === 'rencana-aksi')

watch(
  () => props.level,
  () => {
    statusFilter.value = 'all'
  },
  { immediate: true },
)
const tahun = ref(getRenstraDefaultYear())
const adminAddLink = computed(() => `/${route.params.slug}/rencana-aksi/add?tahun=${tahun.value}`)
const { yearOptions, canMutateRenstraData } = useRenstraPeriodScope()
/** Buka/tutup kartu unit — object reactive agar UI accordion selalu ikut klik. */
const expandedByKey = reactive<Record<string, boolean>>({})
const selectedRowKey = ref<string | null>(null)
const selectedRow = computed((): VerifikatorPreviewUnitRow | null => {
  void integrationRev.value
  const key = selectedRowKey.value
  if (!key) return null
  for (const g of groups.value) {
    const hit = g.rows.find((r) => r.rowKey === key)
    if (hit) return hit
  }
  return null
})

/** RA: layar penuh tinjau aktivitas (bukan panel samping). */
const raDetailActive = computed(
  () => props.level === 'rencana-aksi' && !!selectedRow.value,
)
const catatan = ref('')
const acting = ref(false)
const integrationRev = ref(0)
const kegiatanPkApiRows = ref<KegiatanPkUsulanApiRow[]>([])
const programPkApiRows = ref<ProgramPkUsulanApiRow[]>([])
const raPaketApiRows = ref<RaPaketUsulanApiRow[]>([])
const raPaketApiLoaded = ref(false)
const raPaketLoadError = ref(false)
const syncingPk = ref(false)
const pkReloadTitle = computed(() =>
  syncingPk.value
    ? 'Memuat ulang…'
    : props.level === 'rencana-aksi'
      ? 'Muat ulang paket PK dan rencana aksi dari server'
      : 'Muat ulang usulan PK dari server',
)
const historyRefreshToken = ref(0)
const capaianByIndikator = ref<Map<number, number>>(new Map())
const baselineAcuanYear = computed(() => {
  const y = Number(tahun.value)
  return Number.isFinite(y) ? y - 1 : '—'
})
const tahunRef = computed(() => String(tahun.value))
const planningBaselineLevel = computed((): PlanningBaselineLevel =>
  props.level === 'program' ? 'program' : 'kegiatan',
)
const { manualByKey, refreshPlanningBaselineOverrides } = usePlanningBaselineManualOverridesAllUnits(
  tahunRef,
  planningBaselineLevel,
)

const scopeKey = computed(() => `${props.level}-${tahun.value}`)
const {
  allRowsOpen,
  isUnitInputOpen,
  isIndikatorInputOpen,
  setUnitInputOpen,
  persistIndikatorAccess,
  reloadInputAccess,
  closeAllUnitInput,
  openAllUnitInput,
  persistGlobalAccess,
} = useVerifikatorLevelInputAccess(scopeKey)

function unitAccessKeyForGroup(g: VerifikatorPreviewUnitGroup): string {
  const id = g.rows[0]?.unitKerjaId
  return g.groupKey || unitInputAccessKey(id, g.unitLabel)
}

function unitInputOpenForGroup(g: VerifikatorPreviewUnitGroup): boolean {
  return isUnitInputOpen(unitAccessKeyForGroup(g))
}

async function onUnitInputOpen(g: VerifikatorPreviewUnitGroup, open: boolean) {
  try {
    if (await setUnitInputOpen(unitAccessKeyForGroup(g), open, { confirm: false, unitLabel: g.unitLabel })) {
      toast.info(open ? 'Input dibuka' : 'Input dikunci', g.unitLabel)
    }
  } catch (error) {
    toast.error('Gagal memperbarui akses input', raPaketApiMessage(error))
  }
}

function inputRecordIdForRow(row: VerifikatorPreviewUnitRow): number | string {
  if (props.level !== 'rencana-aksi') return row.recordId
  return raPaketStoreRecordId(resolveRaPlanningLevelFromPreviewRow(row), row.recordId, row.unitKerjaId)
}

function indikatorInputOpenForRow(
  g: VerifikatorPreviewUnitGroup,
  row: VerifikatorPreviewUnitRow,
): boolean {
  return isIndikatorInputOpen(
    row.unitKerjaId ?? g.rows[0]?.unitKerjaId,
    g.unitLabel,
    inputRecordIdForRow(row),
    row.rowKey,
  )
}

async function onIndikatorInputOpen(
  g: VerifikatorPreviewUnitGroup,
  row: VerifikatorPreviewUnitRow,
  open: boolean,
) {
  try {
    await persistIndikatorAccess(inputRecordIdForRow(row), row.rowKey, open, {
      confirm: false,
      indikatorLabel: row.indikatorKode || row.indikatorLabel,
    })
  } catch (error) {
    toast.error('Gagal memperbarui akses input', raPaketApiMessage(error))
  }
}

async function onGlobalInputOpen(open: boolean) {
  try {
    await persistGlobalAccess(open, { confirm: false })
    if (open) {
      await openAllUnitInput()
      toast.success('Input dibuka', 'Semua unit dapat mengirim usulan.')
    } else {
      await closeAllUnitInput()
      toast.info('Input dikunci', 'Semua unit tidak dapat mengirim usulan baru.')
    }
  } catch (error) {
    await reloadInputAccess()
    toast.error('Gagal memperbarui akses input', raPaketApiMessage(error))
  }
}

const { data: raw, pending: loading, refresh } = useFetch(
  () => meta.value.fetchPath ?? null,
  { lazy: true, default: () => [] },
)

const { data: rawRencanaAksi, error: rawRencanaAksiError, refresh: refreshRencanaAksi } = useFetch(
  () => (props.level === 'rencana-aksi' ? '/api/rencana-aksi' : null),
  { lazy: true, default: () => [] },
)

const unknownRaYearScopes = computed(() => {
  const keys = new Set<string>()
  for (const activity of parseRencanaAksiApiList(rawRencanaAksi.value)) {
    if (Number(activity.tahun) > 0) continue
    const level = rencanaAksiAnchorKind(activity)
    const indicator = level === 'strategis' ? rencanaAksiIndikatorStrategisId(activity)
      : level === 'program' ? rencanaAksiIndikatorProgramId(activity)
        : rencanaAksiIndikatorKinerjaIdKegiatan(activity)
    const unit = Number(activity.unitKerjaId ?? activity.unit_kerja_id)
    if (indicator > 0 && unit > 0) keys.add(`${level}:${indicator}:${unit}`)
  }
  return keys
})

function hasUnknownRaYear(row: VerifikatorPreviewUnitRow): boolean {
  return unknownRaYearScopes.value.has(
    `${resolveRaPlanningLevelFromPreviewRow(row)}:${row.recordId}:${Number(row.unitKerjaId)}`,
  )
}

const detailRaLines = ref<LevelRencanaAksiLine[]>([])
let detailRaLoadToken = 0

async function loadDetailRaActivities(row: VerifikatorPreviewUnitRow) {
  const token = ++detailRaLoadToken
  detailRaLines.value = []
  if (props.level !== 'rencana-aksi') return
  try {
    const lines = await fetchRaActivityLinesForPreviewRow(row, tahun.value)
    if (token !== detailRaLoadToken) return
    detailRaLines.value = lines
  } catch (error) {
    if (token !== detailRaLoadToken) return
    console.error('[rencana-aksi] gagal memuat aktivitas', error)
    toast.error('Gagal memuat aktivitas', 'Periksa koneksi backend dan muat ulang data.')
  }
}

const { data: rawSasaranStrategis } = useFetch(
  () => (props.level === 'rencana-aksi' ? '/api/sasaran-strategis' : null),
  { lazy: true, default: () => [] },
)

const { data: rawSasaranProgramRa } = useFetch(
  () => (props.level === 'rencana-aksi' ? '/api/sasaran-program' : null),
  { lazy: true, default: () => [] },
)

function buildGroups(): VerifikatorPreviewUnitGroup[] {
  try {
    return buildGroupsInner()
  } catch (e) {
    console.error('[vk-level] buildGroups failed', e)
    return []
  }
}

function buildGroupsInner(): VerifikatorPreviewUnitGroup[] {
  if (props.level === 'rencana-aksi' && !raPaketApiLoaded.value) return []
  void integrationRev.value
  void manualByKey.value
  void kegiatanPkApiRows.value.length
  void programPkApiRows.value.length
  void raPaketApiRows.value.length
  const rawVal = raw.value
  let base: VerifikatorPreviewUnitGroup[]
  switch (props.level) {
    case 'program':
      base = buildProgramPreviewByUnit(rawVal, tahun.value)
      break
    case 'kegiatan':
      base = buildKegiatanPreviewByUnit(rawVal, tahun.value)
      break
    case 'rencana-aksi':
      base = buildRencanaAksiIndikatorPreviewByUnit(rawVal, rawRencanaAksi.value, tahun.value, {
        ssRaw: rawSasaranStrategis.value,
        spRaw: rawSasaranProgramRa.value,
        kegiatanPkApiRows: kegiatanPkApiRows.value,
        programPkApiRows: programPkApiRows.value,
        raPaketApiRows: raPaketApiRows.value,
      })
      if (kegiatanPkApiRows.value.length) {
        base = overlayKegiatanPkFromApi(base, kegiatanPkApiRows.value, tahun.value, rawVal)
      }
      const allRows = mergeRaPaketIntoRows(base.flatMap((group) => group.rows), rawRencanaAksi.value, tahun.value)
      let rowOffset = 0
      return base.map((g) => {
        let rows = allRows.slice(rowOffset, rowOffset + g.rows.length)
        rowOffset += g.rows.length
        rows = rows.map((row) => ({
          ...overlayRaPaketApiOnPreviewRow(row, raPaketApiRows.value, tahun.value),
          raCount: row.raCount,
        }))
        rows = enrichRowsWithBaselineAcuan(
          'kegiatan',
          rows,
          capaianByIndikator.value,
          manualByKey.value,
        )
        rows = rows.map((row) => ({
          ...row,
          rowKey: `ra-paket-${resolveRaPlanningLevelFromPreviewRow(row)}-${row.recordId}-${row.unitKerjaId ?? g.groupKey ?? g.unitLabel}`,
        }))
        return { ...g, rows }
      })
    default:
      return []
  }
  if (props.level === 'program' || props.level === 'kegiatan') {
    base = enrichGroupsWithUnitKerjaId(base)
  }
  let merged = base.map((g) => ({
    ...g,
    rows: mergeLevelUsulanIntoRows(props.level, g.rows, tahun.value),
  }))
  if (props.level === 'program') {
    merged = overlayProgramPkFromApi(
      merged,
      programPkApiRows.value,
      tahun.value,
      unitDirectory.value ?? [],
    )
  }
  if (props.level === 'kegiatan' && kegiatanPkApiRows.value.length) {
    merged = overlayKegiatanPkFromApi(merged, kegiatanPkApiRows.value, tahun.value, rawVal)
    merged = injectKegiatanPkOrphansIntoGroups(merged, tahun.value, kegiatanPkApiRows.value, rawVal)
  }
  if (props.level === 'program' || props.level === 'kegiatan') {
    merged = merged.map((g) => ({
      ...g,
      rows: enrichRowsWithBaselineAcuan(
        props.level,
        g.rows,
        capaianByIndikator.value,
        manualByKey.value,
      ),
    }))
  }
  return merged
}

async function refreshBaselineAcuan() {
  if (props.level !== 'program' && props.level !== 'kegiatan' && props.level !== 'rencana-aksi') {
    capaianByIndikator.value = new Map()
    return
  }
  const y = Number(baselineAcuanYear.value)
  if (!Number.isFinite(y)) {
    capaianByIndikator.value = new Map()
    return
  }
  const level = props.level === 'rencana-aksi' ? 'kegiatan' : props.level
  capaianByIndikator.value = await fetchPemantauanCapaianForLevel(level, y)
  await refreshPlanningBaselineOverrides()
  integrationRev.value++
}

const groups = computed((): VerifikatorPreviewUnitGroup[] => buildGroups())

useKinerjaIntegrationSync(() => {
  integrationRev.value++
})

const displayEyebrow = computed(() =>
  props.audience === 'super_admin' ? '' : 'Verifikator · Perencanaan',
)

const displayTitle = computed(() => {
  if (props.audience === 'super_admin') {
    switch (props.level) {
      case 'kegiatan':
        return 'Sasaran Kegiatan'
      case 'program':
        return 'Sasaran Program'
      case 'rencana-aksi':
        return 'Rencana Aksi'
      default:
        return meta.value.pageTitle
    }
  }
  return meta.value.pageTitle
})

const heroSubtitle = computed(() => {
  if (props.audience === 'super_admin') {
    return ''
  }
  if (meta.value.verifyUsulanActive) {
    if (props.level === 'rencana-aksi') {
      return 'Daftar indikator per unit — klik baris untuk meninjau aktivitas dan memberi keputusan.'
    }
    return 'Tinjau usulan Target PK dan atur buka/tutup input unit.'
  }
  return meta.value.verifyObjectLabel
})

const statLabels = computed(() => {
  if (props.level === 'rencana-aksi') {
    return {
      total: 'Indikator rencana aksi',
      menunggu: 'Menunggu verifikasi',
      disetujui: 'Disetujui',
      ditolak: 'Ditolak',
    }
  }
  return {
    total: 'Baris data',
    menunggu: 'Menunggu verifikasi',
    disetujui: 'Disetujui',
    ditolak: 'Ditolak',
  }
})

const unitFilterOptions = computed(() => {
  const seen = new Set<string>()
  const items: { value: string; label: string }[] = [{ value: 'all', label: 'Semua unit' }]
  for (const g of groups.value) {
    const n = g.unitLabel.trim()
    if (n && !seen.has(n)) {
      seen.add(n)
      items.push({ value: n, label: n })
    }
  }
  return items.sort((a, b) => (a.value === 'all' ? -1 : a.label.localeCompare(b.label, 'id')))
})

function rowMatchesStatus(r: VerifikatorPreviewUnitRow): boolean {
  const f = statusFilter.value
  if (props.level === 'rencana-aksi') {
    return verifikatorRaRowMatchesFilter(r, f)
  }
  if (f === 'master') return true
  if (f === 'all') {
    if (meta.value.verifyUsulanActive) {
      return verifikatorPreviewRowHasUsulan(r)
    }
    return true
  }
  const s = r.pkStatus
  switch (f) {
    case 'diusulkan':
      return s === 'proposed'
    case 'disetujui':
      return s === 'approved'
    case 'ditolak':
      return s === 'rejected'
    case 'draft':
      return s === 'draft'
    case 'belum':
      return !s || s === 'empty'
    default:
      return true
  }
}

const filteredGroups = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return groups.value
    .filter((g) => unitFilter.value === 'all' || g.unitLabel === unitFilter.value)
    .map((g) => ({
      ...g,
      rows: g.rows.filter(
        (r) => rowMatchesStatus(r) &&
          (!isSuperAdminAudience.value || props.level !== 'rencana-aksi' || raLevelFilter.value === 'all' || resolveRaPlanningLevelFromPreviewRow(r) === raLevelFilter.value) &&
          (!q || rowMatchesQuery(r, g.unitLabel, q)),
      ),
    }))
    .filter((g) => g.rows.length > 0)
})

function sasaranCount(group: VerifikatorPreviewUnitGroup) {
  return new Set(group.rows.map((r) => r.sasaranKode)).size
}

const totalRowsAll = computed(() => {
  if (props.level === 'rencana-aksi') {
    const flat = groups.value.flatMap((g) => g.rows)
    return flat.filter((r) => (r.raCount ?? 0) > 0).length
  }
  return groups.value.reduce((n, g) => n + g.rows.length, 0)
})
const stats = computed(() => {
  const flat = groups.value.flatMap((g) => g.rows)
  if (!meta.value.verifyUsulanActive) {
    return { menunggu: 0, disetujui: 0, ditolak: 0, draft: 0, totalRa: 0 }
  }
  if (props.level === 'rencana-aksi') {
    const s = computeRaPaketStats(flat, tahun.value)
    return {
      menunggu: s.menunggu,
      disetujui: s.disetujui,
      ditolak: s.ditolak,
      draft: s.draft,
      totalRa: s.denganRa,
    }
  }
  return computeLevelUsulanStats(props.level, flat, tahun.value)
})

const totalRows = computed(() => {
  if (props.level === 'rencana-aksi') {
    const flat = filteredGroups.value.flatMap((g) => g.rows)
    return flat.filter((r) => (r.raCount ?? 0) > 0).length
  }
  return filteredGroups.value.reduce((n, g) => n + g.rows.length, 0)
})

const baselinePanelText = computed(() => {
  const r = selectedRow.value
  if (!r) return '0'
  const b = String(r.baselineDisplay ?? '').trim()
  if (!b || b === '—' || b === '[baseline]') return '0'
  return b
})

const selectedBaselineSumberLabel = computed(() => {
  const r = selectedRow.value
  if (!r) return null
  if (r.baselineIsManual || r.baselineSumber === 'usulan_pk') return 'Usulan'
  if (r.baselineFromPemantauan || r.baselineSumber === 'capaian_tahun_sebelumnya') return 'Pemantauan'
  return null
})

function isExpanded(key: string) {
  return !!expandedByKey[key]
}

function toggleGroup(key: string) {
  if (expandedByKey[key]) {
    delete expandedByKey[key]
  } else {
    expandedByKey[key] = true
  }
}

function expandAll() {
  for (const g of filteredGroups.value) {
    expandedByKey[g.groupKey] = true
  }
}

function collapseAll() {
  for (const g of filteredGroups.value) {
    delete expandedByKey[g.groupKey]
  }
}

const filteredGroupsSignature = computed(() =>
  filteredGroups.value.map((g) => `${g.groupKey}#${g.rows.length}`).join('|'),
)

function ensureDefaultExpandedUnits() {
  const groups = filteredGroups.value
  if (!groups.length) return
  const valid = new Set(groups.map((g) => g.groupKey))
  for (const k of Object.keys(expandedByKey)) {
    if (!valid.has(k)) delete expandedByKey[k]
  }
  const anyOpen = groups.some((g) => expandedByKey[g.groupKey])
  if (!anyOpen) {
    for (const g of groups.slice(0, 3)) {
      expandedByKey[g.groupKey] = true
    }
  }
}

watch(tahun, () => {
  for (const k of Object.keys(expandedByKey)) delete expandedByKey[k]
  refresh()
  if (props.level === 'rencana-aksi') {
    raPaketApiLoaded.value = false
    raPaketLoadError.value = false
    void refreshRencanaAksi()
  }
  void refreshBaselineAcuan()
  void pullPkFromDatabase()
})

watch(filteredGroupsSignature, () => ensureDefaultExpandedUnits(), { flush: 'post' })

let pkPullInFlight: Promise<void> | null = null
let pkPullQueued = false
let pkLoadErrorNotified = false

async function pullPkFromDatabase(options?: { userInitiated?: boolean }) {
  if (props.level !== 'kegiatan' && props.level !== 'rencana-aksi' && props.level !== 'program') return
  const y = Number(tahun.value)
  if (!Number.isFinite(y)) return

  if (pkPullInFlight) {
    pkPullQueued = true
    return pkPullInFlight
  }

  syncingPk.value = true
  pkPullInFlight = (async () => {
    try {
      if (props.level === 'program') {
        const hydrated = await hydrateProgramPkFromApi({ tahun: y })
        programPkApiRows.value = hydrated.rows
      } else if (props.level === 'rencana-aksi') {
        try {
          const paketRows = await hydrateRaPaketFromApi({ tahun: y })
          if (y !== Number(tahun.value)) return
          raPaketApiRows.value = paketRows
          raPaketApiLoaded.value = true
          raPaketLoadError.value = false
        } catch (error) {
          raPaketApiLoaded.value = false
          raPaketLoadError.value = true
          throw error
        }
        await hydrateStrategisPkFromApi({ tahun: y })
        const progHydrated = await hydrateProgramPkFromApi({ tahun: y })
        programPkApiRows.value = progHydrated.rows
        kegiatanPkApiRows.value = await hydrateKegiatanPkFromApi({ tahun: y })
        await refreshRencanaAksi()
      } else {
        kegiatanPkApiRows.value = await hydrateKegiatanPkFromApi({ tahun: y })
      }
      integrationRev.value++
      pkLoadErrorNotified = false
    } catch {
      if (options?.userInitiated || !pkLoadErrorNotified) {
        pkLoadErrorNotified = true
        toast.error(
          'Usulan PK',
          'Gagal memuat usulan dari database. Pastikan backend jalan (port 8081) lalu muat ulang lagi.',
        )
      }
    } finally {
      syncingPk.value = false
      pkPullInFlight = null
      if (pkPullQueued) {
        pkPullQueued = false
        void pullPkFromDatabase()
      }
    }
  })()

  return pkPullInFlight
}

const selectedUsulan = computed(() => {
  const r = selectedRow.value
  if (!r) return null
  const y = Number(tahun.value)
  if (!Number.isFinite(y)) return null
  const scoped = pkUsulanStoreRecordId(props.level, r.recordId, r.unitKerjaId)
  return getLevelPkUsulan(props.level, scoped, y) ?? getLevelPkUsulan(props.level, r.recordId, y)
})

const canVerifySelected = computed(() => {
  const r = selectedRow.value
  const y = Number(tahun.value)
  void raPaketApiRows.value.length
  if (!r || !Number.isFinite(y)) return false
  if (props.level === 'rencana-aksi') {
    const st = resolveRaPaketStatusForPreviewRow(r, y, raPaketApiRows.value)
    return r.pkApproved === true && st === 'proposed'
  }
  if (selectedUsulan.value?.status === 'proposed') return true
  return r.pkStatus === 'proposed'
})

const canApproveRaSelected = computed(() => {
  const r = selectedRow.value
  const y = Number(tahun.value)
  void raPaketApiRows.value.length
  if (!r || !Number.isFinite(y) || props.level !== 'rencana-aksi') return false
  const st = resolveRaPaketStatusForPreviewRow(r, y, raPaketApiRows.value)
  return r.pkApproved === true && st === 'proposed'
})

const canRejectRaSelected = computed(() => {
  const r = selectedRow.value
  const y = Number(tahun.value)
  void raPaketApiRows.value.length
  if (!r || !Number.isFinite(y) || props.level !== 'rencana-aksi') return false
  const st = resolveRaPaketStatusForPreviewRow(r, y, raPaketApiRows.value)
  return r.pkApproved === true && (st === 'proposed' || st === 'approved')
})

const canApproveSelected = computed(() =>
  props.level === 'rencana-aksi' ? canApproveRaSelected.value : canVerifySelected.value,
)

const canRejectSelected = computed(() =>
  props.level === 'rencana-aksi' ? canRejectRaSelected.value : canVerifySelected.value,
)

const selectedRaActivities = computed(() => {
  const r = selectedRow.value
  if (!r || props.level !== 'rencana-aksi') return []
  void detailRaLines.value.length
  if (!isSuperAdminAudience.value && detailRaLines.value.length) return detailRaLines.value
  const ikuId = Number(r.recordId ?? 0)
  const y = Number(tahun.value)
  if (!ikuId || !Number.isFinite(y)) return []
  const lv = resolveRaPlanningLevelFromPreviewRow(r) as RaPlanningLevel
  if (isSuperAdminAudience.value) {
    const rawRows = parseRencanaAksiApiList(rawRencanaAksi.value)
    const byId = new Map(rawRows.map((item) => [String(item.id), item]))
    return rencanaAksiLinesForIndikator(rawRows, ikuId, {
      planningLevel: lv, unitKerjaId: r.unitKerjaId, tahun: y,
    }).filter((line) => {
      const year = Number(byId.get(line.id)?.tahun)
      return !year || year === y
    })
  }
  const fromApi = resolveRaActivityLinesForIndikator(
    rawRencanaAksi.value,
    ikuId,
    y,
    lv,
    r.unitKerjaId,
  )
  if (fromApi.length) return fromApi
  if (r.raActivityLabels?.length) {
    return r.raActivityLabels.map((uraian, i) => ({
      id: `${lv}-${ikuId}-${i}`,
      uraian,
    }))
  }
  return fromApi
})

const adminEditId = ref<string | null>(null)
const adminEditText = ref('')
const adminDeleteId = ref<string | null>(null)
const adminSaving = ref(false)

function adminScope() {
  const row = selectedRow.value
  if (!row) return null
  const scope = {
    level: resolveRaPlanningLevelFromPreviewRow(row),
    indicatorId: Number(row.recordId),
    unitId: Number(row.unitKerjaId),
    year: Number(tahun.value),
  }
  return scope.indicatorId > 0 && scope.unitId > 0 && scope.year > 0 ? scope : null
}

function adminActivityHasScope(id: string): boolean {
  const scope = adminScope()
  const activity = parseRencanaAksiApiList(rawRencanaAksi.value).find((item) => String(item.id) === id)
  return !!scope && !!activity && adminRaActivityMatchesScope(activity, scope)
}

function canManageAdminActivity(id: string): boolean {
  const row = selectedRow.value
  if (!row || rawRencanaAksiError.value || !raPaketApiLoaded.value || adminSaving.value) return false
  const status = resolveRaPaketStatusForPreviewRow(row, Number(tahun.value), raPaketApiRows.value)
  return adminActivityHasScope(id) && adminRaPackageEditable(status)
}

function startAdminEdit(activity: LevelRencanaAksiLine) {
  if (!canManageAdminActivity(activity.id)) return
  adminEditId.value = activity.id
  adminEditText.value = activity.uraian
}

async function validateAdminMutation(id: string) {
  const scope = adminScope()
  const rowKey = selectedRowKey.value
  if (!scope || !adminActivityHasScope(id)) throw new Error('Konteks aktivitas tidak dapat dipastikan.')
  const [raw, packages] = await Promise.all([
    $fetch<unknown>('/api/rencana-aksi', { query: { id: Number(id) } }),
    $fetch<RaPaketUsulanApiRow[]>(RA_PAKET_USULAN_API, { query: { tahun: scope.year, unit_kerja_id: scope.unitId } }),
  ])
  const activity = parseRencanaAksiApiList(raw).find((item) => String(item.id) === id)
  if (rowKey !== selectedRowKey.value || Number(tahun.value) !== scope.year ||
      !activity || !adminRaActivityMatchesScope(activity, scope)) {
    throw new Error('Aktivitas atau konteks berubah. Muat ulang sebelum melanjutkan.')
  }
  const pkg = packages.find((item) =>
    item.planningLevel === scope.level && Number(item.tahun) === scope.year &&
    Number(item.unitKerjaId) === scope.unitId && raPaketAnchorIndikatorId(item) === scope.indicatorId,
  )
  if (pkg && (!pkg.status || !adminRaPackageEditable(pkg.status))) {
    throw new Error('Status paket tidak memungkinkan perubahan. Muat ulang data sebelum melanjutkan.')
  }
}

async function refreshAfterAdminMutation() {
  try {
    await Promise.all([refreshRencanaAksi(), pullPkFromDatabase({ userInitiated: true })])
    if (!rawRencanaAksiError.value && !raPaketLoadError.value) return
  } catch (error) {
    console.error('[super-admin-ra] gagal memuat ulang setelah perubahan', error)
  }
  toast.error('Data berubah, tetapi daftar belum diperbarui', 'Muat ulang data dari server.')
}

async function saveAdminActivity(id: string) {
  if (!canManageAdminActivity(id)) return
  const text = adminEditText.value.trim()
  if (text.length < 10) {
    toast.error('Data belum valid', 'Uraian aktivitas minimal 10 karakter.')
    return
  }
  adminSaving.value = true
  try {
    await validateAdminMutation(id)
    const response = await $fetch<{ data?: unknown }>('/api/rencana-aksi', {
      method: 'PUT', body: { id: Number(id), namaAksi: text },
    })
    if (!response.data) throw new Error('Server tidak mengembalikan aktivitas yang diperbarui.')
    adminEditId.value = null
    toast.success('Aktivitas tersimpan')
    await refreshAfterAdminMutation()
  } catch (error) {
    toast.error('Gagal mengubah aktivitas', extractApiErrorMessage(error, 'Aktivitas tidak dapat diubah.'))
  } finally {
    adminSaving.value = false
  }
}

async function deleteAdminActivity() {
  const id = adminDeleteId.value
  if (!id || !canManageAdminActivity(id)) return
  adminSaving.value = true
  try {
    await validateAdminMutation(id)
    await $fetch('/api/rencana-aksi', { method: 'DELETE', body: { id: Number(id) } })
    adminDeleteId.value = null
    toast.success('Aktivitas dihapus')
    await refreshAfterAdminMutation()
  } catch (error) {
    toast.error('Gagal menghapus aktivitas', extractApiErrorMessage(error, 'Aktivitas tidak dapat dihapus.'))
  } finally {
    adminSaving.value = false
  }
}

watch([selectedRowKey, tahun], () => {
  adminEditId.value = null
  adminDeleteId.value = null
})

const selectedHistoryIndikatorId = computed((): number | null => {
  const r = selectedRow.value
  if (!r) return null
  return resolveKegiatanIndikatorIdForApi(r.recordId, r.indikatorKinerjaId ?? null)
})

const selectedHistoryPkUsulanId = computed((): number | null => {
  const r = selectedRow.value
  if (!r) return null
  if (r.pkUsulanId != null && r.pkUsulanId > 0) return r.pkUsulanId
  if (typeof r.recordId === 'string' && r.recordId.startsWith('pk-')) {
    const n = Number(r.recordId.slice(3))
    return Number.isFinite(n) && n > 0 ? n : null
  }
  return null
})

const selectedHistoryUnitId = computed((): number | null => {
  const r = selectedRow.value
  if (!r) return null
  const uk = r.unitKerjaId
  return uk != null && Number.isFinite(Number(uk)) ? Number(uk) : null
})

function bumpHistoryRefresh() {
  historyRefreshToken.value++
}

function onAdminPkChanged(payload?: { level: 'program' | 'kegiatan'; apiRow: ProgramPkUsulanApiRow }) {
  if (payload?.level === 'program' && props.level === 'program') {
    programPkApiRows.value = upsertProgramPkApiRow(
      programPkApiRows.value,
      payload.apiRow as ProgramPkUsulanApiRow,
    )
    integrationRev.value++
  }
  bumpHistoryRefresh()
  if (isSuperAdminAudience.value && statusFilter.value === 'belum') {
    statusFilter.value = 'all'
    toast.info(
      'Usulan tersimpan',
      'Filter diubah ke «Semua» agar baris dengan Target PK tetap terlihat di tabel.',
    )
  }
  if (props.level === 'kegiatan' || props.level === 'program') {
    void pullPkFromDatabase({ userInitiated: true }).then(() => {
      integrationRev.value++
    })
  }
}

const reviewActionHint = computed(() => {
  const r = selectedRow.value
  const u = selectedUsulan.value
  const label = selectedRow.value?.statusLabel ?? ''
  const y = Number(tahun.value)
  if (props.level === 'rencana-aksi' && r && Number.isFinite(y)) {
    if (r.pkApproved !== true) return 'Target PK belum disetujui.'
    if ((r.raCount ?? 0) === 0 && selectedRaActivities.value.length === 0) {
      return 'Belum ada aktivitas.'
    }
    if (canApproveSelected.value) return ''
    const st = resolveRaPaketStatusForPreviewRow(r, y, raPaketApiRows.value)
    if (st === 'approved' || (!st && label.toLowerCase().includes('disetujui'))) {
      return canRejectRaSelected.value
        ? 'Aktivitas sudah disetujui — isi catatan verifikator lalu pilih Tolak untuk membuka revisi unit.'
        : 'Aktivitas sudah disetujui.'
    }
    if (st === 'rejected') return 'Aktivitas ditolak.'
    if (st === 'draft' || !st) return 'Belum diajukan unit.'
    return 'Menunggu pengajuan unit.'
  }
  if (canVerifySelected.value) {
    return 'Usulan sudah diajukan unit — Anda dapat Setuju atau Tolak (catatan wajib jika tolak).'
  }
  if (u?.status === 'draft' || label.includes('Draft')) {
    return 'Unit belum menekan «Ajukan ke verifikator» — status masih draft. Minta unit mengajukan dulu.'
  }
  if (u?.status === 'approved' || label.includes('Disetujui')) {
    return 'Usulan sudah disetujui.'
  }
  if (u?.status === 'rejected' || label.includes('Ditolak')) {
    return 'Usulan ditolak — unit dapat revisi jika input dibuka.'
  }
  return 'Belum ada usulan dari unit untuk indikator ini.'
})

let pkPollTimer: ReturnType<typeof setInterval> | null = null

function onWindowFocusSync() {
  if (props.level === 'program' || props.level === 'kegiatan' || props.level === 'rencana-aksi') {
    void refreshBaselineAcuan()
    void pullPkFromDatabase()
    void reloadInputAccess()
  }
}

onMounted(() => {
  refresh()
  if (props.level === 'rencana-aksi') {
    void refreshRencanaAksi()
  }
  void refreshBaselineAcuan()
  ensureDefaultExpandedUnits()
  void pullPkFromDatabase()
  void reloadInputAccess()
  window.addEventListener('focus', onWindowFocusSync)
  pkPollTimer = setInterval(() => {
    if (
      (props.level === 'kegiatan' || props.level === 'rencana-aksi')
      && document.visibilityState === 'visible'
    ) {
      void pullPkFromDatabase()
    }
  }, 60000)
})

onUnmounted(() => {
  window.removeEventListener('focus', onWindowFocusSync)
  if (pkPollTimer) clearInterval(pkPollTimer)
})

function rowMatchesQuery(r: VerifikatorPreviewUnitRow, unitLabel: string, q: string) {
  return (
    unitLabel.toLowerCase().includes(q)
    || r.indikatorKode.toLowerCase().includes(q)
    || r.indikatorLabel.toLowerCase().includes(q)
    || r.sasaranTitle.toLowerCase().includes(q)
    || r.sasaranKode.toLowerCase().includes(q)
  )
}

function focusManualUsulanAdd() {
  statusFilter.value = 'belum'
  expandAll()
  selectedRowKey.value = null
  toast.info(
    'Usulan manual',
    'Pilih indikator yang belum ada usulannya. Di panel kanan isi nilai lalu klik Tambah usulan atas nama unit.',
  )
}

function parseOptionalRowTarget(display: string | undefined): number | null {
  const s = String(display ?? '').trim()
  if (!s || s === '—') return null
  const n = Number(s.replace(',', '.'))
  return Number.isFinite(n) ? n : null
}

function onSelectRow(row: VerifikatorPreviewUnitRow) {
  selectedRowKey.value = row.rowKey
  const y = Number(tahun.value)
  const scoped = Number.isFinite(y)
    ? pkUsulanStoreRecordId(props.level, row.recordId, row.unitKerjaId)
    : null
  const u =
    scoped != null && Number.isFinite(y)
      ? getLevelPkUsulan(props.level, scoped, y) ?? getLevelPkUsulan(props.level, row.recordId, y)
      : null
  catatan.value = u?.catatanVerifikator?.trim() ?? ''
  bumpHistoryRefresh()
  if (props.level === 'rencana-aksi') {
    void loadDetailRaActivities(row)
    return
  }
  if (props.level === 'kegiatan' || props.level === 'program') {
    void pullPkFromDatabase()
  }
}

async function approve() {
  const r = selectedRow.value
  if (!r) return
  if (!canApproveSelected.value) {
    toast.info('Belum bisa disetujui', reviewActionHint.value)
    return
  }
  acting.value = true
  try {
    if (!VERIFIKATOR_LEVEL_USULAN_APPROVE_API) {
      const y = Number(tahun.value)
      const u = selectedUsulan.value
      const targetFromRow = parseOptionalRowTarget(r.usulanDisplay)
      if (props.level === 'rencana-aksi') {
        const raSt = resolveRaPaketStatusForPreviewRow(r, y, raPaketApiRows.value)
        if (raSt === 'proposed') {
          const planningLevel = resolveRaPlanningLevelFromPreviewRow(r) as RaPlanningLevel
          const uk = resolveRaPaketUnitKerjaIdForPreviewRow(r, y, raPaketApiRows.value)
          if (uk == null) {
            toast.error('Gagal setuju', 'Unit kerja indikator tidak dikenali. Muat ulang data lalu coba lagi.')
            return
          }
          let approvedOnServer = false
          try {
            const row = await apiDecideRaPaketWithBackfill(
              {
                planningLevel,
                recordId: r.recordId,
                unitKerjaId: uk,
                tahun: y,
                sasaranRecordId: Number(r.sasaranRecordId ?? 0) || undefined,
              },
              'approve',
            )
            approvedOnServer = true
            saveLevelPkUsulan(mapRaPaketApiRowToLevelRecord(row))
            const lines = rencanaAksiLinesForIndikator(rawRencanaAksi.value, Number(r.recordId), {
              planningLevel,
              unitKerjaId: uk,
              tahun: y,
            })
            if (lines.length) {
              const storeId = raPaketStoreRecordId(planningLevel, r.recordId, uk)
              patchLevelPkStatus('rencana-aksi', storeId, y, { rencanaAksi: lines })
            }
            recordRaPaketVerifierDecision({
              indikatorKinerjaId: r.recordId,
              tahun: y,
              decision: 'approved',
              planningLevel,
              unitKerjaId: uk,
            })
            integrationRev.value++
            await pullPkFromDatabase()
            toast.success('Disetujui', `Aktivitas rencana aksi · indikator ${r.recordId}`)
            selectedRowKey.value = null
          } catch (e) {
            if (approvedOnServer) {
              await pullPkFromDatabase()
              toast.error('Persetujuan tersimpan', `Status sudah disetujui, tetapi pembaruan lanjutan gagal: ${raPaketApiMessage(e)}`)
              selectedRowKey.value = null
            } else {
              toast.error('Gagal setuju', raPaketApiMessage(e))
            }
          }
        } else {
          toast.info('Setuju', reviewActionHint.value)
        }
        return
      }
      if (props.level === 'program' && r.unitKerjaId != null) {
        try {
          const indApi = resolveProgramIndikatorIdForApi(r.recordId, null)
          const pkUsulanId =
            r.pkUsulanId ??
            (typeof r.recordId === 'string' && r.recordId.startsWith('pk-')
              ? Number(r.recordId.slice(3))
              : undefined)
          const row = await apiApproveProgramPk({
            ...(indApi != null ? { indikatorProgramId: indApi } : { pkUsulanId }),
            unitKerjaId: r.unitKerjaId,
            tahun: y,
            targetDisetujui: u?.targetUsulan ?? targetFromRow,
          })
          saveLevelPkUsulan(mapProgramApiRowToLevelRecord(row))
          programPkApiRows.value = upsertProgramPkApiRow(programPkApiRows.value, row)
          integrationRev.value++
          bumpHistoryRefresh()
          await pullPkFromDatabase()
          toast.success('Disetujui', `Target PK tersimpan · ${r.indikatorKode || r.recordId}`)
          selectedRowKey.value = null
          return
        } catch (e) {
          toast.error('Gagal setuju', programPkApiMessage(e))
          return
        }
      }
      if (props.level === 'kegiatan' && r.unitKerjaId != null) {
        try {
          const indApi = resolveKegiatanIndikatorIdForApi(r.recordId, Number(r.indikatorKinerjaId ?? 0) || null)
          const pkUsulanId =
            r.pkUsulanId ??
            (typeof r.recordId === 'string' && r.recordId.startsWith('pk-')
              ? Number(r.recordId.slice(3))
              : undefined)
          const row = await apiApproveKegiatanPk({
            ...(indApi != null ? { indikatorKinerjaId: indApi } : { pkUsulanId }),
            unitKerjaId: r.unitKerjaId,
            tahun: y,
            targetDisetujui: u?.targetUsulan ?? null,
          })
          saveLevelPkUsulan(mapApiRowToLevelRecord(row))
          integrationRev.value++
          bumpHistoryRefresh()
          await pullPkFromDatabase()
          toast.success('Disetujui', `Target PK tersimpan · indikator ${r.recordId}`)
          selectedRowKey.value = null
          return
        } catch (e) {
          toast.error('Gagal setuju', kegiatanPkApiMessage(e))
        }
      }
      if (u?.status === 'proposed' || r.pkStatus === 'proposed') {
        const recordId = pkUsulanStoreRecordId(props.level, r.recordId, r.unitKerjaId)
        patchLevelPkStatus(props.level, recordId, y, {
          status: 'approved',
          targetDisetujui: u?.targetUsulan ?? null,
        })
        integrationRev.value++
        toast.success('Disetujui', `Target PK tersimpan · ID ${r.recordId}`)
        selectedRowKey.value = null
      } else {
        toast.info('Setuju', 'Tidak ada usulan menunggu verifikasi untuk baris ini.')
      }
      return
    }
    await $fetch(VERIFIKATOR_LEVEL_USULAN_APPROVE_API, {
      method: 'POST',
      body: { level: props.level, recordId: r.recordId, tahun: Number(tahun.value), action: 'approve' },
    })
    toast.success('Disetujui', `Record ${r.recordId}`)
    selectedRowKey.value = null
  } finally {
    acting.value = false
  }
}

async function reject() {
  const r = selectedRow.value
  if (!r) return
  if (!canRejectSelected.value) {
    toast.info('Belum bisa ditolak', reviewActionHint.value)
    return
  }
  if (!catatan.value.trim()) {
    toast.error('Catatan wajib', 'Isi catatan saat menolak.')
    return
  }
  acting.value = true
  try {
    if (!VERIFIKATOR_LEVEL_USULAN_APPROVE_API) {
      const y = Number(tahun.value)
      const u = selectedUsulan.value
      if (props.level === 'rencana-aksi') {
        const raSt = resolveRaPaketStatusForPreviewRow(r, y, raPaketApiRows.value)
        if (raSt === 'proposed' || raSt === 'approved') {
          const planningLevel = resolveRaPlanningLevelFromPreviewRow(r) as RaPlanningLevel
          const uk = resolveRaPaketUnitKerjaIdForPreviewRow(r, y, raPaketApiRows.value)
          if (uk == null) {
            toast.error('Gagal tolak', 'Unit kerja indikator tidak dikenali. Muat ulang data lalu coba lagi.')
            return
          }
          let rejectedOnServer = false
          try {
            const row = await apiDecideRaPaketWithBackfill(
              {
                planningLevel,
                recordId: r.recordId,
                unitKerjaId: uk,
                tahun: y,
                catatan: catatan.value.trim(),
                sasaranRecordId: Number(r.sasaranRecordId ?? 0) || undefined,
              },
              'reject',
            )
            rejectedOnServer = true
            saveLevelPkUsulan(mapRaPaketApiRowToLevelRecord(row))
            recordRaPaketVerifierDecision({
              indikatorKinerjaId: r.recordId,
              tahun: y,
              decision: 'rejected',
              catatan: catatan.value.trim(),
              planningLevel,
              unitKerjaId: uk,
            })
            await persistIndikatorAccess(inputRecordIdForRow(r), r.rowKey, true, { confirm: false })
            integrationRev.value++
            await pullPkFromDatabase()
            toast.success('Ditolak', `Aktivitas indikator ${r.recordId} — unit dapat revisi.`)
            selectedRowKey.value = null
          } catch (e) {
            if (rejectedOnServer) {
              await pullPkFromDatabase()
              toast.error('Penolakan tersimpan', `Status sudah ditolak, tetapi pembaruan lanjutan gagal: ${raPaketApiMessage(e)}`)
              selectedRowKey.value = null
            } else {
              toast.error('Gagal tolak', raPaketApiMessage(e))
            }
          }
        } else {
          toast.info('Tolak', reviewActionHint.value)
        }
        return
      }
      if (props.level === 'program' && r.unitKerjaId != null) {
        try {
          const indApi = resolveProgramIndikatorIdForApi(r.recordId, null)
          const pkUsulanId =
            r.pkUsulanId ??
            (typeof r.recordId === 'string' && r.recordId.startsWith('pk-')
              ? Number(r.recordId.slice(3))
              : undefined)
          const row = await apiRejectProgramPk({
            ...(indApi != null ? { indikatorProgramId: indApi } : { pkUsulanId }),
            unitKerjaId: r.unitKerjaId,
            tahun: y,
            catatan: catatan.value.trim(),
          })
          saveLevelPkUsulan(mapProgramApiRowToLevelRecord(row))
          programPkApiRows.value = upsertProgramPkApiRow(programPkApiRows.value, row)
          integrationRev.value++
          bumpHistoryRefresh()
          await pullPkFromDatabase()
          toast.success('Ditolak', `${r.indikatorKode || r.recordId} — unit dapat revisi.`)
          selectedRowKey.value = null
          return
        } catch (e) {
          toast.error('Gagal tolak', programPkApiMessage(e))
          return
        }
      }
      if (props.level === 'kegiatan' && r.unitKerjaId != null) {
        let rejectedOnServer = false
        try {
          const indApi = resolveKegiatanIndikatorIdForApi(r.recordId, r.indikatorKinerjaId ?? null)
          const pkUsulanId =
            r.pkUsulanId ??
            (typeof r.recordId === 'string' && r.recordId.startsWith('pk-')
              ? Number(r.recordId.slice(3))
              : undefined)
          const row = await apiRejectKegiatanPk({
            ...(indApi != null ? { indikatorKinerjaId: indApi } : { pkUsulanId }),
            unitKerjaId: r.unitKerjaId,
            tahun: y,
            catatan: catatan.value.trim(),
          })
          rejectedOnServer = true
          saveLevelPkUsulan(mapApiRowToLevelRecord(row))
          await persistIndikatorAccess(r.recordId, r.rowKey, true, { confirm: false })
          integrationRev.value++
          bumpHistoryRefresh()
          await pullPkFromDatabase()
          toast.success('Ditolak', `Indikator ${r.recordId} — unit dapat revisi.`)
          selectedRowKey.value = null
          return
        } catch (e) {
          if (rejectedOnServer) {
            await pullPkFromDatabase()
            toast.error('Penolakan tersimpan', `Status sudah ditolak, tetapi pembaruan lanjutan gagal: ${kegiatanPkApiMessage(e)}`)
            selectedRowKey.value = null
          } else {
            toast.error('Gagal tolak', kegiatanPkApiMessage(e))
          }
          return
        }
      }
      if (u?.status === 'proposed' || r.pkStatus === 'proposed') {
        const recordId = pkUsulanStoreRecordId(props.level, r.recordId, r.unitKerjaId)
        patchLevelPkStatus(props.level, recordId, y, {
          status: 'rejected',
          catatanVerifikator: catatan.value.trim(),
        })
        await persistIndikatorAccess(r.recordId, r.rowKey, true, { confirm: false })
        integrationRev.value++
        toast.success('Ditolak', `Usulan ID ${r.recordId} — unit dapat revisi.`)
        selectedRowKey.value = null
      } else {
        toast.info('Tolak', 'Tidak ada usulan menunggu verifikasi.')
      }
      return
    }
    await $fetch(VERIFIKATOR_LEVEL_USULAN_APPROVE_API, {
      method: 'POST',
      body: {
        level: props.level,
        recordId: r.recordId,
        tahun: Number(tahun.value),
        action: 'reject',
        catatan: catatan.value.trim(),
      },
    })
    toast.success('Ditolak', `Record ${r.recordId}`)
    selectedRowKey.value = null
  } finally {
    acting.value = false
  }
}

watch(tahun, () => {
  selectedRowKey.value = null
})
</script>

<style scoped>
.ra-management-notice {
  margin: 0.75rem;
}
.ra-management-notice-text {
  margin: 0;
  color: #475569;
  font-size: 0.8125rem;
  line-height: 1.5;
}
.ra-management-notice-text + .ra-management-notice-text {
  margin-top: 0.35rem;
}
.vk-banner {
  padding: 0.85rem 1rem;
  border-radius: 0.625rem;
  border: 1px solid #fcd34d;
  background: #fffbeb;
}
.vk-banner-title {
  margin: 0;
  font-size: 0.8125rem;
  font-weight: 700;
  color: #92400e;
}
.vk-banner-text {
  margin: 0.35rem 0 0;
  font-size: 0.8125rem;
  color: #78350f;
  line-height: 1.45;
}
.vk-banner-link {
  font-weight: 700;
  color: #2663a3;
  text-decoration: underline;
}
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
  letter-spacing: 0.06em;
  color: #64748b;
}
.vk-title {
  margin: 0.25rem 0 0;
  font-size: 1.375rem;
  font-weight: 700;
  color: #0f172a;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}
.vk-data-badge {
  font-size: 0.625rem;
  font-weight: 800;
  letter-spacing: 0.06em;
  padding: 0.25rem 0.5rem;
  border-radius: 0.35rem;
  background: #eff6ff;
  color: #1d5691;
  border: 1px solid #bfdbfe;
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
.vk-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.75rem;
}
@media (max-width: 768px) {
  .vk-stats {
    grid-template-columns: repeat(2, 1fr);
  }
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
  color: #0f172a;
}
.vk-stat-ok {
  color: #047857;
}
.vk-stat-bad {
  color: #b91c1c;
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
.vk-toolbar--sa-pk {
  flex-direction: column;
  flex-wrap: nowrap;
  align-items: stretch;
  gap: 0.55rem;
  padding: 0.65rem 0.75rem 0.75rem;
}
.vk-toolbar-sa-add {
  align-self: flex-end;
  flex-shrink: 0;
}
.vk-toolbar-filters {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  width: 100%;
  min-width: 0;
}
.vk-toolbar--sa-pk .vk-toolbar-filters {
  padding-top: 0.55rem;
  border-top: 1px solid #e2e8f0;
}
.vk-toolbar--sa-pk .vk-expand-btns {
  margin-left: auto;
}

@media (max-width: 640px) {
  .vk-stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.5rem;
  }
  .vk-toolbar-sa-add {
    align-self: stretch;
    width: 100%;
    text-align: center;
  }
  .vk-toolbar-filters {
    flex-direction: column;
    align-items: stretch;
  }
  .vk-toolbar-filters .vk-search,
  .vk-toolbar-filters .vk-select,
  .vk-toolbar-filters :deep(.vk-unit-dd),
  .vk-toolbar-filters :deep(.vk-year-dd) {
    width: 100%;
    max-width: 100%;
    min-width: 0;
  }
  .vk-toolbar--sa-pk .vk-expand-btns {
    margin-left: 0;
    width: 100%;
    justify-content: stretch;
  }
  .vk-toolbar--sa-pk .vk-expand-btns .vk-btn-xs {
    flex: 1 1 auto;
    min-width: 0;
  }
  .unit-card-body {
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
  }
}

.vk-search {
  flex: 1;
  min-width: 10rem;
  padding: 0.45rem 0.65rem;
  font-size: 0.8125rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
}
.vk-select {
  padding: 0.45rem 0.65rem;
  font-size: 0.8125rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
  background: #fff;
  min-width: 9rem;
}
.vk-year-dd,
.vk-unit-dd {
  min-width: 7rem;
}
.vk-expand-btns {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  margin-left: auto;
}
.vk-btn-sync {
  border-color: #93c5fd;
  color: #1d4ed8;
}
.vk-btn-reload {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0.35rem;
  min-width: 2rem;
  min-height: 2rem;
}
.vk-spin {
  animation: vk-reload-spin 0.75s linear infinite;
}
@keyframes vk-reload-spin {
  to {
    transform: rotate(360deg);
  }
}
.vk-btn-add-usulan {
  font-size: 0.8125rem;
  font-weight: 700;
  padding: 0.45rem 0.75rem;
  border-radius: 0.5rem;
  border: 1px solid #2663a3;
  background: #2663a3;
  color: #fff;
  cursor: pointer;
  white-space: nowrap;
}
.vk-btn-add-usulan:hover {
  background: #1e4f82;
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
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
}
.unit-card-header-row {
  display: flex;
  align-items: stretch;
  gap: 0;
  border-left: 4px solid #2663a3;
  background: linear-gradient(90deg, #f8fafc 0%, #fff 100%);
}
.unit-lock {
  flex-shrink: 0;
  align-self: center;
  margin-right: 0.65rem;
}
.unit-card-header {
  flex: 1;
  width: auto;
  display: flex;
  align-items: center;
  gap: 0.65rem;
  padding: 0.85rem 1rem;
  border: none;
  background: linear-gradient(90deg, #f8fafc 0%, #fff 100%);
  cursor: pointer;
  text-align: left;
}
.unit-card.is-open .unit-chevron {
  transform: rotate(180deg);
}
.unit-chevron {
  flex-shrink: 0;
  color: #64748b;
  transition: transform 0.15s ease;
}
.unit-icon {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2.25rem;
  height: 2.25rem;
  border-radius: 0.5rem;
  background: #eff6ff;
  color: #2663a3;
}
.unit-head-text {
  flex: 1;
  min-width: 0;
}
.unit-name {
  margin: 0;
  font-size: 0.9375rem;
  font-weight: 700;
  color: #0f172a;
  line-height: 1.3;
}
.unit-meta {
  margin: 0.15rem 0 0;
  font-size: 0.6875rem;
  font-weight: 600;
  color: #94a3b8;
  text-transform: uppercase;
  letter-spacing: 0.03em;
}
.unit-count {
  flex-shrink: 0;
  font-size: 0.6875rem;
  font-weight: 700;
  color: #475569;
  background: #f1f5f9;
  padding: 0.35rem 0.6rem;
  border-radius: 999px;
}
.unit-card-body {
  border-top: 1px solid #e2e8f0;
  padding: 0.35rem 0.5rem 0.75rem;
  min-height: 3rem;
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
.vk-btn-outline:disabled {
  background: #f1f5f9;
  color: #94a3b8;
  cursor: not-allowed;
}
.vk-btn-xs {
  font-size: 0.75rem;
  padding: 0.35rem 0.55rem;
}
.vk-btn-add-ra {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.35rem;
  min-height: 2.25rem;
  padding: 0.45rem 0.75rem;
  border: 1px solid #1e4f83;
  border-radius: 0.5rem;
  background: #1e4f83;
  color: #fff;
  font-size: 0.75rem;
  font-weight: 700;
  text-decoration: none;
}
.vk-btn-add-ra:hover { background: #163f6b; }
.vk-btn-add-ra:focus-visible { outline: 2px solid #60a5fa; outline-offset: 2px; }
.vk-main {
  display: grid;
  grid-template-columns: 1fr;
  gap: 1rem;
  align-items: start;
}
.vk-main.has-panel {
  grid-template-columns: minmax(0, 1.4fr) minmax(280px, 0.9fr);
}
.ra-detail-shell {
  grid-column: 1 / -1;
}
@media (max-width: 1024px) {
  .vk-main.has-panel {
    grid-template-columns: 1fr;
  }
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
.review-ik-pill {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem;
  margin: 0 0 0.35rem;
}
.review-ss-kode {
  font-size: 0.625rem;
  font-weight: 700;
  color: #64748b;
  text-transform: uppercase;
  letter-spacing: 0.03em;
}
.ik-pill {
  display: inline-block;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 0.6875rem;
  font-weight: 700;
  color: #0f766e;
  background: #ecfdf5;
  border: 1px solid #99f6e4;
  padding: 0.12rem 0.4rem;
  border-radius: 0.35rem;
  line-height: 1.35;
}
.review-ind-title {
  margin: 0;
  font-size: 0.8125rem;
  font-weight: 600;
  color: #334155;
  line-height: 1.4;
}
.review-metrics {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.5rem;
  margin-top: 0.75rem;
}
.review-metric {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
  padding: 0.5rem 0.6rem;
  text-align: center;
}
.review-metric-label {
  display: block;
  font-size: 0.625rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #94a3b8;
  margin-bottom: 0.2rem;
}
.review-metric-val {
  font-size: 0.9375rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: #0f172a;
}
.review-bl-src {
  display: inline-block;
  margin-left: 0.35rem;
  font-size: 0.5625rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #7c3aed;
  vertical-align: middle;
}
.review-status-line {
  margin: 0.65rem 0 0;
}
.review-status-pill {
  display: inline-block;
  font-size: 0.6875rem;
  font-weight: 600;
  padding: 0.2rem 0.5rem;
  border-radius: 999px;
  background: #f1f5f9;
  color: #475569;
}
.review-link {
  margin: 0.5rem 0 0;
  font-size: 0.75rem;
}
.review-link-block {
  margin: 0.5rem 0 0;
  font-size: 0.75rem;
}
.review-link-label {
  display: block;
  font-size: 0.65rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #64748b;
  margin-bottom: 0.2rem;
}
.review-link-muted {
  margin: 0.5rem 0 0;
  font-size: 0.75rem;
  color: #94a3b8;
}
.review-alert {
  font-size: 0.75rem;
  font-weight: 600;
  color: #92400e;
  background: #fffbeb;
  border: 1px solid #fcd34d;
  border-radius: 0.5rem;
  padding: 0.5rem 0.65rem;
}
.review-summary {
  margin-bottom: 0.25rem;
}
.review-history-panel :deep(.pk-history) {
  max-height: 220px;
  padding: 0.75rem;
}
.review-history-panel :deep(.pk-history-sub) {
  display: none;
}

.vk-level--ra {
  --vk-ra-gap: 0.875rem;
}

.vk-hero--ra {
  padding: 0.875rem 1.125rem;
  background: #fff;
}

.vk-title--ra {
  font-size: 1.25rem;
  font-weight: 700;
}

.vk-hero-ra-meta {
  margin: 0.35rem 0 0;
  font-size: 0.8125rem;
  font-weight: 500;
  color: #64748b;
}

.vk-stats--ra .vk-stat {
  padding: 0.65rem 0.85rem;
}

.vk-stats--ra .vk-stat-value {
  font-size: 1.25rem;
}

.vk-toolbar--ra {
  flex-direction: column;
  flex-wrap: nowrap;
  gap: 0.65rem;
  padding: 0.875rem 1rem;
}

.vk-filter-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 10rem), 1fr));
  grid-auto-rows: 2.5rem;
  gap: 0.5rem;
  align-items: center;
}

.vk-filter-grid > * {
  min-width: 0;
  width: 100%;
}

.vk-filter-grid :deep(.vk-unit-dd > button),
.vk-filter-grid :deep(.vk-year-dd > button) {
  width: 100%;
  min-width: 0;
}

.vk-select--status {
  width: 100%;
}

.vk-action-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem 1rem;
  padding-top: 0.65rem;
  border-top: 1px solid #e2e8f0;
}

.vk-action-group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem;
  min-width: 0;
  max-width: 100%;
}

.vk-action-label {
  font-size: 0.6875rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #94a3b8;
  margin-right: 0.15rem;
}

.vk-level--ra .unit-stack {
  padding: 1rem;
  gap: 0.65rem;
}

.vk-level--ra .unit-card-header-row {
  border-left-width: 3px;
}

.vk-level--ra .unit-meta {
  text-transform: none;
  letter-spacing: 0;
  font-size: 0.75rem;
  font-weight: 500;
  color: #64748b;
}

.vk-empty {
  padding: 2.5rem 1rem;
  text-align: center;
}

.vk-empty-title {
  margin: 0;
  font-size: 0.9375rem;
  font-weight: 700;
  color: #334155;
}

.vk-empty-text {
  margin: 0.35rem 0 0;
  font-size: 0.8125rem;
  color: #64748b;
}
</style>
