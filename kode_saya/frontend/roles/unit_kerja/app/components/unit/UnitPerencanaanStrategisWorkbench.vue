<template>
  <div class="uk-plan w-full min-w-0 max-w-full space-y-5 pb-12">
    <div
      v-if="actionFeedback"
      class="uk-action-banner"
      :class="`uk-action-banner--${actionFeedback.tone}`"
      role="status"
    >
      {{ actionFeedback.text }}
    </div>

    <header class="uk-hero uk-page-hero">
      <h1 class="uk-title">Sasaran Strategis</h1>
      <div class="uk-hero-actions">
        <FilterDropdown
          v-model="tahun"
          :options="yearOptions"
          :icon="IconCalendarEvent"
          placeholder="Tahun"
          class="uk-year"
        />
        <button type="button" class="uk-btn uk-btn--primary uk-btn--header" @click="showAddPanel = true">
          <IconPlus :size="18" stroke-width="2.25" />
          Tambah indikator
        </button>
      </div>
    </header>

    <UnitInputLockBanner
      v-if="!selectedCard"
      :scope-key="scopeKey"
      :unit-kerja-id="unitKerjaId"
      :unit-label="unitName"
      context="pk-usulan"
    />
    <p
      v-if="masterYearHint"
      class="mx-0.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900"
      role="status"
    >
      {{ masterYearHint }}
    </p>

  <div v-if="!loading && !selectedCard" class="uk-stats-grid">
      <div class="uk-stat-card">
        <div class="uk-stat-icon uk-stat-icon--a" aria-hidden="true">
          <IconLayoutGrid :size="22" stroke-width="1.75" />
        </div>
        <div class="uk-stat-body">
          <p class="uk-stat-label">Sasaran strategis</p>
          <p class="uk-stat-value">{{ planningSummary.sasaranCount }}</p>
        </div>
      </div>
      <div class="uk-stat-card">
        <div class="uk-stat-icon uk-stat-icon--b" aria-hidden="true">
          <IconChartBar :size="22" stroke-width="1.75" />
        </div>
        <div class="uk-stat-body">
          <p class="uk-stat-label">Indikator dipilih</p>
          <p class="uk-stat-value uk-stat-value--accent">{{ planningSummary.indikatorCount }}</p>
        </div>
      </div>
      <div class="uk-stat-card">
        <div class="uk-stat-icon uk-stat-icon--c" aria-hidden="true">
          <IconClockHour4 :size="22" stroke-width="1.75" />
        </div>
        <div class="uk-stat-body">
          <p class="uk-stat-label">Menunggu verifikator</p>
          <p class="uk-stat-value uk-stat-value--wait">{{ statusSummary.proposed }}</p>
        </div>
      </div>
      <div class="uk-stat-card uk-stat-card--status">
        <div class="uk-stat-icon uk-stat-icon--d" aria-hidden="true">
          <IconShieldCheck :size="22" stroke-width="1.75" />
        </div>
        <div class="uk-stat-body">
          <p class="uk-stat-label">Status usulan Target PK</p>
          <p class="uk-stat-value uk-stat-value--status">
            <span v-if="statusSummary.approved" class="text-emerald-700">
              {{ statusSummary.approved }} disetujui
            </span>
            <span v-if="statusSummary.proposed" class="text-amber-700">
              {{ statusSummary.approved ? ' · ' : '' }}{{ statusSummary.proposed }} menunggu
            </span>
            <span v-if="statusSummary.rejected" class="text-red-700">
              {{ statusSummary.approved || statusSummary.proposed ? ' · ' : '' }}{{ statusSummary.rejected }} ditolak
            </span>
            <span v-if="statusSummary.draft" class="text-slate-600">
              {{
                statusSummary.approved || statusSummary.proposed || statusSummary.rejected ? ' · ' : ''
              }}{{ statusSummary.draft }} draft
            </span>
            <span
              v-if="
                !statusSummary.approved &&
                !statusSummary.proposed &&
                !statusSummary.rejected &&
                !statusSummary.draft
              "
              class="text-slate-500"
              >Belum ada data</span
            >
          </p>
        </div>
      </div>
    </div>

    <div v-if="loading" class="py-16 text-center text-sm text-slate-500">Memuat data…</div>

    <!-- Daftar per sasaran (hanya indikator yang dipilih unit) -->
    <div v-else-if="!selectedCard" class="uk-list-shell">
      <div class="uk-panel-head">
        <div>
          <h2 class="uk-panel-title">Daftar indikator</h2>
          <p class="uk-panel-sub">
            {{ planningSummary.indikatorCount }} indikator · {{ planningSummary.sasaranCount }} sasaran · tahun
            {{ tahun }}
          </p>
        </div>
        <div class="uk-list-meta-actions">
          <button type="button" class="uk-meta-btn" @click="expandAllSs">Buka semua</button>
          <button type="button" class="uk-meta-btn" @click="collapseAllSs">Tutup semua</button>
        </div>
      </div>
      <div class="uk-toolbar">
        <div class="uk-search-wrap">
          <IconSearch class="uk-search-icon" :size="18" stroke-width="2" />
          <input
            v-model="searchQuery"
            type="search"
            class="uk-search-input"
            placeholder="Cari kode SS, sasaran, atau indikator…"
          />
        </div>
      </div>

      <div v-if="!cards.length" class="uk-empty uk-empty--in-panel">
        <p v-if="ssFetchFailed">Data belum dapat dimuat. Silakan muat ulang halaman.</p>
        <p v-else-if="!unwrapList(ssRaw).length">Belum ada sasaran strategis.</p>
        <p v-else>Belum ada indikator untuk tahun {{ tahun }}.</p>
        <p v-if="!ssFetchFailed && unwrapList(ssRaw).length" class="uk-empty-hint">
          Klik <strong>Tambah indikator</strong> untuk memulai.
        </p>
        <div class="uk-empty-actions">
          <button
            v-if="unwrapList(ssRaw).length"
            type="button"
            class="uk-reload-btn uk-reload-btn--primary"
            @click="showAddPanel = true"
          >
            Tambah indikator
          </button>
          <button type="button" class="uk-reload-btn" :disabled="loading" @click="reloadFromServer">
            Muat ulang
          </button>
        </div>
      </div>

      <div v-else-if="!filteredPlanningGroups.length" class="uk-empty uk-empty--in-panel">
        <p>Tidak ada hasil untuk pencarian.</p>
      </div>

      <div v-else class="uk-acc-wrap">
        <article
          v-for="group in filteredPlanningGroups"
          :key="group.groupKey"
          class="uk-acc-card"
          :class="{ 'is-open': isSpExpanded(group.groupKey) }"
        >
          <div class="uk-acc-head-wrap">
            <button
              type="button"
              class="uk-acc-head"
              :aria-expanded="isSpExpanded(group.groupKey)"
              @click="toggleSp(group.groupKey)"
            >
              <IconChevronDown class="uk-acc-chevron" :size="18" stroke-width="2" />
              <span class="uk-sp-pill">{{ group.kodeSs }}</span>
              <span class="uk-acc-title" :title="group.sasaranTitle">{{ group.sasaranTitle }}</span>
              <span class="uk-acc-count">{{ group.indicators.length }} IK</span>
            </button>
            <span class="uk-acc-head-lock" @click.stop>
              <UnitInputLockChip :level="groupInputLockLevel(group.indicators)" table />
            </span>
          </div>
          <div v-show="isSpExpanded(group.groupKey)" class="uk-table-fit">
            <table class="uk-main-table">
              <colgroup>
                <col class="uk-w-no" />
                <col class="uk-w-ind" />
                <col class="uk-w-satuan" />
                <col class="uk-w-num" />
                <col class="uk-w-num" />
                <col class="uk-w-num" />
                <col class="uk-w-status" />
                <col class="uk-w-act" />
                <col class="uk-w-input" />
              </colgroup>
              <thead>
                <tr>
                  <th scope="col" class="uk-th uk-th-no">No</th>
                  <th scope="col" class="uk-th uk-th-ind">Indikator</th>
                  <th scope="col" class="uk-th uk-th-satuan">Satuan</th>
                  <th scope="col" class="uk-th uk-th-num">
                    <span class="uk-th-num-stack">
                      <span class="uk-th-main">Baseline</span>
                    </span>
                  </th>
                  <th scope="col" class="uk-th uk-th-num">
                    <span class="uk-th-num-stack">
                      <span class="uk-th-main">Target Renstra</span>
                      <span class="uk-th-sub">{{ tahun }}</span>
                    </span>
                  </th>
                  <th scope="col" class="uk-th uk-th-num">
                    <span class="uk-th-num-stack">
                      <span class="uk-th-main">Target PK</span>
                    </span>
                  </th>
                  <th scope="col" class="uk-th uk-th-status">Status</th>
                  <th scope="col" class="uk-th uk-th-act">Aksi</th>
                  <th scope="col" class="uk-th uk-th-input" title="Kunci input verifikator">
                    <span class="uk-sr-only">Kunci</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="(card, index) in group.indicators"
                  :key="card.rowKey"
                  class="uk-row"
                  tabindex="0"
                  @click="openDetail(card)"
                  @keydown.enter.prevent="openDetail(card)"
                >
                  <td class="uk-col-no">{{ index + 1 }}</td>
                  <td class="uk-col-ind">
                    <div class="uk-ind-cell">
                      <div class="uk-ind-cell__meta">
                        <span v-if="card.kodeIk" class="uk-ik-pill">{{ card.kodeIk }}</span>
                        <span v-if="card.kinerjaUtama" class="uk-badge uk-badge--inline">Utama</span>
                      </div>
                      <p class="uk-ind-cell__text" :title="card.indikatorLabel">{{ card.indikatorLabel }}</p>
                    </div>
                  </td>
                  <td class="uk-col-satuan" :title="card.satuanDisplay">{{ card.satuanDisplay }}</td>
                  <td class="uk-col-num uk-num">
                    {{ card.baselineDisplay }}
                    <span
                      v-if="card.baselineSumberLabel"
                      class="uk-bl-src"
                      :class="card.baselineSumberLabel === 'Usulan' ? 'uk-bl-src--manual' : 'uk-bl-src--pm'"
                    >{{ card.baselineSumberLabel }}</span>
                  </td>
                  <td class="uk-col-num uk-num">{{ card.targetRenstra }}</td>
                  <td class="uk-col-num uk-num uk-pk-cell" :title="card.targetPkHint">
                    {{ card.targetPkDisplay }}
                  </td>
                  <td class="uk-col-status">
                    <span class="uk-status uk-status--table" :class="`uk-status--${card.statusTone}`">
                      {{ card.tableStatusLabel }}
                    </span>
                  </td>
                  <td class="uk-col-act">
                    <button type="button" class="uk-row-btn" @click.stop="openDetail(card)">
                      Usulan
                      <IconChevronRight :size="16" stroke-width="2.5" />
                    </button>
                  </td>
                  <td class="uk-col-input" @click.stop>
                    <UnitInputLockChip :level="card.inputLockLevel" table />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </article>
      </div>
    </div>

    <!-- Detail usulan (satu indikator) -->
    <article v-else class="uk-detail">
      <div class="uk-detail-bar">
        <button type="button" class="uk-back" @click="closeDetail">
          <IconArrowLeft :size="18" stroke-width="2.5" />
          Kembali ke daftar
        </button>
        <div class="uk-detail-bar-badges">
          <UnitInputLockChip :level="selectedCard.inputLockLevel" />
          <span class="uk-status" :class="`uk-status--${selectedCard.statusTone}`">
            {{ selectedCard.statusLabel }}
          </span>
        </div>
      </div>

      <header class="uk-detail-head">
        <p class="uk-detail-kode">{{ selectedCard.kode }}</p>
        <h2 class="uk-detail-sasaran">{{ selectedCard.sasaranTitle }}</h2>
        <p class="uk-detail-ind">{{ selectedCard.indikatorLabel }}</p>
        <p class="uk-detail-meta">
          Satuan: <strong>{{ selectedCard.satuanDisplay }}</strong>
        </p>
        <span v-if="selectedCard.kinerjaUtama" class="uk-badge">Kinerja utama</span>
      </header>


      <div v-if="selectedPkRecord?.status === 'rejected' && selectedPkCatatan" class="uk-catatan-banner">
        <p class="uk-catatan-title">Catatan verifikator (penolakan)</p>
        <p class="uk-catatan-body">{{ selectedPkCatatan }}</p>
        <p class="uk-catatan-hint">Revisi usulan lalu ajukan kembali bila input verifikator sudah dibuka.</p>
      </div>

      <div v-else-if="selectedPkRecord?.status === 'proposed'" class="uk-info-banner">
        Usulan sudah diajukan — menunggu verifikator. Anda tidak dapat mengubah data sampai disetujui atau ditolak.
      </div>

      <div class="uk-detail-grid">
        <div class="uk-detail-main">
          <section class="uk-panel uk-panel--ref">
            <h3 class="uk-panel-title">Acuan &amp; baseline</h3>
            <p class="uk-panel-lead uk-panel-lead--ref">
              Pakem Renstra dan capaian acuan — bandingkan sebelum mengisi usulan PK di bawah.
            </p>
            <div class="uk-ref-layout">
              <div class="uk-ref-metrics">
                <div class="uk-ref-metric">
                  <span class="uk-label">Target Renstra {{ tahun }}</span>
                  <p class="uk-read uk-read--metric">{{ selectedCard.targetRenstra }}</p>
                </div>
                <div v-if="selectedSaranPemantauan" class="uk-ref-metric">
                  <span class="uk-label">Saran pemantauan {{ baselineAcuanYear }}</span>
                  <p class="uk-read uk-read--metric">{{ selectedSaranPemantauan }}</p>
                  <p class="uk-hint">Salin ke baseline bila sesuai.</p>
                </div>
              </div>
              <div class="uk-baseline-row">
                <div class="uk-field-pair">
                  <div class="uk-field uk-field--value">
                    <label class="uk-label" :for="`bl-${selectedCard.rowKey}`">Baseline (capaian acuan)</label>
                    <input
                      :id="`bl-${selectedCard.rowKey}`"
                      v-model="formFor(selectedCard.rowKey).baselineUsulan"
                      type="text"
                      inputmode="decimal"
                      class="uk-input uk-input--subtle"
                      :disabled="!selectedCard.canEdit || persistPhase !== null"
                      placeholder="0 jika belum ada"
                    />
                    <p class="uk-hint uk-hint--value">{{ selectedBaselineNote }}</p>
                  </div>
                  <div v-if="selectedShowBaselineLink" class="uk-field">
                    <label class="uk-label" :for="`bllink-${selectedCard.rowKey}`">
                      Link kertas kerja baseline <span class="req">*</span>
                    </label>
                    <input
                      :id="`bllink-${selectedCard.rowKey}`"
                      v-model="formFor(selectedCard.rowKey).baselineLinkReferensi"
                      type="text"
                      class="uk-input uk-input--subtle"
                      autocomplete="url"
                      :disabled="!selectedCard.canEdit || persistPhase !== null"
                      placeholder="https://drive.google.com/..."
                    />
                    <p class="uk-hint">Bukti baseline — terpisah dari link target PK.</p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section class="uk-panel uk-panel--primary">
            <h3 class="uk-panel-title uk-panel-title--primary">Usulan Target PK {{ tahun }}</h3>
            <p class="uk-panel-lead uk-panel-lead--primary">
              Nilai yang diajukan ke verifikator beserta bukti kertas kerjanya.
            </p>
            <div class="uk-pk-layout">
              <div class="uk-field-pair">
                <div class="uk-field uk-field--value">
                  <label class="uk-label uk-label--primary" :for="`pk-${selectedCard.rowKey}`">
                    Nilai usulan target PK <span class="req">*</span>
                  </label>
                  <input
                    :id="`pk-${selectedCard.rowKey}`"
                    v-model="formFor(selectedCard.rowKey).targetUsulan"
                    type="text"
                    inputmode="decimal"
                    class="uk-input uk-input--hero"
                    :disabled="!selectedCard.canEdit || persistPhase !== null"
                    placeholder="Contoh: 95"
                  />
                  <p class="uk-hint uk-hint--value">{{ PK_TARGET_VALUE_HINT }}</p>
                </div>
                <div v-if="selectedShowPkLink" class="uk-field">
                  <label class="uk-label" :for="`link-${selectedCard.rowKey}`">
                    Link kertas kerja target PK <span class="req">*</span>
                  </label>
                  <input
                    :id="`link-${selectedCard.rowKey}`"
                    v-model="formFor(selectedCard.rowKey).linkReferensi"
                    type="text"
                    class="uk-input"
                    autocomplete="url"
                    :disabled="!selectedCard.canEdit || persistPhase !== null"
                    placeholder="https://drive.google.com/..."
                  />
                  <p class="uk-hint">Bukti perhitungan <strong>usulan target</strong> (bukan baseline).</p>
                </div>
              </div>
            </div>
          </section>
        </div>

        <StrategisPkUsulanRiwayat
          ref="historyPanelRef"
          class="uk-detail-aside"
          :indikator-strategis-id="selectedHistoryIndikatorId"
          :unit-kerja-id="selectedHistoryUnitId"
          :tahun="Number(tahun)"
          :refresh-token="historyRefreshToken"
        />
      </div>

      <footer class="uk-foot">
        <div class="uk-foot-copy">
          <p class="uk-foot-tip">
            Usulan hanya untuk indikator ini. Simpan draft jika belum selesai, lalu ajukan ke verifikator.
          </p>
          <p v-if="!selectedCard.canEdit" class="uk-foot-warn">
            {{ editBlockedReason(selectedCard) }}
          </p>
          <p v-else-if="removeBlockedReason" class="uk-foot-warn">
            {{ removeBlockedReason }}
          </p>
        </div>
        <div class="uk-foot-actions">
          <button
            v-if="canRemoveSelected"
            type="button"
            class="uk-btn uk-btn--danger-ghost"
            :disabled="removePhase || persistPhase !== null"
            title="Keluarkan indikator dari daftar (hanya draft)"
            @click="removeFromPlanning()"
          >
            {{ removePhase ? 'Menghapus…' : 'Hapus dari daftar' }}
          </button>
          <button
            type="button"
            class="uk-btn uk-btn--ghost"
            :disabled="!selectedCard.canEdit || persistPhase !== null"
            @click="saveDraft()"
          >
            {{ persistPhase === 'draft' ? 'Menyimpan…' : 'Simpan draft' }}
          </button>
          <button
            type="button"
            class="uk-btn uk-btn--primary"
            :disabled="!selectedCard.canSubmit || persistPhase !== null"
            @click="submitUsulan()"
          >
            {{ persistPhase === 'proposed' ? 'Mengajukan…' : 'Ajukan ke verifikator' }}
          </button>
        </div>
      </footer>
    </article>

    <PerencanaanSsTambahIndikatorPanel
      v-if="showAddPanel"
      :tahun="tahun"
      :unit-kerja-id="unitKerjaId"
      :sasaran-options="sasaranOptions"
      :planned-indikator-ids="plannedIndikatorIds"
      @close="showAddPanel = false"
      @added="onIndikatorAdded"
    />

    <MasterConfirmDialog
      :open="removeConfirmOpen"
      :title="removeConfirmCopy.title"
      :message="removeConfirmCopy.message"
      :hint="removeConfirmCopy.hint"
      eyebrow="Perencanaan sasaran strategis"
      confirm-text="Hapus dari daftar"
      cancel-text="Batal"
      :loading="removePhase"
      loading-text="Menghapus…"
      variant="danger"
      @update:open="removeConfirmOpen = $event"
      @confirm="executeRemoveFromPlanning"
      @cancel="removeConfirmOpen = false"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import {
  IconArrowLeft,
  IconCalendarEvent,
  IconChartBar,
  IconChevronDown,
  IconChevronRight,
  IconClockHour4,
  IconLayoutGrid,
  IconPlus,
  IconSearch,
  IconShieldCheck,
} from '@tabler/icons-vue'
import PerencanaanSsTambahIndikatorPanel from '@/components/kinerja/PerencanaanSsTambahIndikatorPanel.vue'
import MasterConfirmDialog from '@/components/UI/MasterConfirmDialog.vue'
import {
  copyForRemoveFromPlanningList,
  isRenstraLinkedPlanningCard,
  type RemovePlanningConfirmCopy,
} from '@/utils/perencanaanRemoveFromListConfirm'
import { buildSsPlanningGroups } from '@/utils/buildSsPlanningGroups'
import {
  findMasterSsById,
  resolveSsDisplayKodeForPlanning,
  listSsOptionsForPlanning,
  parseSsIdFromFlatRow,
  distinctMasterSsTargetYears,
} from '@/utils/sasaranStrategisApi'
import {
  masterIndikatorIdFromRow,
  masterIndikatorKodeDisplay,
  masterIndikatorNamaFromRow,
  masterRenstraTargetDisplay,
  masterSasaranIdFromRow,
  unwrapMasterFlatList,
  findMasterRowByIndikatorId,
} from '@/utils/kinerjaMasterBridge'
import { resolveAuthUnitLevel } from '@/utils/unitKinerjaScope'
import FilterDropdown from '@/components/FilterDropdown.vue'
import UnitInputLockBanner from '@/components/unit/UnitInputLockBanner.vue'
import UnitInputLockChip from '@/components/unit/UnitInputLockChip.vue'
import { unitInputAccessKey } from '@/utils/verifikatorInputAccessKeys'
import { resolveGroupInputLockLevel, resolveUnitInputLockLevel } from '@/utils/unitInputLockDisplay'
import type { UnitInputLockLevel } from '@/utils/unitInputLockDisplay'
import StrategisPkUsulanRiwayat from '@/components/kinerja/StrategisPkUsulanRiwayat.vue'
import { useAuthUser } from '~/composables/useAuthUser'
import { useVerifikatorLevelInputAccess } from '~/composables/useVerifikatorLevelInputAccess'
import { getRenstraDefaultYear } from '@/utils/masterSasaranDisplay'
import { useRenstraPeriodScope } from '@/composables/useRenstraPeriodScope'
import {
  getLevelPkUsulan,
  levelPkStatusLabel,
  listLevelPkUsulan,
  removeLevelPkUsulan,
  saveLevelPkUsulan,
} from '@/utils/kinerjaIntegrationStore'
import { perencanaanPkStatusUi, type PkUsulanStatus } from '@/utils/kinerjaTargetDisplay'
import {
  strategisIntegrationRowKey,
  resolveStrategisRecordId,
} from '@/utils/kinerjaStrategisRecordId'
import { useKinerjaIntegrationSync } from '~/composables/useKinerjaIntegrationSync'
import {
  apiDeleteIndikatorStrategisUsulanUnit,
  apiDeleteStrategisPk,
  apiListStrategisPk,
  apiSaveStrategisPkDraft,
  apiSubmitStrategisPk,
  canUnitRemoveStrategisPkFromPlanning,
  hydrateStrategisPkFromApi,
  type StrategisPkUsulanApiRow,
  isStrategisPkApiError,
  strategisPkApiMessage,
  strategisPkApiStatus,
  buildStrategisPkApiBody,
  mapApiRowToLevelRecord,
  resolveStrategisIndikatorIdForApi,
} from '@/utils/strategisPkUsulanApi'
import {
  appendLocalStrategisPkHistory,
  type PkUsulanHistoryEvent,
} from '@/utils/strategisPkUsulanHistory'
import { useToast } from '#imports'
import {
  resolveSsPlanningBaselineNilai,
  usePerencanaanSsPlanningBaseline,
} from '~/composables/usePerencanaanSsPlanningBaseline'
import { normalizeSatuanPresentaseNilai } from '@/utils/indikatorSatuan'
import { planningBaselineSumberShortLabel } from '@/utils/planningBaselineResolve'
import {
  baselineFormFilled,
  PK_BASELINE_HINT_DEFAULT,
  PK_TARGET_VALUE_HINT,
  pkBaselineReferensiUrl,
  resolvePkSubmitBaselineFields,
} from '@/utils/perencanaanPkBaselineForm'
import { meaningfulPkBaselineNilai } from '@/utils/planningBaselineResolve'

type CardModel = {
  rowKey: string
  recordId: number | string
  indikatorStrategisId: number | null
  pkUsulanId: number | null
  ssId: number
  unitKerjaId: number | null
  kode: string
  kodeIk: string
  sasaranTitle: string
  indikatorLabel: string
  satuanDisplay: string
  kinerjaUtama: boolean
  baselineDisplay: string
  /** true jika baseline dari laporan pemantauan tahun sebelumnya */
  baselineFromPemantauan: boolean
  baselineSumberLabel?: string | null
  targetRenstra: string
  /** Tampilan kolom Target PK (Penilaian Kinerja). */
  targetPkDisplay: string
  targetPkHint: string
  tableStatusLabel: string
  statusLabel: string
  statusTone: string
  canEdit: boolean
  canSubmit: boolean
  inputOpen: boolean
  inputLockLevel: UnitInputLockLevel
}


const toast = useToast()
const { authUser } = useAuthUser()
const unitName = computed(() => String(authUser.value?.unit_kerja || '').trim())
const institutionSsScope = computed(() => resolveAuthUnitLevel(authUser.value) === 0)
const tahun = ref(getRenstraDefaultYear())
const masterYearHint = ref('')
const { yearOptions, canMutateRenstraData } = useRenstraPeriodScope()
const baselineAcuanYear = computed(() => {
  const y = Number(tahun.value)
  return Number.isFinite(y) ? y - 1 : '—'
})
const integrationRev = ref(0)
const selectedRowKey = ref<string | null>(null)
const actionFeedback = ref<{ tone: 'ok' | 'err' | 'info'; text: string } | null>(null)
const persistPhase = ref<'draft' | 'proposed' | null>(null)
const removePhase = ref(false)
const removeConfirmOpen = ref(false)
const removeConfirmCopy = ref<RemovePlanningConfirmCopy>({
  title: '',
  message: '',
  hint: '',
})
const historyRefreshToken = ref(0)
const historyPanelRef = ref<InstanceType<typeof StrategisPkUsulanRiwayat> | null>(null)
const pkApiRows = ref<StrategisPkUsulanApiRow[]>([])
const showAddPanel = ref(false)
const searchQuery = ref('')
const expandedSsKeys = ref(new Set<string>())
let actionFeedbackTimer: ReturnType<typeof setTimeout> | null = null

function showActionFeedback(tone: 'ok' | 'err' | 'info', text: string) {
  actionFeedback.value = { tone, text }
  if (actionFeedbackTimer) clearTimeout(actionFeedbackTimer)
  actionFeedbackTimer = setTimeout(() => {
    actionFeedback.value = null
  }, 6000)
}

const scopeKey = computed(() => `strategis-${tahun.value}`)
const { isIndikatorInputOpen, isUnitInputOpen, allRowsOpen, reloadInputAccess } =
  useVerifikatorLevelInputAccess(scopeKey)

function groupInputLockLevel(indicators: CardModel[]): UnitInputLockLevel {
  return resolveGroupInputLockLevel(indicators.map((c) => c.inputLockLevel))
}

function resolveInputLockLevel(rowKey: string, recordId: number | string): UnitInputLockLevel {
  const uKey = unitInputAccessKey(unitKerjaId.value, unitName.value)
  return resolveUnitInputLockLevel({
    globalOpen: allRowsOpen.value,
    unitOpen: isUnitInputOpen(uKey),
    indikatorOpen: isIndikatorInputOpen(unitKerjaId.value, unitName.value, recordId, rowKey),
  })
}

function resolveCardEditState(rowKey: string, recordId: number | string) {
  const y = Number(tahun.value)
  const stored = Number.isFinite(y) ? getLevelPkUsulan('strategis', recordId, y) : null
  const status = stored?.status ?? null
  const inputOpen = isIndikatorInputOpen(
    unitKerjaId.value,
    '',
    recordId,
    rowKey,
  )
  const locked = status === 'proposed' || status === 'approved'
  if (status === 'rejected' && canMutateRenstraData.value) {
    return { canEdit: true, canSubmit: true, inputOpen, status }
  }
  const canEdit = canMutateRenstraData.value && inputOpen && !locked
  return { canEdit, canSubmit: canEdit, inputOpen, status }
}

const unitKerjaId = computed((): number | null => {
  const u = authUser.value
  if (u?.unit_kerja_id != null && Number.isFinite(Number(u.unit_kerja_id))) {
    return Number(u.unit_kerja_id)
  }
  for (const r of u?.roles ?? []) {
    if (r.unit_kerja_id != null && Number.isFinite(Number(r.unit_kerja_id))) {
      return Number(r.unit_kerja_id)
    }
  }
  return null
})

const { capaianByIndikatorId, manualByKey, refreshPemantauanBaseline } = usePerencanaanSsPlanningBaseline(
  tahun,
  unitKerjaId,
  unitName,
)

const ssRaw = ref<unknown>([])
const loading = ref(false)
const ssFetchFailed = ref(false)
const ssLoadedViaUnitEndpoint = ref(false)

async function loadSsMaster() {
  loading.value = true
  ssFetchFailed.value = false
  ssLoadedViaUnitEndpoint.value = false
  masterYearHint.value = ''
  try {
    ssRaw.value = await $fetch<unknown>('/api/sasaran-strategis')
    const years = distinctMasterSsTargetYears(ssRaw.value)
    const y = String(tahun.value)
    if (years.length && !years.includes(y)) {
      masterYearHint.value = `Belum ada target Renstra IKSS untuk tahun ${y} di master. Tahun target terisi: ${years.join(', ')}. Lengkapi di Master Sasaran Strategis atau ubah filter tahun.`
    }
  } catch {
    ssRaw.value = []
    ssFetchFailed.value = true
  } finally {
    loading.value = false
  }
}

function refresh() {
  return loadSsMaster()
}

async function reloadFromServer() {
  await loadSsMaster()
  await pullPkFromDatabase()
  await refreshPemantauanBaseline()
  await reloadInputAccess()
  if (!ssFetchFailed.value && unwrapList(ssRaw.value).length) {
    showActionFeedback('ok', 'Data telah dimuat ulang.')
  } else if (ssFetchFailed.value) {
    showActionFeedback('err', 'Data belum dapat dimuat. Coba lagi.')
  }
}

async function pullPkFromDatabase() {
  const y = Number(tahun.value)
  if (!Number.isFinite(y)) return
  try {
    const rows = await apiListStrategisPk({
      tahun: y,
      unitKerjaId: unitKerjaId.value,
    })
    pkApiRows.value = rows ?? []
    await hydrateStrategisPkFromApi({
      tahun: y,
      unitKerjaId: unitKerjaId.value,
    })
    await refreshPemantauanBaseline()
    integrationRev.value++
    syncFormsFromStore()
  } catch {
    /* DB belum migrate / backend mati — tetap pakai cache lokal */
  }
}

function onWindowFocusPullPk() {
  void pullPkFromDatabase()
}

onMounted(() => {
  void loadSsMaster()
  void pullPkFromDatabase()
  void reloadInputAccess()
  window.addEventListener('focus', onWindowFocusPullPk)
})

onUnmounted(() => {
  window.removeEventListener('focus', onWindowFocusPullPk)
})

watch(unitKerjaId, () => {
  void loadSsMaster()
})

useKinerjaIntegrationSync(() => {
  integrationRev.value++
  syncFormsFromStore()
})

const cardForms = reactive<
  Record<
    string,
    {
      baselineUsulan: string | number
      baselineLinkReferensi: string
      targetUsulan: string | number
      linkReferensi: string
    }
  >
>({})

/** v-model input type=number bisa mengisi number — jangan panggil .trim() langsung. */
function formFieldText(value: unknown): string {
  if (value == null) return ''
  return String(value).trim()
}

function parseOptionalFormNumber(value: unknown): number | null {
  const s = formFieldText(value)
  if (s === '') return null
  const n = Number(s)
  return Number.isFinite(n) ? n : null
}

const unwrapList = unwrapMasterFlatList

function targetForYear(row: Record<string, unknown>, year: string): string {
  return masterRenstraTargetDisplay(row, year, 'SS')
}

function rowUnit(row: Record<string, unknown>): string {
  return String(row.unit_kerja ?? row.unitKerjaNama ?? row.pengampu ?? '').trim()
}

function rowUnitKerjaId(row: Record<string, unknown>): number | null {
  const v = row.unitKerjaId ?? row.unit_kerja_id
  if (v == null || v === '') return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

/** Cocokkan baris master ke unit login. SS Kepala LAN = seluruh baris Renstra institusi. */
function rowMatchesLoggedUnit(row: Record<string, unknown>): boolean {
  if (institutionSsScope.value) return true
  const uid = unitKerjaId.value
  const rowId = rowUnitKerjaId(row)
  if (uid != null && rowId != null && rowId === uid) return true
  if (ssLoadedViaUnitEndpoint.value && uid != null) return true
  const uName = unitName.value.toLowerCase()
  if (!uName) return true
  const uk = rowUnit(row).toLowerCase()
  if (!uk) return true
  if (uk.includes(uName) || uName.includes(uk)) return true
  const uKode = String(authUser.value?.unit_kerja_kode ?? authUser.value?.roles?.[0]?.unit_kerja_kode ?? '')
    .trim()
    .toLowerCase()
  if (uKode && uk.includes(uKode.replace(/_/g, ' '))) return true
  return false
}

function baselineForIndikator(
  indikatorStrategisId: number | null,
  rowBaseline: unknown,
  unitId?: number | null,
): ReturnType<typeof resolveSsPlanningBaselineNilai> {
  void capaianByIndikatorId.value
  void manualByKey.value
  const uk = unitId ?? unitKerjaId.value
  return resolveSsPlanningBaselineNilai(indikatorStrategisId, rowBaseline, capaianByIndikatorId.value, {
    unitKerjaId: uk,
    manualByKey: manualByKey.value,
  })
}

function suggestedBaselineNilai(card: CardModel): number | null {
  const master =
    card.indikatorStrategisId != null
      ? masterRowsByIndikatorId().get(card.indikatorStrategisId)
      : undefined
  return baselineForIndikator(card.indikatorStrategisId, master?.baseline, card.unitKerjaId).nilai
}

function baselineNilaiForCard(card: CardModel, formBaseline?: string | number): number | null {
  const fromForm = parseOptionalFormNumber(formBaseline ?? '')
  if (fromForm != null) return fromForm
  const y = Number(tahun.value)
  if (!Number.isFinite(y)) return null
  const stored = getLevelPkUsulan('strategis', card.recordId, y)
  if (stored?.baselineNilai != null && Number.isFinite(stored.baselineNilai)) {
    return stored.baselineNilai
  }
  return suggestedBaselineNilai(card)
}

/** Label status di tabel unit (Draft / Diusulkan / Ditolak / Disetujui). */
function tablePkStatusLabel(status: PkUsulanStatus): string {
  switch (status) {
    case 'approved':
      return 'Disetujui'
    case 'rejected':
      return 'Ditolak'
    case 'proposed':
      return 'Diusulkan'
    case 'draft':
      return 'Draft'
    default:
      return 'Draft'
  }
}

function targetPkColumn(
  stored: ReturnType<typeof getLevelPkUsulan>,
): { display: string; hint: string } {
  if (stored?.status === 'approved' && stored.targetDisetujui != null) {
    return {
      display: String(stored.targetDisetujui),
      hint: 'Target PK resmi (disetujui verifikator)',
    }
  }
  if (stored?.targetUsulan != null) {
    const hint =
      stored.status === 'proposed'
        ? 'Usulan unit · menunggu verifikator'
        : stored.status === 'rejected'
          ? 'Usulan ditolak · revisi jika input dibuka'
          : 'Draft usulan unit'
    return { display: String(stored.targetUsulan), hint }
  }
  return {
    display: '0',
    hint: 'Belum diusulkan — isi lewat tombol Usulan',
  }
}

function masterRowsByIndikatorId(): Map<number, Record<string, unknown>> {
  const map = new Map<number, Record<string, unknown>>()
  for (const row of unwrapList(ssRaw.value)) {
    if (!rowMatchesLoggedUnit(row)) continue
    const indId = masterIndikatorIdFromRow(row, 'SS')
    if (indId != null) map.set(indId, row)
  }
  return map
}

function ssKodeForRow(row: Record<string, unknown>, ssId: number): string {
  const resolved = resolveSsDisplayKodeForPlanning(ssRaw.value, ssId, row)
  if (resolved) return resolved
  const hit = findMasterSsById(ssRaw.value, ssId)
  return hit?.kode ?? '—'
}

function satuanDisplayForRow(row: Record<string, unknown>, indikatorLabel: string): string {
  const db = String(
    row.satuan ?? row.indikatorSatuan ?? row.satuan_usulan ?? row.satuanUsulan ?? '',
  ).trim()
  if (db) return db
  return normalizeSatuanPresentaseNilai(indikatorLabel, null) === 'PRESENTASE' ? 'Persentase' : 'Nilai'
}

function rowFromPkApi(apiRow: StrategisPkUsulanApiRow): Record<string, unknown> {
  const indId = Number(apiRow.indikatorStrategisId ?? apiRow.indikatorId ?? 0)
  const pkId = Number(apiRow.pkUsulanId ?? apiRow.id ?? 0)
  const ssId = Number(apiRow.ssId ?? 0)
  const kodeSs = resolveSsDisplayKodeForPlanning(ssRaw.value, ssId, {
    kode_ss: apiRow.kodeSs,
    kodeSs: apiRow.kodeSs,
  })
  const r = apiRow as Record<string, unknown>
  const label = String(
    r.indikatorStrategis ?? r.indikator_strategis ?? r.namaIkuUsulan ?? 'Indikator usulan unit',
  ).trim()
  return {
    id: ssId,
    ssId,
    recordId: apiRow.recordId,
    indikatorId: Number.isFinite(indId) && indId > 0 ? indId : 0,
    pkUsulanId: Number.isFinite(pkId) && pkId > 0 ? pkId : null,
    kode: kodeSs || apiRow.kodeSs,
    kode_ss: kodeSs || apiRow.kodeSs,
    indikatorKode: apiRow.kodeIkss ?? '',
    kode_iku: apiRow.kodeIkss ?? '',
    sasaranText: r.sasaranStrategisText ?? r.sasaranText,
    indikator_strategis: label,
    satuan: apiRow.satuanUsulan ?? '',
    satuanUsulan: apiRow.satuanUsulan ?? '',
    unitKerjaId: apiRow.unitKerjaId,
  }
}

function buildCardFromMasterRow(row: Record<string, unknown>, lineIndex: number): CardModel {
  const id = masterSasaranIdFromRow(row, 'SS')
  const recordId = resolveStrategisRecordId(row, lineIndex)
  const rowKey = strategisIntegrationRowKey(recordId)
  const y = Number(tahun.value)
  const stored = Number.isFinite(y) ? getLevelPkUsulan('strategis', recordId, y) : null
  const pkUi = perencanaanPkStatusUi(
    stored
      ? {
          indikatorStrategisId: 0,
          tahun: y,
          targetUsulan: stored.targetUsulan ?? null,
          targetDisetujui: stored.targetDisetujui ?? null,
          status: stored.status ?? 'empty',
          unitKerja: stored.unitKerja,
        }
      : null,
  )
  const edit = resolveCardEditState(rowKey, recordId)
  const pkStatus: PkUsulanStatus = stored?.status ?? pkUi.status
  const pkCol = targetPkColumn(stored)
  const ssId = id || Number(row.ssId ?? 0)
  const indikatorStrategisId =
    Number(row.indikatorId ?? row.indikator_id ?? row.indikatorStrategisId ?? 0) ||
    masterIndikatorIdFromRow(row, 'SS') ||
    0
  const pkUsulanId = Number(row.pkUsulanId ?? 0)
  const rowUnitKerjaId =
    row.unitKerjaId != null
      ? Number(row.unitKerjaId)
      : row.unit_kerja_id != null
        ? Number(row.unit_kerja_id)
        : unitKerjaId.value

  const blSaran = baselineForIndikator(
    Number.isFinite(indikatorStrategisId) && indikatorStrategisId > 0 ? indikatorStrategisId : null,
    row.baseline,
    rowUnitKerjaId,
  )
  const blDisplay =
    stored?.baselineNilai != null && Number.isFinite(stored.baselineNilai)
      ? String(stored.baselineNilai)
      : blSaran.display
  const blFromPm = stored?.baselineNilai != null ? false : blSaran.fromPemantauan
  const blSumber = stored?.baselineNilai != null ? 'usulan_pk' : blSaran.sumber

  return {
    rowKey,
    recordId,
    indikatorStrategisId:
      Number.isFinite(indikatorStrategisId) && indikatorStrategisId > 0 ? indikatorStrategisId : null,
    pkUsulanId: Number.isFinite(pkUsulanId) && pkUsulanId > 0 ? pkUsulanId : null,
    ssId: Number.isFinite(ssId) ? ssId : 0,
    unitKerjaId: rowUnitKerjaId,
    kode: ssKodeForRow(row, Number.isFinite(ssId) ? ssId : id),
    kodeIk: masterIndikatorKodeDisplay(row, 'SS'),
    sasaranTitle: String(row.sasaranText ?? row.sasaranText ?? row.sasaran ?? ''),
    indikatorLabel: String(
      row.indikator_strategis ??
        row.indikatorStrategis ??
        masterIndikatorNamaFromRow(row) ??
        'Indikator',
    ),
    satuanDisplay: satuanDisplayForRow(
      row,
      String(row.indikator_strategis ?? row.indikatorStrategis ?? masterIndikatorNamaFromRow(row)),
    ),
    kinerjaUtama: Boolean(row.kinerja_utama ?? row.isKinerjaUtama),
    baselineDisplay: blDisplay,
    baselineFromPemantauan: blFromPm,
    baselineSumberLabel: planningBaselineSumberShortLabel(blSumber, blFromPm),
    targetRenstra: targetForYear(row, tahun.value),
    targetPkDisplay: pkCol.display,
    targetPkHint: pkCol.hint,
    tableStatusLabel: tablePkStatusLabel(pkStatus),
    statusLabel: stored ? levelPkStatusLabel(stored.status) : pkUi.label,
    statusTone: pkUi.tone,
    canEdit: edit.canEdit,
    canSubmit: edit.canSubmit,
    inputOpen: edit.inputOpen,
    inputLockLevel: resolveInputLockLevel(rowKey, recordId),
  }
}

const cards = computed((): CardModel[] => {
  void integrationRev.value
  void capaianByIndikatorId.value
  const y = Number(tahun.value)
  if (!Number.isFinite(y)) return []

  const masterByInd = masterRowsByIndikatorId()
  const ukId = unitKerjaId.value
  const seenInd = new Set<number | string>()
  const out: CardModel[] = []

  const pushRow = (row: Record<string, unknown>) => {
    const indId = masterIndikatorIdFromRow(row, 'SS')
    const pkId = Number(row.pkUsulanId ?? 0)
    const dedupe = indId != null && indId > 0 ? indId : pkId > 0 ? `pk-${pkId}` : null
    if (dedupe != null && seenInd.has(dedupe)) return
    const card = buildCardFromMasterRow(row, out.length)
    if (card.indikatorStrategisId != null) seenInd.add(card.indikatorStrategisId)
    else if (card.pkUsulanId != null) seenInd.add(`pk-${card.pkUsulanId}`)
    out.push(card)
  }

  for (const apiRow of pkApiRows.value) {
    if (Number(apiRow.tahun) !== y) continue
    if (ukId != null && apiRow.unitKerjaId != null && Number(apiRow.unitKerjaId) !== ukId) continue
    const indId = Number(apiRow.indikatorStrategisId ?? apiRow.indikatorId ?? 0)
    const pkId = Number(apiRow.pkUsulanId ?? apiRow.id ?? 0)
    if ((!Number.isFinite(indId) || indId <= 0) && (!Number.isFinite(pkId) || pkId <= 0)) continue
    const master =
      indId > 0
        ? masterByInd.get(indId) ?? findMasterRowByIndikatorId(ssRaw.value, 'SS', indId)
        : null
    pushRow(master ?? rowFromPkApi(apiRow))
  }

  const uName = unitName.value.trim().toLowerCase()
  for (const stored of listLevelPkUsulan()) {
    if (stored.level !== 'strategis' || stored.tahun !== y) continue
    if (uName) {
      const su = stored.unitKerja.trim().toLowerCase()
      if (su && su !== uName && !su.includes(uName) && !uName.includes(su)) continue
    }
    const rid = stored.recordId
    const dedupeKey =
      typeof rid === 'string' && rid.startsWith('pk-')
        ? rid
        : typeof rid === 'number' && Number.isFinite(rid) && rid > 0
          ? rid
          : null
    if (dedupeKey == null || seenInd.has(dedupeKey)) continue
    if (typeof rid === 'number') {
      const master = masterByInd.get(rid)
      if (master) pushRow(master)
    }
  }

  return out
})

const planningGroups = computed(() => buildSsPlanningGroups(cards.value))

const planningSummary = computed(() => ({
  sasaranCount: planningGroups.value.length,
  indikatorCount: cards.value.length,
}))

const statusSummary = computed(() => {
  const out = { approved: 0, proposed: 0, rejected: 0, draft: 0 }
  for (const card of cards.value) {
    switch (card.tableStatusLabel) {
      case 'Disetujui':
        out.approved++
        break
      case 'Diusulkan':
        out.proposed++
        break
      case 'Ditolak':
        out.rejected++
        break
      default:
        out.draft++
    }
  }
  return out
})

const filteredPlanningGroups = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  if (!q) return planningGroups.value
  return planningGroups.value
    .map((g) => ({
      ...g,
      indicators: g.indicators.filter(
        (ind) =>
          ind.kodeIk.toLowerCase().includes(q) ||
          ind.indikatorLabel.toLowerCase().includes(q) ||
          ind.satuanDisplay.toLowerCase().includes(q) ||
          g.kodeSs.toLowerCase().includes(q) ||
          g.sasaranTitle.toLowerCase().includes(q),
      ),
    }))
    .filter((g) => g.indicators.length > 0)
})

const plannedIndikatorIds = computed(() =>
  cards.value
    .map((c) => c.indikatorStrategisId)
    .filter((id): id is number => id != null && id > 0),
)

const sasaranOptions = computed(() => {
  const fromMaster = listSsOptionsForPlanning(ssRaw.value, tahun.value)
  if (fromMaster.length) {
    return fromMaster.map((o) => ({ ssId: o.ssId, kode: o.kode, title: o.title }))
  }
  const seen = new Map<number, { ssId: number; kode: string; title: string }>()
  for (const row of unwrapList(ssRaw.value)) {
    if (!rowMatchesLoggedUnit(row)) continue
    const ssId = parseSsIdFromFlatRow(row)
    if (!ssId || seen.has(ssId)) continue
    const hit = findMasterSsById(ssRaw.value, ssId)
    seen.set(ssId, {
      ssId,
      kode: hit?.kode || resolveSsDisplayKodeForPlanning(ssRaw.value, ssId, row) || '—',
      title: hit?.sasaranText || String(row.sasaranText ?? row.namaSs ?? row.sasaran ?? '—'),
    })
  }
  return [...seen.values()].sort((a, b) => a.kode.localeCompare(b.kode, 'id', { numeric: true }))
})

function isSpExpanded(key: string) {
  return expandedSsKeys.value.has(key)
}

function toggleSp(key: string) {
  const next = new Set(expandedSsKeys.value)
  if (next.has(key)) next.delete(key)
  else next.add(key)
  expandedSsKeys.value = next
}

function expandAllSs() {
  expandedSsKeys.value = new Set(filteredPlanningGroups.value.map((g) => g.groupKey))
}

function collapseAllSs() {
  expandedSsKeys.value = new Set()
}

async function onIndikatorAdded(rowKey: string) {
  await pullPkFromDatabase()
  const card = cards.value.find((c) => c.rowKey === rowKey)
  if (card) {
    const gk = `ss-${card.ssId}`
    expandedSsKeys.value = new Set([...expandedSsKeys.value, gk])
    openDetail(card)
  }
}

watch(
  () => planningGroups.value.map((g) => g.groupKey).join(','),
  () => {
    if (expandedSsKeys.value.size === 0 && planningGroups.value.length) {
      expandAllSs()
    }
  },
  { immediate: true },
)

const selectedCard = computed(
  () => cards.value.find((c) => c.rowKey === selectedRowKey.value) ?? null,
)

const selectedSaranPemantauan = computed(() => {
  const card = selectedCard.value
  if (!card?.baselineFromPemantauan) return ''
  return card.baselineDisplay !== '0' ? card.baselineDisplay : ''
})

const selectedShowBaselineLink = computed(() => {
  const key = selectedRowKey.value
  if (!key) return false
  const f = cardForms[key]
  if (baselineFormFilled(f?.baselineUsulan)) return true
  if (String(f?.baselineLinkReferensi ?? '').trim()) return true
  const card = selectedCard.value
  if (card?.baselineSumberLabel === 'Usulan') return true
  return false
})

const selectedShowPkLink = computed(() => {
  const key = selectedRowKey.value
  if (!key) return false
  return baselineFormFilled(cardForms[key]?.targetUsulan)
})

const selectedBaselineNote = computed(() => {
  const card = selectedCard.value
  if (!card) return ''
  const y = baselineAcuanYear.value
  if (card.baselineFromPemantauan) {
    return `Boleh samakan dengan capaian pemantauan tahun ${y} atau isi manual.`
  }
  return PK_BASELINE_HINT_DEFAULT
})

const selectedPkRecord = computed(() => {
  const card = selectedCard.value
  if (!card) return null
  const y = Number(tahun.value)
  if (!Number.isFinite(y)) return null
  return getLevelPkUsulan('strategis', card.recordId, y)
})

function pkStatusForCard(card: CardModel): PkUsulanStatus | null {
  const y = Number(tahun.value)
  if (!Number.isFinite(y)) return null
  return getLevelPkUsulan('strategis', card.recordId, y)?.status ?? null
}

function canRemoveCardFromPlanning(card: CardModel): boolean {
  return canUnitRemoveStrategisPkFromPlanning(pkStatusForCard(card))
}

const canRemoveSelected = computed(() => {
  const c = selectedCard.value
  return c ? canRemoveCardFromPlanning(c) : false
})

const removeBlockedReason = computed(() => {
  const s = selectedPkRecord.value?.status
  if (s === 'proposed') return 'Tidak dapat dihapus — usulan sedang ditinjau verifikator.'
  if (s === 'approved') return 'Tidak dapat dihapus — Target PK sudah disetujui.'
  if (s === 'rejected') return 'Tidak dihapus dari daftar — perbaiki usulan lalu ajukan ulang.'
  return ''
})

const selectedPkCatatan = computed(() => {
  const c = selectedPkRecord.value?.catatanVerifikator
  return c != null && String(c).trim() !== '' ? String(c).trim() : ''
})

const selectedHistoryIndikatorId = computed((): number | null => {
  const card = selectedCard.value
  if (!card) return null
  return resolveStrategisIndikatorIdForApi(card.recordId, card.indikatorStrategisId)
})

const selectedHistoryUnitId = computed((): number | null => {
  const card = selectedCard.value
  if (!card) return null
  const uk = card.unitKerjaId ?? unitKerjaId.value
  return uk != null && Number.isFinite(uk) ? uk : null
})

function bumpHistoryRefresh() {
  historyRefreshToken.value++
}

function recordHistoryLocal(
  card: CardModel,
  eventType: PkUsulanHistoryEvent,
  baseline: number | null,
  target: number | null,
  link: string,
  actorRole: 'unit' | 'verifikator' = 'unit',
  catatan?: string | null,
) {
  const ind = resolveStrategisIndikatorIdForApi(card.recordId, card.indikatorStrategisId)
  const uk = card.unitKerjaId ?? unitKerjaId.value
  if (ind == null || uk == null) return
  const y = Number(tahun.value)
  if (!Number.isFinite(y)) return
  appendLocalStrategisPkHistory(ind, uk, y, {
    eventType,
    actorRole,
    baselineNilai: baseline,
    targetUsulan: target,
    linkReferensi: link,
    catatan: catatan ?? null,
  })
  void historyPanelRef.value?.reload?.()
  bumpHistoryRefresh()
}

function openDetail(card: CardModel) {
  selectedRowKey.value = card.rowKey
  ensureForm(card.rowKey)
  hydrateFormFromStore(card)
}

/** Isi form dari cache/DB sekali saat buka detail — jangan timpa saat user sedang mengetik. */
function hydrateFormFromStore(card: CardModel) {
  const y = Number(tahun.value)
  if (!Number.isFinite(y)) return
  const stored = getLevelPkUsulan('strategis', card.recordId, y)
  const f = formFor(card.rowKey)
  if (stored?.targetUsulan != null) {
    f.targetUsulan = String(stored.targetUsulan)
  }
  const link = linkFromStore(stored?.linkReferensi)
  if (link) f.linkReferensi = link
}

function closeDetail() {
  selectedRowKey.value = null
}

function editBlockedReason(card: CardModel): string {
  const edit = resolveCardEditState(card.rowKey, card.recordId)
  if (edit.status === 'proposed') {
    return 'Usulan sudah diajukan — menunggu verifikator. Tombol nonaktif sampai disetujui atau ditolak.'
  }
  if (!edit.inputOpen) {
    return 'Pengisian usulan untuk indikator ini sedang ditutup. Hubungi verifikator jika perlu membuka kembali.'
  }
  if (card.statusLabel.includes('Diusulkan') || card.tableStatusLabel === 'Diusulkan') {
    return 'Usulan sedang menunggu verifikator — tidak dapat diubah sampai disetujui atau ditolak.'
  }
  if (card.tableStatusLabel === 'Disetujui') {
    return 'Target PK sudah disetujui — lanjut ke Pemantauan Sasaran Strategis untuk laporan capaian.'
  }
  return 'Form tidak dapat diedit pada status saat ini.'
}

function ensureForm(rowKey: string) {
  if (!cardForms[rowKey]) {
    cardForms[rowKey] = { baselineUsulan: '', baselineLinkReferensi: '', targetUsulan: '', linkReferensi: '' }
  }
}

/** Abaikan link uji lama di database (bukan default aplikasi). */
function linkFromStore(raw: string | undefined | null): string {
  const s = String(raw ?? '').trim()
  if (!s) return ''
  const lower = s.toLowerCase()
  if (lower === 'https://example.com/doc' || lower.startsWith('https://example.com/')) return ''
  return s
}

/** Pastikan state form ada sebelum v-model di template (hindari undefined saat render pertama). */
function formFor(rowKey: string) {
  ensureForm(rowKey)
  return cardForms[rowKey]
}

function syncFormsFromStore() {
  const y = Number(tahun.value)
  if (!Number.isFinite(y)) return
  const editingKey = selectedRowKey.value
  for (const card of cards.value) {
    if (editingKey && card.rowKey === editingKey) continue
    ensureForm(card.rowKey)
    const stored = getLevelPkUsulan('strategis', card.recordId, y)
    if (!stored) continue
    const f = cardForms[card.rowKey]
    if (stored.baselineNilai != null) f.baselineUsulan = String(stored.baselineNilai)
    const blLink = linkFromStore(stored.baselineLinkReferensi)
    if (blLink) f.baselineLinkReferensi = blLink
    if (stored.targetUsulan != null) f.targetUsulan = String(stored.targetUsulan)
    const link = linkFromStore(stored.linkReferensi)
    if (link) f.linkReferensi = link
  }
}

watch(
  () => cards.value.map((c) => c.rowKey),
  (keys) => {
    for (const key of keys) ensureForm(key)
  },
  { immediate: true, flush: 'sync' },
)

watch([cards, tahun], () => syncFormsFromStore(), { immediate: true })

function persistToLocalCache(
  card: CardModel,
  status: 'draft' | 'proposed',
  baseline: number | null,
  baselineLinkReferensi: string,
  target: number | null,
  linkReferensi: string,
) {
  const y = Number(tahun.value)
  const existing = getLevelPkUsulan('strategis', card.recordId, y)
  saveLevelPkUsulan({
    level: 'strategis',
    recordId: card.recordId,
    rowKey: card.rowKey,
    tahun: y,
    unitKerja: unitName.value || 'Unit Kerja',
    baselineNilai: baseline ?? existing?.baselineNilai ?? null,
    baselineLinkReferensi: baselineLinkReferensi || pkBaselineReferensiUrl(existing) || '',
    targetUsulan: target,
    targetDisetujui: existing?.targetDisetujui ?? null,
    linkReferensi,
    rencanaAksi: existing?.rencanaAksi ?? [],
    status,
    updatedAt: new Date().toISOString(),
  })
  integrationRev.value++
  if (selectedRowKey.value !== card.rowKey) syncFormsFromStore()
}

async function persist(
  card: CardModel,
  status: 'draft' | 'proposed',
): Promise<'db' | 'local' | false> {
  if (persistPhase.value) return false
  const edit = resolveCardEditState(card.rowKey, card.recordId)
  if (!edit.canEdit && status === 'draft') {
    showActionFeedback('err', editBlockedReason(card))
    return false
  }
  if (!edit.canSubmit && status === 'proposed') {
    showActionFeedback('err', editBlockedReason(card))
    return false
  }
  const f = formFor(card.rowKey)
  const y = Number(tahun.value)
  const storedRow = getLevelPkUsulan('strategis', card.recordId, y)
  const storedLink = pkBaselineReferensiUrl(storedRow)
  const storedBl = meaningfulPkBaselineNilai(storedRow?.baselineNilai, storedLink)
  const manualBl = baselineFormFilled(f.baselineUsulan)
  const acuan = manualBl ? null : suggestedBaselineNilai(card) ?? storedBl
  const blResolved = resolvePkSubmitBaselineFields(
    f.baselineUsulan,
    formFieldText(f.baselineLinkReferensi),
    acuan,
    undefined,
    { storedBaselineNilai: storedBl, storedBaselineLink: storedLink },
  )
  const baseline = blResolved.baselineNilai
  const baselineLink = blResolved.baselineReferensiUrl || blResolved.baselineLinkReferensi
  const target = parseOptionalFormNumber(f.targetUsulan)
  const link = formFieldText(f.linkReferensi)
  if (status === 'proposed') {
    if (baseline != null && !baselineLink) {
      showActionFeedback('err', 'Isi link kertas kerja baseline sebelum mengajukan.')
      toast.error('Link baseline', 'Wajib jika ada nilai baseline usulan.')
      return false
    }
    if (target == null || Number.isNaN(target)) {
      showActionFeedback('err', 'Isi usulan Target PK sebelum mengajukan.')
      toast.error('Usulan PK', 'Isi usulan target PK.')
      return false
    }
    if (!link) {
      showActionFeedback('err', 'Isi link usulan PK sebelum mengajukan.')
      toast.error('Link usulan PK', 'Isi kertas kerja untuk target PK.')
      return false
    }
  }

  persistPhase.value = status
  try {
    const y = Number(tahun.value)
    const payload = buildStrategisPkApiBody(card, y, {
      baselineNilai: baseline,
      baselineLinkReferensi: baselineLink,
      targetUsulan: target,
      linkReferensi: link,
    })
    const canUseApi = payload != null

    if (canUseApi) {
      try {
        const row =
          status === 'proposed'
            ? await apiSubmitStrategisPk(payload)
            : await apiSaveStrategisPkDraft(payload)
        saveLevelPkUsulan(mapApiRowToLevelRecord(row))
        integrationRev.value++
        bumpHistoryRefresh()
        return 'db'
      } catch (err) {
        const code = strategisPkApiStatus(err)
        const msg = strategisPkApiMessage(err)
        if (code === 409) {
          showActionFeedback('err', msg)
          toast.error('Usulan terkunci', msg)
          return false
        }
        if (code === 400) {
          showActionFeedback('err', msg)
          toast.error('Data tidak valid', msg)
          return false
        }
        if (isStrategisPkApiError(err)) {
          if (status === 'draft') {
            persistToLocalCache(card, 'draft', baseline, baselineLink, target, link)
            recordHistoryLocal(card, 'draft_saved', baseline, target, link)
            showActionFeedback('info', 'Perubahan belum tersimpan ke server. Silakan coba lagi.')
            toast.info('Belum tersimpan', 'Koneksi bermasalah. Coba simpan kembali.')
            return 'local'
          }
          showActionFeedback('err', msg || 'Gagal menyimpan ke server.')
          toast.error('Gagal mengajukan', msg || 'Periksa backend dan npm run db:apply-pk-baseline-link.')
          return false
        }
        showActionFeedback('err', msg)
        toast.error('Gagal', msg)
        return false
      }
    }

    if (!payload) {
      const hint =
        'Data indikator/usulan tidak dikenali. Muat ulang halaman atau hubungi admin data.'
      showActionFeedback('err', hint)
      toast.error('Indikator', hint)
      return false
    }

    persistToLocalCache(card, status, baseline, baselineLink, target, link)
    recordHistoryLocal(
      card,
      status === 'proposed' ? 'submitted' : 'draft_saved',
      baseline,
      target,
      link,
    )
    return 'local'
  } finally {
    persistPhase.value = null
  }
}

async function saveDraft() {
  const card = selectedCard.value
  if (!card) return
  let via: 'db' | 'local' | false = false
  try {
    via = await persist(card, 'draft')
  } catch (e) {
    toast.error('Simpan draft', strategisPkApiMessage(e))
    return
  }
  if (!via) return
  if (via === 'db') {
    showActionFeedback('ok', 'Draft berhasil disimpan.')
    toast.success('Draft', 'Berhasil disimpan.')
  } else {
    showActionFeedback('ok', 'Draft berhasil disimpan.')
    toast.success('Draft', 'Berhasil disimpan.')
  }
}

async function submitUsulan() {
  const card = selectedCard.value
  if (!card) return
  let via: 'db' | 'local' | false = false
  try {
    via = await persist(card, 'proposed')
  } catch (e) {
    toast.error('Ajukan usulan', strategisPkApiMessage(e))
    return
  }
  if (!via) return
  if (via === 'db') {
    showActionFeedback('ok', 'Usulan telah diajukan dan menunggu verifikasi.')
    toast.success('Diusulkan', 'Menunggu verifikator.')
    selectedRowKey.value = null
  }
}

function removeFromPlanning() {
  const card = selectedCard.value
  if (!card || !canRemoveCardFromPlanning(card)) return
  const y = Number(tahun.value)
  if (!Number.isFinite(y)) return
  removeConfirmCopy.value = copyForRemoveFromPlanningList({
    indikatorLabel: card.indikatorLabel.trim() || card.kodeIk,
    tahun: y,
    fromRenstraMaster: isRenstraLinkedPlanningCard(card),
  })
  removeConfirmOpen.value = true
}

async function executeRemoveFromPlanning() {
  const card = selectedCard.value
  if (!card || !canRemoveCardFromPlanning(card)) {
    removeConfirmOpen.value = false
    return
  }
  const y = Number(tahun.value)

  const indId = resolveStrategisIndikatorIdForApi(card.recordId, card.indikatorStrategisId)
  const pkId =
    card.pkUsulanId ??
    (typeof card.recordId === 'string' && card.recordId.startsWith('pk-')
      ? Number(card.recordId.slice(3))
      : null)
  const ukId = card.unitKerjaId ?? unitKerjaId.value
  if ((indId == null && (pkId == null || !Number.isFinite(pkId))) || ukId == null || !Number.isFinite(y)) {
    toast.error('Hapus', 'Data indikator atau unit tidak lengkap.')
    return
  }

  removePhase.value = true
  try {
    try {
      await apiDeleteStrategisPk(
        indId != null
          ? { indikatorStrategisId: indId, unitKerjaId: ukId, tahun: y }
          : { pkUsulanId: pkId as number, unitKerjaId: ukId, tahun: y },
      )
    } catch (e) {
      if (strategisPkApiStatus(e) !== 404) throw e
    }
    removeLevelPkUsulan('strategis', card.recordId, y)
    integrationRev.value++
    const ikDelete =
      indId != null ? await apiDeleteIndikatorStrategisUsulanUnit(indId) : ('skipped_renstra' as const)
    await pullPkFromDatabase()
    await loadSsMaster()
    showActionFeedback('ok', 'Indikator dikeluarkan dari daftar perencanaan.')
    if (ikDelete === 'deleted') {
      toast.success('Dihapus', 'Indikator usulan unit dihapus dari master.')
    } else {
      toast.success('Dihapus', 'Usulan PK dihapus. Indikator Renstra tetap ada — bisa dipilih lagi di Tambah indikator.')
    }
    selectedRowKey.value = null
  } catch (e) {
    toast.error('Gagal hapus', strategisPkApiMessage(e))
  } finally {
    removePhase.value = false
    removeConfirmOpen.value = false
  }
}

watch(tahun, () => {
  selectedRowKey.value = null
  void loadSsMaster()
  void pullPkFromDatabase()
})

watch(
  () => cards.value.map((c) => c.rowKey).join(','),
  () => {
    if (selectedRowKey.value && !cards.value.some((c) => c.rowKey === selectedRowKey.value)) {
      selectedRowKey.value = null
    }
  },
)
</script>

<style scoped>
.uk-page-hero {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 1rem;
  align-items: center;
  padding: 1rem 1.125rem;
  margin: 0 0.15rem;
  background: linear-gradient(135deg, var(--sv-brand-50, #f3f8fc) 0%, #fff 55%);
  border: 1px solid var(--sv-brand-100, #cbdeec);
  border-radius: 0.75rem;
}
.uk-hero {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 1rem;
  align-items: flex-start;
  padding: 0 0.25rem;
}
.uk-eyebrow {
  font-size: 0.6875rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--sv-brand-700, #2c78c8);
}
.uk-title {
  margin: 0;
  font-size: 1.375rem;
  font-weight: 800;
  color: var(--sv-brand-900, #0e3359);
}
.uk-stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(11rem, 1fr));
  gap: 0.75rem;
  padding: 0 0.15rem;
}
.uk-stat-card {
  display: flex;
  gap: 0.75rem;
  align-items: center;
  padding: 1rem 1.125rem;
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 0.75rem;
  box-shadow: 0 1px 2px rgb(15 23 42 / 4%);
}
.uk-stat-card--status {
  grid-column: span 1;
}
@media (min-width: 900px) {
  .uk-stat-card--status {
    min-width: 14rem;
  }
}
.uk-stat-icon {
  width: 2.5rem;
  height: 2.5rem;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 0.625rem;
  flex-shrink: 0;
}
.uk-stat-icon--a {
  background: var(--sv-brand-50, #f3f8fc);
  color: var(--sv-brand-800, #1d5691);
}
.uk-stat-icon--b {
  background: var(--sv-brand-100, #cbdeec);
  color: var(--sv-brand-800, #1d5691);
}
.uk-stat-icon--c {
  background: #fffbeb;
  color: #b45309;
}
.uk-stat-icon--d {
  background: #ecfdf5;
  color: #047857;
}
.uk-stat-label {
  margin: 0;
  font-size: 0.625rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: #94a3b8;
}
.uk-stat-value {
  margin: 0.2rem 0 0;
  font-size: 1.375rem;
  font-weight: 800;
  color: #0f172a;
  line-height: 1.2;
}
.uk-stat-value--accent {
  color: var(--sv-brand-800, #1d5691);
}
.uk-stat-value--wait {
  color: #b45309;
}
.uk-stat-value--status {
  font-size: 0.8125rem;
  font-weight: 700;
  line-height: 1.45;
}
.uk-panel-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.9rem 1.15rem;
  border-bottom: 1px solid #e2e8f0;
  background: #fafbfc;
}
.uk-panel-title {
  margin: 0;
  font-size: 0.9375rem;
  font-weight: 700;
  color: #0f172a;
}
.uk-panel-sub {
  margin: 0.2rem 0 0;
  font-size: 0.75rem;
  color: #64748b;
}
.uk-toolbar {
  padding: 0.75rem 1rem;
  border-bottom: 1px solid var(--sv-brand-100, #cbdeec);
  background: linear-gradient(180deg, var(--sv-brand-50, #f3f8fc) 0%, #fff 72%);
}
.uk-search-wrap {
  position: relative;
  max-width: 28rem;
}
.uk-search-icon {
  position: absolute;
  left: 0.65rem;
  top: 50%;
  transform: translateY(-50%);
  color: #94a3b8;
  pointer-events: none;
}
.uk-search-input {
  width: 100%;
  padding: 0.5rem 0.75rem 0.5rem 2.25rem;
  font-size: 0.875rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
  background: #fff;
  color: #0f172a;
}
.uk-search-input:focus {
  outline: none;
  border-color: var(--sv-brand-700, #2c78c8);
  box-shadow: 0 0 0 2px rgb(44 120 200 / 15%);
}
.uk-empty--in-panel {
  border: none;
  border-radius: 0;
  box-shadow: none;
  margin: 0;
}
.uk-btn--header {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
}
.uk-sub {
  font-size: 0.875rem;
  color: #64748b;
  margin-top: 0.35rem;
  max-width: 40rem;
}
.uk-hero-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}
.uk-btn--header {
  padding: 0.55rem 1rem;
  font-size: 0.8125rem;
}
.uk-list-meta-actions {
  display: flex;
  gap: 0.35rem;
}
.uk-meta-btn {
  font-size: 0.75rem;
  font-weight: 700;
  padding: 0.35rem 0.6rem;
  border: 1px solid #cbd5e1;
  border-radius: 0.5rem;
  background: #fff;
  color: #475569;
  cursor: pointer;
}
.uk-acc-wrap {
  display: flex;
  flex-direction: column;
}
.uk-acc-card {
  border-bottom: 1px solid #e2e8f0;
}
.uk-acc-card.is-open .uk-acc-chevron {
  transform: rotate(180deg);
}
.uk-acc-head-wrap {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  background: #fff;
}
.uk-acc-head-wrap:hover .uk-acc-head {
  background: #f8fafc;
}
.uk-acc-head-lock {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  padding: 0 1rem 0 0.25rem;
}
.uk-acc-head {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: flex-start;
  gap: 0.65rem;
  padding: 0.9rem 1.15rem;
  border: none;
  background: #fff;
  cursor: pointer;
  text-align: left;
  transition: background 0.15s ease;
}
.uk-acc-chevron {
  flex-shrink: 0;
  color: #64748b;
  transition: transform 0.2s ease;
  margin-top: 0.15rem;
}
.uk-acc-title {
  flex: 1;
  min-width: 0;
  font-size: 0.875rem;
  font-weight: 500;
  line-height: 1.45;
  color: #0f172a;
  text-align: left;
}
.uk-acc-count {
  font-size: 0.6875rem;
  font-weight: 800;
  color: #475569;
  background: #f1f5f9;
  padding: 0.2rem 0.5rem;
  border-radius: 999px;
}
.uk-ik-pill {
  display: inline-block;
  font-size: 0.6875rem;
  font-weight: 700;
  color: #0f766e;
  background: #ecfdf5;
  border: 1px solid #99f6e4;
  padding: 0.12rem 0.45rem;
  border-radius: 0.35rem;
  line-height: 1.3;
  flex-shrink: 0;
}
.uk-reload-btn--primary {
  background: var(--sv-brand-700, #2663a3);
  color: #fff;
  border-color: var(--sv-brand-700, #2663a3);
}
.uk-list-shell {
  width: 100%;
  min-width: 0;
  max-width: 100%;
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 1rem;
  box-shadow: 0 1px 3px rgb(15 23 42 / 5%);
  overflow: hidden;
}
.uk-list-meta {
  font-size: 0.8125rem;
  color: #64748b;
  padding: 0.85rem 1.25rem;
  border-bottom: 1px solid #e2e8f0;
  background: #f8fafc;
  margin: 0;
}
.uk-list-meta-sep {
  margin: 0 0.35rem;
  color: #cbd5e1;
}
.uk-table-fit {
  width: 100%;
  min-width: 0;
  overflow-x: hidden;
}
.uk-main-table {
  width: 100%;
  max-width: 100%;
  border-collapse: collapse;
  font-size: 0.8125rem;
  table-layout: fixed;
}
.uk-main-table col.uk-w-no {
  width: 2.25rem;
}
.uk-main-table col.uk-w-satuan {
  width: 4.5rem;
}
.uk-main-table col.uk-w-num {
  width: 5.15rem;
}
.uk-main-table col.uk-w-input {
  width: 2.25rem;
}
.uk-main-table col.uk-w-status {
  width: 5.25rem;
}
.uk-main-table col.uk-w-act {
  width: 4.75rem;
}
.uk-col-input {
  vertical-align: middle;
  text-align: center;
}
.uk-th-input {
  text-align: center;
  padding-inline: 0.25rem !important;
}
.uk-sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
.uk-detail-bar-badges {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  margin-left: auto;
}
.uk-main-table col.uk-w-ind {
  width: auto;
}
.uk-main-table thead {
  background: linear-gradient(
    180deg,
    var(--sv-brand-800, #1d5691) 0%,
    var(--sv-brand-900, #0e3359) 100%
  );
  border-bottom: 2px solid #163a61;
}
.uk-th {
  text-align: left;
  font-size: 0.625rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #f8fafc;
  padding: 0.55rem 0.4rem;
  vertical-align: middle;
  border-bottom: none;
  line-height: 1.25;
  overflow: hidden;
}
.uk-th-no,
.uk-th-satuan,
.uk-th-status,
.uk-th-act {
  text-align: center;
}
.uk-th-status,
.uk-th-act {
  padding-left: 0.25rem;
  padding-right: 0.25rem;
}
.uk-th-ind {
  text-align: left;
  padding-left: 0.5rem;
}
.uk-th-num {
  text-align: center;
  padding-left: 0.35rem;
  padding-right: 0.35rem;
}
.uk-th-num-stack {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.1rem;
  width: 100%;
  text-align: center;
  margin: 0 auto;
}
.uk-th-main {
  display: block;
  line-height: 1.2;
  white-space: normal;
  text-align: center;
}
.uk-th-ind .uk-th-main {
  text-align: left;
  white-space: nowrap;
}
.uk-th-sub {
  display: block;
  font-size: 0.5rem;
  font-weight: 600;
  text-transform: none;
  letter-spacing: 0;
  color: var(--sv-brand-100, #cbdeec);
  line-height: 1.1;
  white-space: nowrap;
  text-align: center;
}
.uk-main-table td {
  padding: 0.65rem 0.4rem;
  border-bottom: 1px solid #e2e8f0;
  vertical-align: top;
  color: #334155;
  overflow: hidden;
}
.uk-row {
  cursor: pointer;
  transition: background 0.15s ease;
}
.uk-row:hover,
.uk-row:focus-visible {
  background: #f0f9ff;
  outline: none;
}
.uk-col-no {
  text-align: center;
  color: #64748b;
  vertical-align: middle !important;
  font-size: 0.75rem;
  padding-left: 0.25rem !important;
  padding-right: 0.25rem !important;
}
.uk-col-ind {
  min-width: 0;
}
.uk-col-satuan {
  text-align: center;
  vertical-align: middle !important;
  font-size: 0.6875rem;
  font-weight: 600;
  color: #475569;
  text-transform: capitalize;
  line-height: 1.25;
  padding-left: 0.25rem !important;
  padding-right: 0.25rem !important;
}
.uk-detail-meta {
  margin: 0.35rem 0 0;
  font-size: 0.8125rem;
  color: #64748b;
}
.uk-detail-meta strong {
  color: #334155;
  font-weight: 600;
}
.uk-col-num {
  text-align: center;
  vertical-align: middle !important;
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
  padding-left: 0.35rem !important;
  padding-right: 0.35rem !important;
}
.uk-col-status {
  vertical-align: middle !important;
  text-align: center;
  padding-left: 0.2rem !important;
  padding-right: 0.2rem !important;
}
.uk-col-act {
  text-align: center;
  vertical-align: middle !important;
  padding-left: 0.2rem !important;
  padding-right: 0.2rem !important;
}
.uk-ind-cell {
  min-width: 0;
}
.uk-ind-cell__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem;
  margin-bottom: 0.4rem;
}
.uk-ind-cell__text {
  margin: 0;
  font-size: 0.75rem;
  font-weight: 400;
  line-height: 1.45;
  color: #1e293b;
  white-space: normal;
  word-break: normal;
  overflow-wrap: anywhere;
  hyphens: auto;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.uk-sp-pill {
  display: inline-block;
  font-size: 0.6875rem;
  font-weight: 800;
  color: #1e40af;
  background: #dbeafe;
  padding: 0.2rem 0.45rem;
  border-radius: 0.35rem;
}
.uk-cell-sk {
  display: block;
  font-size: 0.6875rem;
  color: #64748b;
  line-height: 1.35;
  margin-bottom: 0.35rem;
  max-width: 22rem;
}
.uk-cell-sk .uk-sp-pill {
  margin-right: 0.35rem;
  vertical-align: middle;
}
.uk-pk-cell {
  font-weight: 500;
  color: #0f172a;
}
.uk-num {
  font-variant-numeric: tabular-nums;
  font-weight: 500;
}
.uk-status--table {
  display: inline-block;
  max-width: 100%;
  font-size: 0.5625rem;
  font-weight: 800;
  padding: 0.22rem 0.35rem;
  letter-spacing: 0.02em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.uk-row-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.1rem;
  font-size: 0.6875rem;
  font-weight: 700;
  color: var(--sv-brand-700, #2663a3);
  padding: 0.28rem 0.4rem;
  border-radius: 0.4rem;
  border: 1px solid #bfdbfe;
  background: #fff;
  white-space: nowrap;
  max-width: 100%;
}
.uk-row-btn:hover {
  background: #eff6ff;
}
.uk-badge--inline {
  display: inline-block;
  margin-top: 0.25rem;
  margin-left: 0;
}
.uk-detail {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 1rem;
  box-shadow: 0 4px 16px rgb(15 23 42 / 6%);
  overflow: hidden;
}
.uk-detail-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.85rem 1.25rem;
  background: #f8fafc;
  border-bottom: 1px solid #e2e8f0;
}
.uk-back {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.8125rem;
  font-weight: 700;
  color: #334155;
  padding: 0.35rem 0.5rem;
  border-radius: 0.45rem;
}
.uk-back:hover {
  background: #e2e8f0;
}
.uk-detail-head {
  padding: 1.15rem 1.35rem 1rem;
  border-bottom: 1px solid #e2e8f0;
}
.uk-detail-kode {
  font-size: 0.6875rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: #1e40af;
}
.uk-detail-sasaran {
  font-size: 1.0625rem;
  font-weight: 800;
  color: #0f172a;
  line-height: 1.4;
  margin-top: 0.35rem;
  max-width: 48rem;
}
.uk-detail-ind {
  font-size: 0.9375rem;
  font-weight: 600;
  color: #475569;
  margin-top: 0.5rem;
  line-height: 1.45;
  max-width: 48rem;
}
.uk-badge {
  display: inline-block;
  margin-top: 0.35rem;
  font-size: 0.625rem;
  font-weight: 800;
  text-transform: uppercase;
  padding: 0.15rem 0.45rem;
  border-radius: 0.35rem;
  background: #dbeafe;
  color: #1d4ed8;
}
.uk-status {
  font-size: 0.6875rem;
  font-weight: 800;
  text-transform: uppercase;
  padding: 0.35rem 0.65rem;
  border-radius: 999px;
  white-space: nowrap;
  height: fit-content;
}
.uk-status--draft { background: #f1f5f9; color: #475569; }
.uk-status--proposed { background: #fef3c7; color: #92400e; }
.uk-status--approved { background: #dcfce7; color: #166534; }
.uk-status--rejected { background: #fee2e2; color: #991b1b; }
.uk-status--neutral { background: #f8fafc; color: #64748b; }
.uk-locked-banner {
  background: #fff7ed;
  border: 1px solid #fed7aa;
  color: #9a3412;
  font-size: 0.8125rem;
  padding: 0.65rem 1.35rem;
  margin: 0;
  border-bottom: 1px solid #fed7aa;
}
.uk-catatan-banner {
  background: #fef2f2;
  border-bottom: 1px solid #fecaca;
  padding: 0.85rem 1.35rem;
}
.uk-catatan-title {
  margin: 0;
  font-size: 0.6875rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: #991b1b;
}
.uk-catatan-body {
  margin: 0.35rem 0 0;
  font-size: 0.875rem;
  color: #7f1d1d;
  line-height: 1.45;
  white-space: pre-wrap;
}
.uk-catatan-hint {
  margin: 0.5rem 0 0;
  font-size: 0.75rem;
  color: #b91c1c;
}
.uk-info-banner {
  background: #eff6ff;
  border-bottom: 1px solid #bfdbfe;
  color: #1e40af;
  font-size: 0.8125rem;
  padding: 0.65rem 1.35rem;
  margin: 0;
}
.uk-detail-grid {
  display: grid;
  gap: 1rem;
  padding: 1rem 1.25rem 0;
  align-items: start;
}
@media (min-width: 960px) {
  .uk-detail-grid {
    grid-template-columns: 1fr min(320px, 36%);
  }
}
.uk-detail-main {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}
.uk-detail-aside :deep(.pk-history) {
  max-height: none;
}
.uk-panel {
  padding: 1rem 1.1rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.65rem;
  background: #fff;
}
.uk-panel--ref {
  background: #f8fafc;
  border-color: #e2e8f0;
  padding: 0.9rem 1.1rem;
}
.uk-panel-lead--ref {
  font-size: 0.75rem;
  margin-bottom: 0.75rem;
  max-width: 42rem;
}
.uk-ref-layout {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
}
.uk-ref-metrics {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(10.5rem, 1fr));
  gap: 0.65rem;
}
.uk-ref-metric .uk-read {
  margin: 0;
}
.uk-field-pair {
  display: grid;
  grid-template-columns: minmax(13rem, 40%) minmax(0, 1fr);
  gap: 1rem 1.5rem;
  align-items: start;
}
@media (max-width: 720px) {
  .uk-field-pair {
    grid-template-columns: 1fr;
  }
}
.uk-field--value {
  min-width: 0;
  max-width: 100%;
}
.uk-field--value .uk-input--hero,
.uk-field--value .uk-input--subtle {
  width: 100%;
  max-width: 12.5rem;
}
.uk-hint--value {
  line-height: 1.45;
  max-width: 100%;
  padding-right: 0.35rem;
}
.uk-panel--primary {
  border-color: #93c5fd;
  background: linear-gradient(165deg, #f8fbff 0%, #ffffff 55%);
  box-shadow: 0 1px 0 rgba(37, 99, 235, 0.06);
  padding: 1.15rem 1.25rem;
}
.uk-panel-title--primary {
  font-size: 1.0625rem;
  color: #0f172a;
}
.uk-panel-lead--primary {
  color: #475569;
  margin-bottom: 1rem;
  font-size: 0.8125rem;
}
.uk-label--primary {
  font-size: 0.875rem;
  color: #0f172a;
}
.uk-input--hero {
  font-size: 1.25rem;
  font-weight: 700;
  padding: 0.65rem 0.85rem;
  border-color: #93c5fd;
  background: #fff;
}
.uk-input--hero:focus {
  border-color: #2563eb;
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.12);
}
.uk-input--subtle {
  background: #fff;
  border-color: #e2e8f0;
}
.uk-panel--compact {
  background: #fafbfc;
}
.uk-panel:last-of-type {
  border-bottom: 1px solid #e2e8f0;
}
.uk-panel--ra {
  background: #fff;
}
.uk-panel--ra-locked {
  background: #fafafa;
}
.uk-panel-title {
  font-size: 0.9375rem;
  font-weight: 800;
  color: #0f172a;
}
.uk-panel-lead {
  font-size: 0.8125rem;
  color: #64748b;
  margin-top: 0.25rem;
  margin-bottom: 0.85rem;
  max-width: 40rem;
}
.uk-ref-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1rem;
}
@media (max-width: 640px) {
  .uk-ref-grid {
    grid-template-columns: 1fr;
  }
}
.uk-form-stack {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  max-width: 40rem;
}
.uk-field--wide {
  max-width: none;
}
.uk-label {
  display: block;
  font-size: 0.8125rem;
  font-weight: 700;
  color: #334155;
  margin-bottom: 0.35rem;
}
.req { color: #dc2626; }
.uk-read {
  font-weight: 700;
  color: #0f172a;
  padding: 0.5rem 0.65rem;
  background: #f8fafc;
  border-radius: 0.5rem;
  border: 1px solid #e2e8f0;
}
.uk-read--metric {
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.uk-hint { font-size: 0.6875rem; color: #94a3b8; margin-top: 0.2rem; }
.uk-input {
  width: 100%;
  border: 1px solid #cbd5e1;
  border-radius: 0.5rem;
  padding: 0.5rem 0.65rem;
  font-size: 0.875rem;
}
.uk-input--sm { font-size: 0.8125rem; }
.uk-input--lg {
  font-size: 1.0625rem;
  font-weight: 700;
  max-width: 12rem;
}
.uk-ra-placeholder {
  font-size: 0.875rem;
  color: #94a3b8;
  font-style: italic;
  padding: 0.75rem 1rem;
  background: #f1f5f9;
  border-radius: 0.5rem;
  border: 1px dashed #cbd5e1;
}
.uk-ra-table-wrap {
  overflow-x: auto;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
}
.uk-ra-empty {
  text-align: center;
  color: #94a3b8;
  padding: 0.75rem !important;
}
.uk-ra-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.8125rem;
}
.uk-ra-table th,
.uk-ra-table td {
  border-bottom: 1px solid #e2e8f0;
  padding: 0.45rem 0.35rem;
  text-align: left;
}
.uk-ra-table th { font-size: 0.625rem; text-transform: uppercase; color: #64748b; }
.uk-link-btn {
  font-size: 0.75rem;
  color: #dc2626;
  font-weight: 700;
}
.uk-add-line {
  margin-top: 0.5rem;
  font-size: 0.8125rem;
  font-weight: 700;
  color: var(--sv-brand-700, #2c78c8);
}
.uk-foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 1rem 1.35rem;
  background: #f8fafc;
  border-top: 1px solid #e2e8f0;
}
.uk-foot-copy {
  flex: 1;
  min-width: 12rem;
}
.uk-foot-tip {
  font-size: 0.8125rem;
  color: #64748b;
  max-width: 28rem;
  margin: 0;
  line-height: 1.45;
}
.uk-foot-warn {
  font-size: 0.8125rem;
  color: #b45309;
  margin: 0.5rem 0 0;
  line-height: 1.45;
  max-width: 28rem;
}
.uk-action-banner {
  border-radius: 0.65rem;
  padding: 0.75rem 1rem;
  font-size: 0.8125rem;
  line-height: 1.45;
  border: 1px solid;
}
.uk-action-banner--ok {
  background: #ecfdf5;
  border-color: #6ee7b7;
  color: #065f46;
}
.uk-action-banner--err {
  background: #fef2f2;
  border-color: #fecaca;
  color: #991b1b;
}
.uk-action-banner--info {
  background: #eff6ff;
  border-color: #bfdbfe;
  color: #1e40af;
}
.uk-foot-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.65rem;
  margin-left: auto;
}
@media (max-width: 640px) {
  .uk-foot {
    flex-direction: column;
    align-items: stretch;
  }
  .uk-foot-actions {
    margin-left: 0;
    width: 100%;
  }
  .uk-foot-actions .uk-btn {
    flex: 1;
    justify-content: center;
  }
}
.uk-btn {
  padding: 0.55rem 1.1rem;
  border-radius: 0.65rem;
  font-size: 0.8125rem;
  font-weight: 800;
}
.uk-btn--ghost {
  border: 1px solid #cbd5e1;
  background: #fff;
  color: #334155;
}
.uk-btn--primary {
  background: var(--sv-brand-700, #2663a3);
  color: #fff;
}
.uk-btn--danger-ghost {
  color: #b91c1c;
  border: 1px solid #fecaca;
  background: #fff;
}
.uk-btn--danger-ghost:hover:not(:disabled) {
  background: #fef2f2;
  border-color: #f87171;
}
.uk-btn:disabled { opacity: 0.45; cursor: not-allowed; }
.uk-empty {
  text-align: center;
  padding: 3rem 1rem;
  color: #64748b;
  background: #fff;
  border-radius: 1rem;
  border: 1px dashed #cbd5e1;
}
.uk-empty-hint {
  font-size: 0.8125rem;
  margin-top: 0.75rem;
  max-width: 28rem;
  margin-left: auto;
  margin-right: auto;
  line-height: 1.45;
}
.uk-empty-actions {
  margin-top: 1.25rem;
}
.uk-reload-btn {
  font-size: 0.875rem;
  font-weight: 700;
  color: #fff;
  background: var(--sv-brand-700, #2c78c8);
  border: none;
  border-radius: 0.5rem;
  padding: 0.55rem 1.125rem;
  cursor: pointer;
}
.uk-reload-btn:disabled {
  opacity: 0.55;
  cursor: wait;
}
.uk-bl-src {
  display: block;
  margin-top: 0.12rem;
  font-size: 0.55rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}
.uk-bl-src--manual { color: #7c3aed; }
.uk-bl-src--pm { color: #0d9488; }
</style>
