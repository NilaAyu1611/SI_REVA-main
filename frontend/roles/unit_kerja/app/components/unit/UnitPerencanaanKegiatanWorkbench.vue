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
      <h1 class="uk-title">Sasaran Kegiatan</h1>
      <div class="uk-hero-actions">
        <FilterDropdown
          v-model="tahun"
          :options="yearOptions"
          :icon="IconCalendarEvent"
          placeholder="Tahun"
          class="uk-year"
        />
        <button type="button" class="uk-btn uk-btn--primary uk-btn--header" @click="openAddIndikatorPanel">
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
  <div v-if="!loading && !selectedCard" class="uk-stats-grid">
      <div class="uk-stat-card">
        <div class="uk-stat-icon uk-stat-icon--a" aria-hidden="true">
          <IconLayoutGrid :size="22" stroke-width="1.75" />
        </div>
        <div class="uk-stat-body">
          <p class="uk-stat-label">Sasaran kegiatan</p>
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
          <button type="button" class="uk-meta-btn" @click="expandAllSk">Buka semua</button>
          <button type="button" class="uk-meta-btn" @click="collapseAllSk">Tutup semua</button>
        </div>
      </div>
      <div class="uk-toolbar">
        <div class="uk-search-wrap">
          <IconSearch class="uk-search-icon" :size="18" stroke-width="2" />
          <input
            v-model="searchQuery"
            type="search"
            class="uk-search-input"
            placeholder="Cari kode SK, sasaran, atau indikator…"
          />
        </div>
      </div>

      <div v-if="!cards.length" class="uk-empty uk-empty--in-panel">
        <p v-if="skFetchFailed">Data belum dapat dimuat. Silakan muat ulang halaman.</p>
        <p v-else-if="!unwrapList(skRaw).length">Belum ada sasaran kegiatan.</p>
        <p v-else>Belum ada indikator untuk tahun {{ tahun }}.</p>
        <p v-if="!skFetchFailed && unwrapList(skRaw).length" class="uk-empty-hint">
          Klik <strong>Tambah indikator</strong> untuk memulai.
        </p>
        <div class="uk-empty-actions">
          <button
            v-if="unwrapList(skRaw).length"
            type="button"
            class="uk-reload-btn uk-reload-btn--primary"
            @click="openAddIndikatorPanel"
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
          :class="{ 'is-open': isSkExpanded(group.groupKey) }"
        >
          <div class="uk-acc-head-wrap">
            <button
              type="button"
              class="uk-acc-head"
              :aria-expanded="isSkExpanded(group.groupKey)"
              @click="toggleSk(group.groupKey)"
            >
              <IconChevronDown class="uk-acc-chevron" :size="18" stroke-width="2" />
              <span class="uk-sk-pill">{{ group.kodeSk }}</span>
              <span class="uk-acc-title" :title="group.sasaranTitle">{{ group.sasaranTitle }}</span>
              <span class="uk-acc-count">{{ group.indicators.length }} IK</span>
            </button>
            <span class="uk-acc-head-lock" @click.stop>
              <UnitInputLockChip :level="groupInputLockLevel(group.indicators)" table />
            </span>
          </div>
          <div v-show="isSkExpanded(group.groupKey)" class="uk-table-fit">
            <table class="uk-main-table">
              <colgroup>
                <col class="uk-w-no" />
                <col class="uk-w-kode" />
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
                  <th scope="col" class="uk-th uk-th-kode">Kode</th>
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
                  <td class="uk-col-kode">
                    <span
                      v-if="card.kodeIk"
                      class="uk-ik-pill"
                      :class="{ 'uk-ik-pill--preview': card.kodeIkIsPreview }"
                      :title="
                        card.kodeIkIsPreview
                          ? 'Kode perkiraan — kode resmi (mis. SK.01.04) diberikan setelah verifikator setuju usulan indikator.'
                          : undefined
                      "
                      >{{ card.kodeIk }}</span
                    >
                    <span v-else class="uk-kode-empty">—</span>
                  </td>
                  <td class="uk-col-ind">
                    <div class="uk-ind-cell">
                      <div v-if="card.kinerjaUtama" class="uk-ind-cell__meta">
                        <span class="uk-badge uk-badge--inline">Utama</span>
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

        <KegiatanPkUsulanRiwayat
          ref="historyPanelRef"
          class="uk-detail-aside"
          :indikator-kinerja-id="selectedHistoryIndikatorId"
          :pk-usulan-id="selectedHistoryPkUsulanId"
          :unit-kerja-id="selectedHistoryUnitId"
          :tahun="Number(tahun)"
          :refresh-token="historyRefreshToken"
          audience="unit"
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

    <PerencanaanSkTambahIndikatorPanel
      v-if="showAddPanel"
      :tahun="tahun"
      :unit-kerja-id="unitKerjaId"
      :sasaran-options="sasaranOptions"
      :master-sk-flat="skRaw"
      :planned-indikator-refs="plannedIndikatorRefs"
      @close="showAddPanel = false"
      @added="onIndikatorAdded"
    />

    <MasterConfirmDialog
      :open="removeConfirmOpen"
      :title="removeConfirmCopy.title"
      :message="removeConfirmCopy.message"
      :hint="removeConfirmCopy.hint"
      eyebrow="Perencanaan sasaran kegiatan"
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
import PerencanaanSkTambahIndikatorPanel from '@/components/kinerja/PerencanaanSkTambahIndikatorPanel.vue'
import MasterConfirmDialog from '@/components/UI/MasterConfirmDialog.vue'
import {
  copyForRemoveFromPlanningList,
  isRenstraLinkedPlanningCard,
  type RemovePlanningConfirmCopy,
} from '@/utils/perencanaanRemoveFromListConfirm'
import { buildSkPlanningGroups } from '@/utils/buildSkPlanningGroups'
import {
  findMasterSkById,
  previewSkIndikatorKodeForPendingUsulan,
  resolveSkDisplayKode,
  listSkOptionsForUnit,
} from '@/utils/masterSasaranKegiatanApi'
import {
  masterIndikatorIdFromRow,
  masterIndikatorKodeDisplay,
  masterRenstraTargetDisplay,
  unwrapMasterFlatList,
  findMasterRowByIndikatorId,
} from '@/utils/kinerjaMasterBridge'
import FilterDropdown from '@/components/FilterDropdown.vue'
import UnitInputLockBanner from '@/components/unit/UnitInputLockBanner.vue'
import UnitInputLockChip from '@/components/unit/UnitInputLockChip.vue'
import { unitInputAccessKey } from '@/utils/verifikatorInputAccessKeys'
import { resolveGroupInputLockLevel, resolveUnitInputLockLevel } from '@/utils/unitInputLockDisplay'
import type { UnitInputLockLevel } from '@/utils/unitInputLockDisplay'
import KegiatanPkUsulanRiwayat from '@/components/kinerja/KegiatanPkUsulanRiwayat.vue'
import { useAuthUser } from '~/composables/useAuthUser'
import { useVerifikatorLevelInputAccess } from '~/composables/useVerifikatorLevelInputAccess'
import { getRenstraDefaultYear } from '@/utils/masterSasaranDisplay'
import { useRenstraPeriodScope } from '@/composables/useRenstraPeriodScope'
import {
  getLevelPkUsulan,
  getLevelPkUsulanForUnit,
  levelPkStatusLabel,
  listLevelPkUsulan,
  removeLevelPkUsulan,
  saveLevelPkUsulan,
} from '@/utils/kinerjaIntegrationStore'
import { pkUsulanStoreRecordId } from '@/utils/kinerjaPkRecordId'
import { perencanaanPkStatusUi, type PkUsulanStatus } from '@/utils/kinerjaTargetDisplay'
import {
  kegiatanIntegrationRowKey,
  resolveKegiatanRecordId,
} from '@/utils/kinerjaKegiatanRecordId'
import {
  isKegiatanCustomUsulanFlow,
  lookupKegiatanPkApiRow,
  previewKodeForKegiatanCustomUsulan,
} from '@/utils/kegiatanPkUsulanDisplay'
import { useKinerjaIntegrationSync } from '~/composables/useKinerjaIntegrationSync'
import {
  apiDeleteKegiatanPk,
  apiDeleteIndikatorKinerjaUsulanUnit,
  apiListKegiatanPk,
  buildKegiatanPkApiBody,
  apiSaveKegiatanPkDraft,
  apiSubmitKegiatanPk,
  canUnitRemoveKegiatanPkFromPlanning,
  hydrateKegiatanPkFromApi,
  type KegiatanPkUsulanApiRow,
  isKegiatanPkApiError,
  kegiatanPkApiMessage,
  kegiatanPkApiStatus,
  mapApiRowToLevelRecord,
  resolveKegiatanIndikatorIdForApi,
} from '@/utils/kegiatanPkUsulanApi'
import {
  appendLocalKegiatanPkHistory,
  type PkUsulanHistoryEvent,
} from '@/utils/kegiatanPkUsulanHistory'
import { useToast } from '#imports'
import {
  resolveSkBaselineNilai,
  usePerencanaanSkBaseline,
} from '~/composables/usePerencanaanSkBaseline'
import { normalizeSatuanPresentaseNilai } from '@/utils/indikatorSatuan'
import { planningBaselineSumberShortLabel } from '@/utils/planningBaselineResolve'
import {
  baselineFormFilled,
  baselineFormHasInvalidText,
  PK_BASELINE_HINT_DEFAULT,
  PK_TARGET_VALUE_HINT,
  parseFormNumber,
  pkBaselineReferensiUrl,
  resolvePkSubmitBaselineFields,
} from '@/utils/perencanaanPkBaselineForm'
import {
  meaningfulPkBaselineNilai,
  PLANNING_BASELINE_EMPTY_DISPLAY,
} from '@/utils/planningBaselineResolve'

type CardModel = {
  rowKey: string
  recordId: number | string
  indikatorKinerjaId: number | null
  pkUsulanId: number | null
  skId: number
  unitKerjaId: number | null
  kode: string
  kodeIk: string
  /** Kode perkiraan; resmi setelah verifikator setuju indikator usulan unit. */
  kodeIkIsPreview: boolean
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
const tahun = ref(getRenstraDefaultYear())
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
const historyPanelRef = ref<InstanceType<typeof KegiatanPkUsulanRiwayat> | null>(null)
const pkApiRows = ref<KegiatanPkUsulanApiRow[]>([])
const showAddPanel = ref(false)

async function openAddIndikatorPanel() {
  await loadSkMaster()
  await pullPkFromDatabase()
  showAddPanel.value = true
}
const searchQuery = ref('')
const expandedSkKeys = ref(new Set<string>())
let actionFeedbackTimer: ReturnType<typeof setTimeout> | null = null

function showActionFeedback(tone: 'ok' | 'err' | 'info', text: string) {
  actionFeedback.value = { tone, text }
  if (actionFeedbackTimer) clearTimeout(actionFeedbackTimer)
  actionFeedbackTimer = setTimeout(() => {
    actionFeedback.value = null
  }, 6000)
}

const scopeKey = computed(() => `kegiatan-${tahun.value}`)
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

function kegiatanPkFromStore(recordId: number | string, y: number) {
  return getLevelPkUsulanForUnit('kegiatan', recordId, y, unitKerjaId.value)
}

function resolveCardEditState(rowKey: string, recordId: number | string) {
  const y = Number(tahun.value)
  const stored = Number.isFinite(y) ? kegiatanPkFromStore( recordId, y) : null
  const status = stored?.status ?? null
  const inputOpen = isIndikatorInputOpen(unitKerjaId.value, '', recordId, rowKey)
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

const { capaianByIndikatorId, manualByKey, refreshPemantauanBaseline } = usePerencanaanSkBaseline(
  tahun,
  unitKerjaId,
  unitName,
)

const skRaw = ref<unknown>([])
const loading = ref(false)
const skFetchFailed = ref(false)
const skLoadedViaUnitEndpoint = ref(false)

async function loadSkMaster() {
  loading.value = true
  skFetchFailed.value = false
  skLoadedViaUnitEndpoint.value = false
  try {
    const uid = unitKerjaId.value
    if (uid != null) {
      try {
        const scoped = await $fetch<unknown>(`/api/sasaran-kegiatan/unit-kerja/${uid}`)
        const scopedList = unwrapList(scoped)
        if (scopedList.length) {
          skRaw.value = scoped
          skLoadedViaUnitEndpoint.value = true
          return
        }
      } catch {
        /* API unit error — lanjut ke daftar penuh */
      }
    }
    skRaw.value = await $fetch<unknown>('/api/sasaran-kegiatan')
  } catch {
    skRaw.value = []
    skFetchFailed.value = true
  } finally {
    loading.value = false
  }
}

function refresh() {
  return loadSkMaster()
}

async function reloadFromServer() {
  await loadSkMaster()
  await pullPkFromDatabase()
  await refreshPemantauanBaseline()
  await reloadInputAccess()
  if (!skFetchFailed.value && unwrapList(skRaw.value).length) {
    showActionFeedback('ok', 'Data telah dimuat ulang.')
  } else if (skFetchFailed.value) {
    showActionFeedback('err', 'Data belum dapat dimuat. Coba lagi.')
  }
}

async function pullPkFromDatabase() {
  const y = Number(tahun.value)
  if (!Number.isFinite(y)) return
  try {
    const rows = await apiListKegiatanPk({
      tahun: y,
      unitKerjaId: unitKerjaId.value,
    })
    pkApiRows.value = rows ?? []
    await hydrateKegiatanPkFromApi({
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
  void loadSkMaster()
  void pullPkFromDatabase()
  void reloadInputAccess()
  window.addEventListener('focus', onWindowFocusPullPk)
})

onUnmounted(() => {
  window.removeEventListener('focus', onWindowFocusPullPk)
})

watch(unitKerjaId, () => {
  void loadSkMaster()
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
  return parseFormNumber(value)
}

const unwrapList = unwrapMasterFlatList

function targetForYear(row: Record<string, unknown>, year: string): string {
  return masterRenstraTargetDisplay(row, year, 'SK')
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

/** Cocokkan baris SK ke unit login (ID lebih diutamakan daripada string nama). */
function rowMatchesLoggedUnit(row: Record<string, unknown>): boolean {
  const uid = unitKerjaId.value
  const rowId = rowUnitKerjaId(row)
  if (uid != null && rowId != null && rowId === uid) return true
  if (skLoadedViaUnitEndpoint.value && uid != null) return true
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
  indikatorKinerjaId: number | null,
  rowBaseline: unknown,
  unitId?: number | null,
  pkBaselineNilai?: number | null,
  pkBaselineLink?: string,
): ReturnType<typeof resolveSkBaselineNilai> {
  void capaianByIndikatorId.value
  void manualByKey.value
  return resolveSkBaselineNilai(indikatorKinerjaId, rowBaseline, capaianByIndikatorId.value, {
    unitKerjaId: unitId ?? unitKerjaId.value,
    manualByKey: manualByKey.value,
    pkBaselineNilai,
    pkBaselineReferensiUrl: pkBaselineLink,
  })
}

function suggestedBaselineNilai(card: CardModel): number | null {
  const master =
    card.indikatorKinerjaId != null
      ? masterRowsByIndikatorId().get(card.indikatorKinerjaId)
      : undefined
  return baselineForIndikator(card.indikatorKinerjaId, master?.baseline, card.unitKerjaId).nilai
}

function baselineNilaiForCard(card: CardModel, formBaseline?: string | number): number | null {
  const fromForm = parseOptionalFormNumber(formBaseline ?? '')
  if (fromForm != null) return fromForm
  const y = Number(tahun.value)
  if (!Number.isFinite(y)) return null
  const ukId = card.unitKerjaId ?? unitKerjaId.value
  const storeId = pkUsulanStoreRecordId('kegiatan', card.recordId, ukId)
  const stored = kegiatanPkFromStore(storeId, y) ?? kegiatanPkFromStore(card.recordId, y)
  const link = stored?.baselineLinkReferensi ?? ''
  const fromStore = meaningfulPkBaselineNilai(stored?.baselineNilai, link)
  if (fromStore != null) return fromStore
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
  for (const row of unwrapList(skRaw.value)) {
    if (!rowMatchesLoggedUnit(row)) continue
    const indId = masterIndikatorIdFromRow(row, 'SK')
    if (indId != null) map.set(indId, row)
  }
  return map
}

function skKodeForRow(row: Record<string, unknown>, skId: number): string {
  const resolved = resolveSkDisplayKode(skRaw.value, skId, row)
  if (resolved) return resolved
  const hit = findMasterSkById(skRaw.value, skId)
  return hit?.kode ?? '—'
}

function pendingPkRefsForSk(skId: number): { pkUsulanId: number }[] {
  const y = Number(tahun.value)
  const ukId = unitKerjaId.value
  const out: { pkUsulanId: number }[] = []
  for (const apiRow of pkApiRows.value) {
    if (Number(apiRow.tahun) !== y) continue
    if (ukId != null && apiRow.unitKerjaId != null && Number(apiRow.unitKerjaId) !== ukId) continue
    if (Number(apiRow.skId) !== skId) continue
    const indId = Number(apiRow.indikatorKinerjaId ?? apiRow.indikatorId ?? 0)
    if (indId > 0) continue
    const pkId = Number(apiRow.pkUsulanId ?? apiRow.id ?? 0)
    if (pkId > 0) out.push({ pkUsulanId: pkId })
  }
  return out
}

function satuanDisplayForRow(row: Record<string, unknown>, indikatorLabel: string): string {
  const db = String(
    row.satuan ?? row.indikatorSatuan ?? row.satuan_usulan ?? row.satuanUsulan ?? '',
  ).trim()
  if (db) return db
  return normalizeSatuanPresentaseNilai(indikatorLabel, null) === 'PRESENTASE' ? 'Persentase' : 'Nilai'
}

function upsertPkApiRowCache(row: KegiatanPkUsulanApiRow) {
  const pkId = Number(row.pkUsulanId ?? row.id ?? 0)
  const indId = Number(row.indikatorKinerjaId ?? row.indikatorId ?? 0)
  const uk = Number(row.unitKerjaId ?? 0)
  const th = Number(row.tahun ?? 0)
  const idx = pkApiRows.value.findIndex((r) => {
    if (Number(r.tahun) !== th || Number(r.unitKerjaId) !== uk) return false
    const rPk = Number(r.pkUsulanId ?? r.id ?? 0)
    const rInd = Number(r.indikatorKinerjaId ?? r.indikatorId ?? 0)
    if (pkId > 0 && rPk === pkId) return true
    return indId > 0 && rInd === indId
  })
  if (idx >= 0) {
    pkApiRows.value[idx] = { ...pkApiRows.value[idx], ...row }
  } else {
    pkApiRows.value.push(row)
  }
}

function rowFromPkApi(apiRow: KegiatanPkUsulanApiRow): Record<string, unknown> {
  const indId = Number(apiRow.indikatorKinerjaId ?? apiRow.indikatorId ?? 0)
  const pkId = Number(apiRow.pkUsulanId ?? apiRow.id ?? 0)
  const skId = Number(apiRow.skId ?? 0)
  const kodeSk = resolveSkDisplayKode(skRaw.value, skId, {
    kode_sk: apiRow.kodeSk,
    kodeSk: apiRow.kodeSk,
  })
  const r = apiRow as Record<string, unknown>
  const label =
    String(r.indikatorKinerja ?? r.indikator_kinerja ?? r.namaIkuUsulan ?? 'Indikator usulan unit').trim()
  return {
    id: skId,
    skId,
    indikatorId: Number.isFinite(indId) && indId > 0 ? indId : 0,
    pkUsulanId: Number.isFinite(pkId) && pkId > 0 ? pkId : null,
    kode: kodeSk || apiRow.kodeSk,
    kode_sk: kodeSk || apiRow.kodeSk,
    kode_iku: apiRow.kodeIku ?? '',
    sasaran_kegiatan_text: r.sasaranKegiatanText ?? r.sasaran_kegiatan_text,
    indikator_kinerja: label,
    satuan: apiRow.satuanUsulan ?? '',
    satuanUsulan: apiRow.satuanUsulan ?? '',
    unitKerjaId: apiRow.unitKerjaId,
  }
}

function buildCardFromMasterRow(row: Record<string, unknown>, lineIndex: number): CardModel {
  const id = Number(row.id ?? row.skId ?? 0)
  const recordId = resolveKegiatanRecordId(row, lineIndex)
  const rowKey = kegiatanIntegrationRowKey(recordId)
  const y = Number(tahun.value)
  const indikatorKinerjaIdEarly = Number(row.indikatorId ?? row.indikator_id ?? row.indikatorKinerjaId ?? 0)
  const pkUsulanIdEarly = Number(row.pkUsulanId ?? 0)
  const apiRow = Number.isFinite(y)
    ? lookupKegiatanPkApiRow(
        pkApiRows.value,
        y,
        unitKerjaId.value,
        Number.isFinite(indikatorKinerjaIdEarly) && indikatorKinerjaIdEarly > 0
          ? indikatorKinerjaIdEarly
          : null,
        Number.isFinite(pkUsulanIdEarly) && pkUsulanIdEarly > 0 ? pkUsulanIdEarly : null,
      )
    : undefined
  let stored = Number.isFinite(y) ? kegiatanPkFromStore( recordId, y) : null
  if (!stored && apiRow && Number.isFinite(y)) {
    const altId = mapApiRowToLevelRecord(apiRow).recordId
    if (altId !== recordId) {
      stored = kegiatanPkFromStore( altId, y)
    }
  }
  const pkStatus: PkUsulanStatus = (stored?.status ?? apiRow?.status ?? 'draft') as PkUsulanStatus
  const pkUi = perencanaanPkStatusUi(
    {
      indikatorStrategisId: 0,
      tahun: y,
      targetUsulan: stored?.targetUsulan ?? apiRow?.targetUsulan ?? null,
      targetDisetujui: stored?.targetDisetujui ?? apiRow?.targetDisetujui ?? null,
      status: pkStatus === 'empty' ? 'empty' : pkStatus,
      unitKerja: stored?.unitKerja ?? String(apiRow?.unitKerja ?? ''),
    },
  )
  const edit = resolveCardEditState(rowKey, recordId)
  const colRecord =
    stored ?? (apiRow && Number.isFinite(y) ? mapApiRowToLevelRecord(apiRow) : null)
  const pkCol = targetPkColumn(
    colRecord ? { ...colRecord, status: pkStatus } : null,
  )
  const skId = id || Number(row.skId ?? 0)
  const indikatorKinerjaId = Number(row.indikatorId ?? row.indikator_id ?? row.indikatorKinerjaId ?? 0)
  const pkUsulanId = Number(row.pkUsulanId ?? 0)
  const rowUnitKerjaId =
    row.unitKerjaId != null
      ? Number(row.unitKerjaId)
      : row.unit_kerja_id != null
        ? Number(row.unit_kerja_id)
        : unitKerjaId.value

  const pkLink =
    stored?.baselineLinkReferensi ??
    (apiRow as KegiatanPkUsulanApiRow | undefined)?.baselineReferensiUrl ??
    (apiRow as KegiatanPkUsulanApiRow | undefined)?.baselineLinkReferensi ??
    ''
  const storedBl = meaningfulPkBaselineNilai(stored?.baselineNilai, pkLink)
  const apiBl = meaningfulPkBaselineNilai(apiRow?.baselineNilai, pkLink)
  const blSaran = baselineForIndikator(
    Number.isFinite(indikatorKinerjaId) && indikatorKinerjaId > 0 ? indikatorKinerjaId : null,
    row.baseline,
    rowUnitKerjaId,
    storedBl ?? apiBl ?? undefined,
    pkLink,
  )
  const blDisplay =
    storedBl != null ? String(storedBl) : apiBl != null ? String(apiBl) : blSaran.display
  const blFromPm = storedBl == null && apiBl == null ? blSaran.fromPemantauan : false
  const blSumber =
    storedBl != null || apiBl != null ? ('usulan_pk' as const) : blSaran.sumber

  const resolvedSk = Number.isFinite(skId) && skId > 0 ? skId : 0
  const customUsulanFlow = isKegiatanCustomUsulanFlow(row, apiRow, pkStatus)
  const effectivePkId =
    (Number.isFinite(pkUsulanId) && pkUsulanId > 0
      ? pkUsulanId
      : Number(apiRow?.pkUsulanId ?? apiRow?.id ?? 0)) || null
  let kodeIk = masterIndikatorKodeDisplay(row, 'SK')
  let kodeIkIsPreview = false
  if (customUsulanFlow && resolvedSk > 0) {
    kodeIk = previewKodeForKegiatanCustomUsulan(
      skRaw.value,
      resolvedSk,
      effectivePkId != null && effectivePkId > 0 ? effectivePkId : null,
      pendingPkRefsForSk(resolvedSk),
    )
    kodeIkIsPreview = true
  }

  return {
    rowKey,
    recordId,
    indikatorKinerjaId:
      Number.isFinite(indikatorKinerjaId) && indikatorKinerjaId > 0 ? indikatorKinerjaId : null,
    pkUsulanId: Number.isFinite(pkUsulanId) && pkUsulanId > 0 ? pkUsulanId : null,
    skId: resolvedSk,
    unitKerjaId: rowUnitKerjaId,
    kode: skKodeForRow(row, Number.isFinite(skId) ? skId : id),
    kodeIk,
    kodeIkIsPreview,
    sasaranTitle: String(row.sasaran_kegiatan_text ?? row.sasaranText ?? row.sasaran ?? ''),
    indikatorLabel: String(row.indikator_kinerja ?? row.indikatorNama ?? row.indikator ?? 'Indikator'),
    satuanDisplay: satuanDisplayForRow(
      row,
      String(row.indikator_kinerja ?? row.indikatorNama ?? row.indikator ?? ''),
    ),
    kinerjaUtama: Boolean(row.kinerja_utama ?? row.isKinerjaUtama),
    baselineDisplay: blDisplay,
    baselineFromPemantauan: blFromPm,
    baselineSumberLabel: planningBaselineSumberShortLabel(blSumber, blFromPm),
    targetRenstra: targetForYear(row, tahun.value),
    targetPkDisplay: pkCol.display,
    targetPkHint: pkCol.hint,
    tableStatusLabel: tablePkStatusLabel(pkStatus),
    statusLabel: levelPkStatusLabel(pkStatus),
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
  const seenInd = new Set<number>()
  const out: CardModel[] = []

  const pushRow = (row: Record<string, unknown>) => {
    const indId = masterIndikatorIdFromRow(row, 'SK')
    const pkId = Number(row.pkUsulanId ?? 0)
    const dedupe = indId != null && indId > 0 ? indId : pkId > 0 ? `pk-${pkId}` : null
    if (dedupe != null && seenInd.has(dedupe)) return
    const card = buildCardFromMasterRow(row, out.length)
    if (card.indikatorKinerjaId != null) seenInd.add(card.indikatorKinerjaId)
    else if (card.pkUsulanId != null) seenInd.add(`pk-${card.pkUsulanId}`)
    out.push(card)
  }

  for (const apiRow of pkApiRows.value) {
    if (Number(apiRow.tahun) !== y) continue
    if (ukId != null && apiRow.unitKerjaId != null && Number(apiRow.unitKerjaId) !== ukId) continue
    const indId = Number(apiRow.indikatorKinerjaId ?? apiRow.indikatorId ?? 0)
    const pkId = Number(apiRow.pkUsulanId ?? apiRow.id ?? 0)
    if ((!Number.isFinite(indId) || indId <= 0) && (!Number.isFinite(pkId) || pkId <= 0)) continue
    const master =
      masterByInd.get(indId) ?? findMasterRowByIndikatorId(skRaw.value, 'SK', indId)
    pushRow(master ?? rowFromPkApi(apiRow))
  }

  const uName = unitName.value.trim().toLowerCase()
  for (const stored of listLevelPkUsulan()) {
    if (stored.level !== 'kegiatan' || stored.tahun !== y) continue
    if (uName) {
      const su = stored.unitKerja.trim().toLowerCase()
      if (su && su !== uName && !su.includes(uName) && !uName.includes(su)) continue
    }
    const recordId =
      typeof stored.recordId === 'number' ? stored.recordId : Number(stored.recordId)
    if (!Number.isFinite(recordId) || recordId <= 0 || seenInd.has(recordId)) continue
    const master = masterByInd.get(recordId)
    if (master) pushRow(master)
  }

  return out
})

const planningGroups = computed(() => buildSkPlanningGroups(cards.value))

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
          g.kodeSk.toLowerCase().includes(q) ||
          g.sasaranTitle.toLowerCase().includes(q),
      ),
    }))
    .filter((g) => g.indicators.length > 0)
})

const plannedIndikatorRefs = computed(() =>
  cards.value
    .filter(
      (c) =>
        c.indikatorKinerjaId != null &&
        c.indikatorKinerjaId > 0 &&
        c.skId > 0 &&
        !c.kodeIkIsPreview,
    )
    .map((c) => ({
      skId: c.skId,
      indikatorKinerjaId: c.indikatorKinerjaId as number,
    })),
)

const sasaranOptions = computed(() => {
  const unit = unitName.value.trim()
  const fromUnit = unit ? listSkOptionsForUnit(skRaw.value, unit) : []
  if (fromUnit.length) {
    return fromUnit.map((o) => ({ skId: o.skId, kode: o.kode, title: o.nama }))
  }
  const seen = new Map<number, { skId: number; kode: string; title: string }>()
  for (const row of unwrapList(skRaw.value)) {
    if (!rowMatchesLoggedUnit(row)) continue
    const skId = Number(row.id ?? row.skId ?? 0)
    if (!Number.isFinite(skId) || skId <= 0 || seen.has(skId)) continue
    const hit = findMasterSkById(skRaw.value, skId)
    seen.set(skId, {
      skId,
      kode: hit?.kode || resolveSkDisplayKode(skRaw.value, skId, row) || '—',
      title:
        hit?.nama ||
        String(row.sasaran_kegiatan_text ?? row.sasaranText ?? row.sasaran ?? '—'),
    })
  }
  return [...seen.values()].sort((a, b) => a.kode.localeCompare(b.kode, 'id', { numeric: true }))
})

function isSkExpanded(key: string) {
  return expandedSkKeys.value.has(key)
}

function toggleSk(key: string) {
  const next = new Set(expandedSkKeys.value)
  if (next.has(key)) next.delete(key)
  else next.add(key)
  expandedSkKeys.value = next
}

function expandAllSk() {
  expandedSkKeys.value = new Set(filteredPlanningGroups.value.map((g) => g.groupKey))
}

function collapseAllSk() {
  expandedSkKeys.value = new Set()
}

async function onIndikatorAdded(rowKey: string) {
  await pullPkFromDatabase()
  const card = cards.value.find((c) => c.rowKey === rowKey)
  if (card) {
    const gk = `sk-${card.skId}`
    expandedSkKeys.value = new Set([...expandedSkKeys.value, gk])
    openDetail(card)
  }
}

watch(
  () => planningGroups.value.map((g) => g.groupKey).join(','),
  () => {
    if (expandedSkKeys.value.size === 0 && planningGroups.value.length) {
      expandAllSk()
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
  return card.baselineDisplay !== PLANNING_BASELINE_EMPTY_DISPLAY &&
    card.baselineDisplay !== '0'
    ? card.baselineDisplay
    : ''
})

const selectedShowBaselineLink = computed(() => {
  const card = selectedCard.value
  if (!card) return false
  const key = card.rowKey
  const f = cardForms[key]
  if (card.canEdit) return true
  if (baselineFormFilled(f?.baselineUsulan)) return true
  if (String(f?.baselineLinkReferensi ?? '').trim()) return true
  if (card.baselineSumberLabel === 'Usulan') return true
  if (pkBaselineReferensiUrl(selectedPkRecord.value)) return true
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

function pkStatusForCard(card: CardModel): PkUsulanStatus | null {
  const y = Number(tahun.value)
  if (!Number.isFinite(y)) return null
  return kegiatanPkFromStore( card.recordId, y)?.status ?? null
}

function canRemoveCardFromPlanning(card: CardModel): boolean {
  return canUnitRemoveKegiatanPkFromPlanning(pkStatusForCard(card))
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

const selectedPkRecord = computed(() => {
  const card = selectedCard.value
  if (!card) return null
  const y = Number(tahun.value)
  if (!Number.isFinite(y)) return null
  return kegiatanPkFromStore( card.recordId, y)
})

const selectedPkCatatan = computed(() => {
  const c = selectedPkRecord.value?.catatanVerifikator
  return c != null && String(c).trim() !== '' ? String(c).trim() : ''
})

const selectedHistoryIndikatorId = computed((): number | null => {
  const card = selectedCard.value
  if (!card) return null
  return resolveKegiatanIndikatorIdForApi(card.recordId, card.indikatorKinerjaId)
})

const selectedHistoryPkUsulanId = computed((): number | null => {
  const card = selectedCard.value
  if (!card) return null
  if (card.pkUsulanId != null && card.pkUsulanId > 0) return card.pkUsulanId
  if (typeof card.recordId === 'string' && card.recordId.startsWith('pk-')) {
    const n = Number(card.recordId.slice(3))
    return Number.isFinite(n) && n > 0 ? n : null
  }
  return null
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
  baselineLink?: string,
) {
  const ind = resolveKegiatanIndikatorIdForApi(card.recordId, card.indikatorKinerjaId)
  const pkId =
    card.pkUsulanId ??
    (typeof card.recordId === 'string' && card.recordId.startsWith('pk-')
      ? Number(card.recordId.slice(3))
      : null)
  const uk = card.unitKerjaId ?? unitKerjaId.value
  if (uk == null || (ind == null && !(pkId != null && pkId > 0))) return
  const y = Number(tahun.value)
  if (!Number.isFinite(y)) return
  appendLocalKegiatanPkHistory(
    uk,
    y,
    {
      eventType,
      actorRole,
      baselineNilai: baseline,
      targetUsulan: target,
      linkReferensi: link,
      baselineLinkReferensi: baselineLink ?? '',
      catatan: catatan ?? null,
    },
    { indikatorKinerjaId: ind, pkUsulanId: pkId },
  )
  void historyPanelRef.value?.reload?.()
  bumpHistoryRefresh()
}

function openDetail(card: CardModel) {
  selectedRowKey.value = card.rowKey
  ensureForm(card.rowKey)
  hydrateFormFromStore(card)
}

/** Isi form dari cache/DB sekali saat buka detail — jangan timpa saat user sedang mengetik. */
function applyPersistedBaselineToForm(card: CardModel, row: KegiatanPkUsulanApiRow) {
  const f = formFor(card.rowKey)
  const blUrl = pkBaselineReferensiUrl(row)
  const bl = meaningfulPkBaselineNilai(row.baselineNilai, blUrl)
  if (bl != null) f.baselineUsulan = String(bl)
  f.baselineLinkReferensi = linkFromStore(blUrl)
  if (row.targetUsulan != null) f.targetUsulan = String(row.targetUsulan)
  const pkUrl = linkFromStore(row.linkReferensi)
  if (pkUrl) f.linkReferensi = pkUrl
}

function hydrateFormFromStore(card: CardModel) {
  const y = Number(tahun.value)
  if (!Number.isFinite(y)) return
  const ukId = card.unitKerjaId ?? unitKerjaId.value
  const storeId = pkUsulanStoreRecordId('kegiatan', card.recordId, ukId)
  let stored = kegiatanPkFromStore(storeId, y) ?? kegiatanPkFromStore(card.recordId, y)
  const apiRow = lookupKegiatanPkApiRow(
    pkApiRows.value,
    y,
    ukId ?? null,
    card.indikatorKinerjaId,
    card.pkUsulanId,
  )
  const apiLink = apiRow ? pkBaselineReferensiUrl(apiRow) : ''
  if (apiLink && stored) {
    stored = { ...stored, baselineLinkReferensi: apiLink }
  }
  const f = formFor(card.rowKey)
  f.baselineLinkReferensi = ''
  const bl = meaningfulPkBaselineNilai(
    stored?.baselineNilai,
    pkBaselineReferensiUrl(stored) || apiLink,
  )
  if (bl != null) f.baselineUsulan = String(bl)
  const blLink = linkFromStore(pkBaselineReferensiUrl(stored) || apiLink)
  if (blLink) f.baselineLinkReferensi = blLink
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
    return 'Target PK sudah disetujui — lanjut ke Pemantauan Sasaran Kegiatan untuk laporan capaian.'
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
    const stored = kegiatanPkFromStore( card.recordId, y)
    if (!stored) continue
    const f = cardForms[card.rowKey]
    const bl = meaningfulPkBaselineNilai(
      stored.baselineNilai,
      stored.baselineLinkReferensi,
    )
    if (bl != null) f.baselineUsulan = String(bl)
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
  const ukId = card.unitKerjaId ?? unitKerjaId.value
  const storeId = pkUsulanStoreRecordId('kegiatan', card.recordId, ukId)
  const existing = kegiatanPkFromStore( storeId, y) ?? kegiatanPkFromStore( card.recordId, y)
  saveLevelPkUsulan({
    level: 'kegiatan',
    recordId: storeId,
    rowKey: card.rowKey,
    tahun: y,
    unitKerja: unitName.value || 'Unit Kerja',
    baselineNilai: baseline,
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
  if (baselineFormHasInvalidText(f.baselineUsulan)) {
    showActionFeedback('err', 'Nilai baseline harus berupa angka yang valid.')
    toast.error('Baseline', 'Hapus tanda "-" atau teks non-angka.')
    return false
  }
  const baselineLinkDraft = formFieldText(f.baselineLinkReferensi)
  if (
    baselineLinkDraft &&
    !/^https:\/\/.+/i.test(baselineLinkDraft)
  ) {
    showActionFeedback('err', 'Link kertas kerja baseline harus diawali https://')
    toast.error('Link baseline', 'Gunakan https:// (bukan http). Field terpisah dari link target PK.')
    return false
  }
  const y = Number(tahun.value)
  const acuanYear = Number.isFinite(y) ? y - 1 : null
  const ukId = card.unitKerjaId ?? unitKerjaId.value
  const storeId = pkUsulanStoreRecordId('kegiatan', card.recordId, ukId)
  const storedRow = kegiatanPkFromStore(storeId, y) ?? kegiatanPkFromStore(card.recordId, y)
  const storedLink = pkBaselineReferensiUrl(storedRow)
  const storedBl = meaningfulPkBaselineNilai(storedRow?.baselineNilai, storedLink)
  const baselineLinkFromForm = formFieldText(f.baselineLinkReferensi)
  const baselineFromForm = parseFormNumber(f.baselineUsulan)
  const manualBl = baselineFromForm != null
  const acuan = manualBl ? null : suggestedBaselineNilai(card) ?? storedBl
  const blResolved = resolvePkSubmitBaselineFields(
    f.baselineUsulan,
    baselineLinkFromForm,
    acuan,
    manualBl || acuan != null ? acuanYear : null,
    { storedBaselineNilai: storedBl, storedBaselineLink: storedLink },
  )
  const baseline = baselineFromForm ?? blResolved.baselineNilai
  const baselineLink =
    baselineLinkFromForm ||
    blResolved.baselineReferensiUrl ||
    blResolved.baselineLinkReferensi ||
    storedLink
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
    const ukId = card.unitKerjaId ?? unitKerjaId.value
    const baselineTahunSend =
      baseline != null || baselineLink
        ? blResolved.baselineTahun ?? (Number.isFinite(y) ? y - 1 : null)
        : null
    const payload = buildKegiatanPkApiBody(card, y, {
      baselineNilai: baseline,
      baselineTahun: baselineTahunSend,
      baselineReferensiUrl: baselineLink,
      baselineLinkReferensi: baselineLink,
      targetUsulan: target,
      linkReferensi: link,
    })
    const canUseApi = payload != null

    if (canUseApi) {
      try {
        const row =
          status === 'proposed'
            ? await apiSubmitKegiatanPk(payload)
            : await apiSaveKegiatanPkDraft(payload)
        saveLevelPkUsulan(mapApiRowToLevelRecord(row))
        upsertPkApiRowCache(row)
        integrationRev.value++
        bumpHistoryRefresh()
        if (selectedRowKey.value === card.rowKey) {
          applyPersistedBaselineToForm(card, row)
        }
        const savedBaselineUrl = pkBaselineReferensiUrl(row)
        if (baselineLinkFromForm && !savedBaselineUrl) {
          toast.warn(
            'Link baseline belum di server',
            'Backend mungkin masih JAR lama. Jalankan: npm run backend:build lalu npm run backend.',
          )
        }
        const histBl = meaningfulPkBaselineNilai(row.baselineNilai, savedBaselineUrl)
        recordHistoryLocal(
          card,
          status === 'proposed' ? 'submitted' : 'draft_saved',
          histBl,
          row.targetUsulan != null ? Number(row.targetUsulan) : null,
          String(row.linkReferensi ?? ''),
          'unit',
          null,
          pkBaselineReferensiUrl(row),
        )
        return 'db'
      } catch (err) {
        const code = kegiatanPkApiStatus(err)
        const msg = kegiatanPkApiMessage(err)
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
        if (isKegiatanPkApiError(err)) {
          if (status === 'draft') {
            persistToLocalCache(card, 'draft', baseline, baselineLink, target, link)
            recordHistoryLocal(card, 'draft_saved', baseline, target, link, 'unit', null, baselineLink)
            showActionFeedback('info', 'Perubahan belum tersimpan ke server. Silakan coba lagi.')
            toast.info('Belum tersimpan', 'Koneksi bermasalah. Coba simpan kembali.')
            return 'local'
          }
          showActionFeedback('err', msg || 'Gagal menyimpan ke server.')
          toast.error('Gagal mengajukan', msg || 'Periksa backend dan migrasi database (npm run db:apply-pk-baseline-link).')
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
      'unit',
      null,
      baselineLink,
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
    toast.error('Simpan draft', kegiatanPkApiMessage(e))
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
    toast.error('Ajukan usulan', kegiatanPkApiMessage(e))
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

  const indId = resolveKegiatanIndikatorIdForApi(card.recordId, card.indikatorKinerjaId)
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
      await apiDeleteKegiatanPk(
        indId != null
          ? { indikatorKinerjaId: indId, unitKerjaId: ukId, tahun: y }
          : { pkUsulanId: pkId as number, unitKerjaId: ukId, tahun: y },
      )
    } catch (e) {
      if (kegiatanPkApiStatus(e) !== 404) throw e
    }
    removeLevelPkUsulan('kegiatan', card.recordId, y)
    integrationRev.value++
    const ikDelete = indId != null ? await apiDeleteIndikatorKinerjaUsulanUnit(indId) : ('skipped_renstra' as const)
    await pullPkFromDatabase()
    await loadSkMaster()
    showActionFeedback('ok', 'Indikator dikeluarkan dari daftar perencanaan.')
    if (ikDelete === 'deleted') {
      toast.success('Dihapus', 'Indikator usulan unit dihapus dari master (sudah pernah disetujui).')
    } else {
      toast.success('Dihapus', 'Usulan PK dihapus. Indikator Renstra tetap ada — bisa dipilih lagi di Tambah indikator.')
    }
    selectedRowKey.value = null
  } catch (e) {
    toast.error('Gagal hapus', kegiatanPkApiMessage(e))
  } finally {
    removePhase.value = false
    removeConfirmOpen.value = false
  }
}

watch(tahun, () => {
  selectedRowKey.value = null
  void loadSkMaster()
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
.uk-ik-pill--preview {
  color: #b45309;
  background: #fffbeb;
  border: 1px dashed #fbbf24;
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
  width: 5%;
}
.uk-main-table col.uk-w-kode {
  width: 9%;
}
.uk-main-table col.uk-w-ind {
  width: 28%;
}
.uk-main-table col.uk-w-satuan {
  width: 8%;
}
.uk-main-table col.uk-w-num {
  width: 9%;
}
.uk-main-table col.uk-w-input {
  width: 2.25rem;
}
.uk-main-table col.uk-w-status {
  width: 9%;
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
.uk-main-table col.uk-w-act {
  width: 9%;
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
  padding: 0.45rem 0.45rem;
  vertical-align: middle;
  border-bottom: none;
  line-height: 1.2;
  overflow: hidden;
}
.uk-main-table thead th:first-child {
  padding-left: 0.85rem;
}
.uk-main-table thead th:last-child {
  padding-right: 0.85rem;
}
.uk-th-no,
.uk-th-kode,
.uk-th-satuan,
.uk-th-status,
.uk-th-act {
  text-align: center;
}
.uk-th-ind {
  text-align: left;
  padding-left: 0.55rem;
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
  padding: 0.48rem 0.45rem;
  border-bottom: 1px solid #e2e8f0;
  vertical-align: middle;
  color: #334155;
  overflow: hidden;
}
.uk-main-table tbody td:first-child {
  padding-left: 0.85rem;
}
.uk-main-table tbody td:last-child {
  padding-right: 0.85rem;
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
  padding-left: 0.85rem !important;
  padding-right: 0.35rem !important;
}
.uk-col-kode {
  text-align: center;
  vertical-align: middle !important;
  white-space: nowrap;
  padding-left: 0.35rem !important;
  padding-right: 0.35rem !important;
}
.uk-col-kode .uk-ik-pill {
  padding: 0.1rem 0.35rem;
  font-size: 0.6875rem;
  border-radius: 0.3rem;
  line-height: 1.3;
}
.uk-kode-empty {
  font-size: 0.75rem;
  color: #94a3b8;
}
.uk-col-ind {
  min-width: 0;
  padding-left: 0.55rem !important;
  padding-right: 0.5rem !important;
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
  gap: 0.25rem;
  margin-bottom: 0.2rem;
}
.uk-ind-cell__text {
  margin: 0;
  font-size: 0.75rem;
  font-weight: 400;
  line-height: 1.35;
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
.uk-sk-pill {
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
.uk-cell-sk .uk-sk-pill {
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
  padding: 0.16rem 0.3rem;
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
  padding: 0.2rem 0.32rem;
  border-radius: 0.35rem;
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
.uk-btn--danger-ghost {
  color: #b91c1c;
  border-color: #fecaca;
  background: #fff;
}
.uk-btn--danger-ghost:hover:not(:disabled) {
  background: #fef2f2;
}
.uk-btn--primary {
  background: var(--sv-brand-700, #2663a3);
  color: #fff;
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
