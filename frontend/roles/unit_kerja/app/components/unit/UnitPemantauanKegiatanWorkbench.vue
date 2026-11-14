<template>
  <div class="uk-pm space-y-4 pb-12">
    <header class="uk-hero uk-page-hero">
      <div class="uk-hero-main">
        <h1 class="uk-title">Pemantauan Sasaran Kegiatan</h1>
        <p v-if="rekapMeta" class="uk-hero-meta">{{ rekapMeta }}</p>
      </div>
      <div class="uk-hero-actions">
        <span v-if="activeTwChip" class="uk-tw-chip" role="status">
          <IconCalendarStats :size="15" stroke-width="2" aria-hidden="true" />
          {{ activeTwChip }}
        </span>
        <FilterDropdown
          v-model="tahun"
          :options="yearOptions"
          :icon="IconCalendarEvent"
          placeholder="Tahun"
          class="uk-year"
        />
      </div>
    </header>

    <div v-if="loading" class="py-16 text-center text-sm text-slate-500">Memuat…</div>
    <div v-else-if="!indicators.length" class="uk-empty">
      <p>Belum ada indikator siap lapor.</p>
      <p class="text-sm mt-1">Setujui usulan Target PK di Perencanaan → Sasaran Kegiatan terlebih dahulu.</p>
    </div>

    <!-- Rekapan (mockup) -->
    <section v-else-if="view === 'rekap'" class="uk-panel uk-panel--table">
      <div class="uk-panel-head">
        <h2 class="uk-panel-title">Rekapan capaian</h2>
        <ul class="uk-legend" aria-label="Keterangan kolom triwulan">
          <li class="uk-legend-item">
            <span class="uk-legend-lock" aria-hidden="true"><IconLock :size="13" stroke-width="2.25" /></span>
            Terkunci
          </li>
          <li class="uk-legend-item">
            <span class="uk-legend-bar" aria-hidden="true"><i /></span>
            vs Target PK
          </li>
          <li v-if="activeTwShort" class="uk-legend-item uk-legend-item--live">{{ activeTwShort }} · aktif</li>
        </ul>
      </div>
      <div class="uk-table-wrap">
        <table class="uk-main-table">
          <thead>
            <tr>
              <th class="uk-th uk-th-kode">Kode IK</th>
              <th class="uk-th uk-th-ind">Indikator</th>
              <th class="uk-th uk-th-num">Target Renstra</th>
              <th class="uk-th uk-th-num">Target PK</th>
              <th
                v-for="tw in twOrder"
                :key="tw"
                class="uk-th uk-th-tw"
                :class="{ 'uk-th-tw--live': activeTw === tw }"
              >
                Capaian {{ twShort[tw] }}
              </th>
              <th class="uk-th uk-th-act">Laporan</th>
            </tr>
          </thead>
          <tbody>
            <template v-for="group in sasaranGroups" :key="group.sasaranKey">
              <tr class="uk-tr-sas">
                <td colspan="9">
                  <div class="uk-sas-row">
                    <div class="uk-sas-icon" aria-hidden="true">
                      <IconTarget :size="17" stroke-width="2" />
                    </div>
                    <div class="uk-sas-body">
                      <span class="uk-layer-tag uk-layer-tag--sk">Sasaran</span>
                      <span class="uk-sk-pill">{{ group.kode }}</span>
                      <span class="uk-sas-title">{{ group.sasaranTitle }}</span>
                    </div>
                  </div>
                </td>
              </tr>
              <tr v-for="ind in group.items" :key="ind.rowKey" class="uk-tr uk-tr-ind">
                <td class="uk-td-kode">
                  <span class="uk-ik-pill">{{ ind.kodeIk }}</span>
                </td>
                <td class="uk-td-ind">
                  <p class="uk-ind-name" :title="ind.indikatorLabel">{{ ind.indikatorLabel }}</p>
                </td>
                <td class="uk-td-num tabular-nums">{{ ind.targetRenstra }}</td>
                <td class="uk-td-num tabular-nums">{{ ind.targetPk }}</td>
                <td
                  v-for="tw in twOrder"
                  :key="tw"
                  class="uk-td-tw tabular-nums"
                  :class="twCellClass(ind, tw)"
                  :title="twAccessFor(ind, tw).hint"
                >
                  <div
                    v-if="!twAccessFor(ind, tw).canOpen"
                    class="uk-tw-lock-cell"
                    role="img"
                    :aria-label="twAccessFor(ind, tw).hint"
                  >
                    <IconLock :size="17" stroke-width="2" />
                  </div>
                  <div v-else class="uk-tw-val">
                    <b
                      class="uk-tw-num"
                      :class="{ 'uk-tw-num--empty': ind.twRealisasi[tw] === '—' }"
                    >{{ ind.twRealisasi[tw] }}</b>
                    <div class="uk-pb-track" aria-hidden="true">
                      <i
                        class="uk-pb"
                        :style="{
                          width: `${Math.min(100, Math.max(0, ind.twPct[tw] ?? 0))}%`,
                        }"
                      />
                    </div>
                  </div>
                </td>
                <td class="uk-td-act">
                  <button type="button" class="uk-btn-laporan" @click="openPanel(ind.rowKey)">
                    <IconFileText :size="15" stroke-width="2" />
                    Isi laporan
                  </button>
                </td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>
    </section>

    <!-- Pilih triwulan -->
    <section v-else-if="view === 'panel' && activeInd" class="uk-panel">
      <nav class="uk-flow" aria-label="Langkah">
        <button type="button" class="uk-flow-link" @click="closePanel">Rekapan</button>
        <IconChevronRight class="uk-flow-sep" :size="14" aria-hidden="true" />
        <span class="uk-flow-here">Pilih triwulan</span>
      </nav>
      <div class="uk-context">
        <p class="uk-context-line">
          <span class="uk-layer-tag uk-layer-tag--sk">Sasaran</span>
          <span class="uk-sk-pill">{{ activeInd.kode }}</span>
          <span class="uk-context-muted">{{ activeInd.sasaranTitle }}</span>
        </p>
        <h2 class="uk-context-ik">
          <span class="uk-layer-tag uk-layer-tag--ik">Indikator</span>
          <span class="uk-ik-pill uk-ik-pill--lg">{{ activeInd.kodeIk }}</span>
          {{ activeInd.indikatorLabel }}
        </h2>
        <dl class="uk-targets">
          <div><dt>Renstra</dt><dd>{{ activeInd.targetRenstra }}</dd></div>
          <div><dt>Target PK</dt><dd>{{ activeInd.targetPk }}</dd></div>
        </dl>
      </div>
      <div class="uk-tw-grid">
        <button
          v-for="tw in twOrder"
          :key="tw"
          type="button"
          class="uk-tw-card"
          :class="{
            'uk-tw-card--locked': !twAccessFor(activeInd, tw).canOpen,
            'uk-tw-card--live': twAccessFor(activeInd, tw).phase === 'dibuka',
            'uk-tw-card--archive': twAccessFor(activeInd, tw).canOpen && twAccessFor(activeInd, tw).phase === 'ditutup',
          }"
          :disabled="!twAccessFor(activeInd, tw).canOpen"
          :title="twAccessFor(activeInd, tw).hint"
          @click="openForm(tw)"
        >
          <b>{{ pemantauanTwLabel[tw] }}</b>
          <span class="uk-tw-cap">
            <template v-if="!twAccessFor(activeInd, tw).canOpen">
              <span class="uk-tw-lock-line"><IconLock :size="14" /> Belum dibuka</span>
            </template>
            <template v-else-if="twAccessFor(activeInd, tw).phase === 'ditutup'">
              Arsip · capaian <b>{{ activeInd.twRealisasi[tw] }}</b>
            </template>
            <template v-else>Capaian: <b>{{ activeInd.twRealisasi[tw] }}</b></template>
          </span>
          <span v-if="twAccessFor(activeInd, tw).canOpen" class="uk-badge" :class="`uk-badge--${activeInd.twTone[tw]}`">
            {{ activeInd.twStatusLabel[tw] }}
          </span>
        </button>
      </div>
    </section>

    <!-- Form triwulan -->
    <section v-else-if="view === 'form' && activeInd && selectedTw" class="uk-panel">
      <nav class="uk-flow" aria-label="Langkah">
        <button type="button" class="uk-flow-link" @click="closePanel">Rekapan</button>
        <IconChevronRight class="uk-flow-sep" :size="14" aria-hidden="true" />
        <button type="button" class="uk-flow-link" @click="closeForm">Triwulan</button>
        <IconChevronRight class="uk-flow-sep" :size="14" aria-hidden="true" />
        <span class="uk-flow-here">{{ pemantauanTwLabel[selectedTw] }}</span>
      </nav>
      <div class="uk-form-head">
        <p class="uk-context-line uk-context-line--tight">
          <span class="uk-ik-pill">{{ activeInd.kodeIk }}</span>
          {{ activeInd.indikatorLabel }}
        </p>
        <div class="uk-form-head-row">
          <h2 class="uk-form-title">{{ pemantauanTwLabel[selectedTw] }}</h2>
          <span class="uk-badge uk-badge--inline" :class="`uk-badge--${formStatusTone}`">{{ formStatusLabel }}</span>
        </div>
      </div>
      <p v-if="activeLaporan?.catatanVerifikator" class="uk-form-note uk-form-note--warn" role="status">
        Catatan verifikator: {{ activeLaporan.catatanVerifikator }}
      </p>
      <p v-else-if="formAccessHint" class="uk-form-note" role="status">{{ formAccessHint }}</p>

      <div class="uk-grid">
        <div class="uk-field">
          <label class="uk-label">Capaian indikator <span class="req">*</span></label>
          <input
            v-model="activeForm.realisasi"
            type="text"
            inputmode="decimal"
            autocomplete="off"
            class="uk-input"
            :disabled="!canEditForm"
          />
        </div>
        <div class="uk-field">
          <label class="uk-label">Terhadap Target PK</label>
          <p class="uk-read">{{ capaianFormDisplay }}</p>
        </div>
        <div class="uk-field uk-field--wide">
          <label class="uk-label">Kertas kerja / link referensi <span class="req">*</span></label>
          <input
            v-model="activeForm.linkReferensi"
            type="url"
            class="uk-input"
            :disabled="!canEditForm"
            placeholder="https://..."
          />
        </div>
      </div>

      <div v-if="selectedTw !== 'IV'" class="uk-block">
        <p class="uk-block-title">Analisa triwulan</p>
        <div class="uk-stack">
          <div class="uk-field uk-field--wide">
            <label class="uk-label">Analisa pencapaian</label>
            <textarea
              v-model="activeForm.analisaPencapaian"
              rows="3"
              class="uk-input"
              :disabled="!canEditForm"
            />
          </div>
          <div class="uk-field uk-field--wide">
            <label class="uk-label">Analisa permasalahan</label>
            <textarea
              v-model="activeForm.analisaPermasalahan"
              rows="3"
              class="uk-input"
              :disabled="!canEditForm"
            />
          </div>
          <div class="uk-field uk-field--wide">
            <label class="uk-label">Rencana tindak lanjut</label>
            <textarea
              v-model="activeForm.rencanaTindakLanjut"
              rows="3"
              class="uk-input"
              :disabled="!canEditForm"
            />
          </div>
        </div>
      </div>

      <div class="uk-ra">
        <p class="uk-ra-title">Capaian rencana aksi</p>
        <table class="uk-ra-table">
          <thead>
            <tr>
              <th class="uk-ra-w-no">No</th>
              <th>Aktivitas</th>
              <th>Keterangan kegiatan / aktivitas</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(line, idx) in activeForm.capaianAksi" :key="line.id">
              <td class="tabular-nums uk-ra-w-no">{{ idx + 1 }}</td>
              <td class="uk-akt-cell">{{ aktivitasDisplay(line.uraian) }}</td>
              <td>
                <textarea
                  v-model="line.capaian"
                  rows="2"
                  class="uk-input uk-input--sm"
                  :disabled="!canEditForm"
                  placeholder="Realisasi / keterangan aktivitas"
                />
              </td>
            </tr>
            <tr v-if="!activeForm.capaianAksi.length">
              <td colspan="3" class="uk-ra-empty">Belum ada aktivitas dari perencanaan.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="selectedTw === 'IV'" class="uk-analisis-tahunan">
        <p class="uk-block-title">Analisis capaian kinerja</p>
        <ol class="uk-analisis-list">
          <li v-for="(label, idx) in analisisTw4Labels" :key="idx" class="uk-analisis-item">
            <span class="uk-analisis-n">{{ idx + 1 }}</span>
            <div class="uk-analisis-body">
              <label class="uk-label uk-label--plain">{{ label }}</label>
              <textarea
                v-model="activeForm.analisisCapaianKinerja[idx]"
                rows="4"
                class="uk-input"
                :disabled="!canEditForm"
              />
            </div>
          </li>
          <li class="uk-analisis-item uk-analisis-item--usulan">
            <span class="uk-analisis-n">8</span>
            <div class="uk-analisis-body">
              <label class="uk-label uk-label--plain">{{ usulanTargetLabel }}</label>
              <div class="uk-usulan-grid">
                <div class="uk-field">
                  <label class="uk-label">Angka usulan {{ tahunBerikut }}</label>
                  <input
                    v-model="activeForm.usulanTargetTahunDepan"
                    type="text"
                    inputmode="decimal"
                    autocomplete="off"
                    class="uk-input"
                    :disabled="!canEditForm"
                  />
                </div>
                <div class="uk-field">
                  <label class="uk-label">Alasan / keterangan</label>
                  <textarea
                    v-model="activeForm.usulanTargetAlasan"
                    rows="3"
                    class="uk-input"
                    :disabled="!canEditForm"
                  />
                </div>
              </div>
              <p v-for="(w, i) in usulanPeringatan" :key="i" class="uk-ref-warn">{{ w }}</p>
            </div>
          </li>
        </ol>
      </div>

      <footer v-if="canEditForm" class="uk-foot">
        <button type="button" class="uk-btn uk-btn--ghost" @click="saveDraft(activeInd)">
          Simpan draft
        </button>
        <button type="button" class="uk-btn uk-btn--primary" @click="kirimLaporan(activeInd)">
          Ajukan laporan
        </button>
      </footer>
      <p v-else class="uk-readonly-foot">Hanya baca</p>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import {
  IconCalendarEvent,
  IconCalendarStats,
  IconChevronRight,
  IconFileText,
  IconLock,
  IconTarget,
} from '@tabler/icons-vue'
import { usePemantauanTriwulanAccess } from '~/composables/usePemantauanTriwulanAccess'
import { masterIndikatorKodeDisplay } from '@/utils/kinerjaMasterBridge'
import FilterDropdown from '@/components/FilterDropdown.vue'
import { useAuthUser } from '~/composables/useAuthUser'
import { getRenstraDefaultYear, RENSTRA_YEARS, targetForYear } from '@/utils/masterSasaranDisplay'
import {
  computeCapaianPct,
  getLevelLaporan,
  getLevelPkUsulan,
  saveLevelLaporan,
  type LaporanTriwulan,
  type LevelLaporanCapaianLine,
} from '@/utils/kinerjaIntegrationStore'
import { useKinerjaIntegrationSync } from '~/composables/useKinerjaIntegrationSync'
import { parsePemantauanOptionalInput } from '@/utils/pemantauanDisplay'
import {
  kegiatanIntegrationRowKey,
  resolveKegiatanRecordId,
} from '@/utils/kinerjaKegiatanRecordId'
import {
  formatRealisasiDisplay,
  groupBySasaranKey,
  PEMANTAUAN_TW_LABEL,
  PEMANTAUAN_TW_ORDER,
  pemantauanLaporanStatusLabel,
  pemantauanLaporanStatusTone,
} from '@/utils/unitPemantauanTriwulan'
import {
  emptyAnalisisTw4Payload,
  PEMANTAUAN_ANALISIS_TW4_LABELS,
  PEMANTAUAN_USULAN_TARGET_LABEL,
} from '@/utils/pemantauanAnalisisTw4'
import {
  parseRencanaAksiApiList,
  rencanaAksiIndikatorKinerjaId,
  rencanaAksiTitle,
} from '@/utils/masterRencanaAksiRows'
import { useToast } from '#imports'

type TwMap<T> = Record<LaporanTriwulan, T>

type IndicatorModel = {
  rowKey: string
  recordId: number | string
  indikatorKinerjaId: number | null
  sasaranKey: string
  kode: string
  kodeIk: string
  sasaranTitle: string
  indikatorLabel: string
  targetRenstra: string
  targetPk: string
  targetPkNum: number
  targetRenstraTahunDepan: string
  targetRenstraTahunDepanNum: number | null
  twRealisasi: TwMap<string>
  twPct: TwMap<number | null>
  twStatusLabel: TwMap<string>
  twTone: TwMap<string>
  satuanDisplay: string
}

type FormState = {
  realisasi: string
  linkReferensi: string
  analisaPencapaian: string
  analisaPermasalahan: string
  rencanaTindakLanjut: string
  analisisCapaianKinerja: string[]
  usulanTargetTahunDepan: string
  usulanTargetAlasan: string
  capaianAksi: LevelLaporanCapaianLine[]
}

const toast = useToast()
const { authUser } = useAuthUser()
const unitName = computed(() => String(authUser.value?.unit_kerja || '').trim())
const tahun = ref(getRenstraDefaultYear())
const yearOptions = [...RENSTRA_YEARS]
const twOrder = PEMANTAUAN_TW_ORDER
const pemantauanTwLabel = PEMANTAUAN_TW_LABEL
const twShort: Record<LaporanTriwulan, string> = {
  I: 'TW 1',
  II: 'TW 2',
  III: 'TW 3',
  IV: 'TW 4',
}
const analisisTw4Labels = PEMANTAUAN_ANALISIS_TW4_LABELS
const usulanTargetLabel = PEMANTAUAN_USULAN_TARGET_LABEL

const selectedRowKey = ref<string | null>(null)
const selectedTw = ref<LaporanTriwulan | null>(null)
const view = computed(() => {
  if (!selectedRowKey.value) return 'rekap'
  if (!selectedTw.value) return 'panel'
  return 'form'
})

const integrationRev = ref(0)
const { data: raApiRaw } = useFetch('/api/rencana-aksi', { default: () => [] })
const { activeTw, twAccess } = usePemantauanTriwulanAccess('kegiatan', tahun)

const activeTwShort = computed(() => (activeTw.value ? twShort[activeTw.value] : ''))

const activeTwChip = computed(() => {
  if (!activeTw.value) return ''
  return `${twShort[activeTw.value]} · aktif`
})

const rekapMeta = computed(() => {
  if (loading.value || !indicators.value.length) return ''
  const nIk = indicators.value.length
  const nSk = sasaranGroups.value.length
  return `${nIk} indikator · ${nSk} sasaran · ${tahun.value}`
})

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

const skRaw = ref<unknown>([])
const loading = ref(false)

async function loadSkMaster() {
  loading.value = true
  try {
    const uid = unitKerjaId.value
    if (uid != null) {
      try {
        const scoped = await $fetch<unknown>(`/api/sasaran-kegiatan/unit-kerja/${uid}`)
        if (unwrapList(scoped).length) {
          skRaw.value = scoped
          return
        }
      } catch {
        /* fallback */
      }
    }
    skRaw.value = await $fetch<unknown>('/api/sasaran-kegiatan')
  } catch {
    skRaw.value = []
  } finally {
    loading.value = false
  }
}

onMounted(() => void loadSkMaster())
watch(tahun, () => void loadSkMaster())

useKinerjaIntegrationSync(() => {
  integrationRev.value++
  syncActiveForm()
})

const forms = reactive<Record<string, FormState>>({})

function unwrapList(raw: unknown): Record<string, unknown>[] {
  if (Array.isArray(raw)) return raw as Record<string, unknown>[]
  if (raw && typeof raw === 'object' && Array.isArray((raw as { data?: unknown }).data)) {
    return (raw as { data: Record<string, unknown>[] }).data
  }
  return []
}

function rowUnit(row: Record<string, unknown>): string {
  return String(row.unit_kerja ?? row.unitKerjaNama ?? row.pengampu ?? '').trim()
}

function buildTwMaps(
  recordId: number | string,
  rowKey: string,
  targetPkNum: number,
  y: number,
): Pick<IndicatorModel, 'twRealisasi' | 'twPct' | 'twStatusLabel' | 'twTone'> {
  const twRealisasi = {} as TwMap<string>
  const twPct = {} as TwMap<number | null>
  const twStatusLabel = {} as TwMap<string>
  const twTone = {} as TwMap<string>
  for (const tw of twOrder) {
    const lap = getLevelLaporan('kegiatan', recordId, y, tw)
    const r = lap?.realisasi ?? null
    twRealisasi[tw] = formatRealisasiDisplay(r)
    twPct[tw] = computeCapaianPct(targetPkNum, r)
    const st = lap?.status ?? null
    twStatusLabel[tw] = pemantauanLaporanStatusLabel(st)
    twTone[tw] = pemantauanLaporanStatusTone(st, r != null)
  }
  return { twRealisasi, twPct, twStatusLabel, twTone }
}

const indicators = computed((): IndicatorModel[] => {
  void integrationRev.value
  const y = Number(tahun.value)
  const uName = unitName.value.toLowerCase()
  const out: IndicatorModel[] = []
  let lineIndex = 0

  for (const row of unwrapList(skRaw.value)) {
    const uk = rowUnit(row).toLowerCase()
    if (uName && uk && !uk.includes(uName) && !uName.includes(uk)) continue

    const recordId = resolveKegiatanRecordId(row, lineIndex++)
    const pk = Number.isFinite(y) ? getLevelPkUsulan('kegiatan', recordId, y) : null
    if (!pk || pk.status !== 'approved' || pk.targetDisetujui == null) continue

    const rowKey = kegiatanIntegrationRowKey(recordId)
    const indikatorKinerjaId = Number(
      row.indikatorId ?? row.indikator_id ?? row.indikatorKinerjaId ?? 0,
    )
    const skId = Number(row.id ?? row.skId ?? 0)
    const sasaranKey = String(skId || row.sasaran_kegiatan_text || row.sasaranText || recordId)
    const kode = String(row.kode ?? row.kode_sk ?? `SK-${recordId}`)
    const targetPkNum = Number(pk.targetDisetujui)
    const tw = buildTwMaps(recordId, rowKey, targetPkNum, y)
    const rsNext = targetForYear(row, String(y + 1), 'SK')
    const targetRenstraTahunDepanNum =
      rsNext != null && rsNext !== '' && !Number.isNaN(Number(rsNext)) ? Number(rsNext) : null

    out.push({
      rowKey,
      recordId,
      indikatorKinerjaId: Number.isFinite(indikatorKinerjaId) && indikatorKinerjaId > 0 ? indikatorKinerjaId : null,
      sasaranKey,
      kode,
      kodeIk: masterIndikatorKodeDisplay(row, 'SK'),
      sasaranTitle: String(row.sasaran_kegiatan_text ?? row.sasaranText ?? ''),
      indikatorLabel: String(row.indikator_kinerja ?? row.indikatorNama ?? 'Indikator'),
      targetRenstra: String(targetForYear(row, String(y), 'SK') ?? '—'),
      targetPk: String(pk.targetDisetujui),
      targetPkNum,
      targetRenstraTahunDepan:
        targetRenstraTahunDepanNum != null ? String(targetRenstraTahunDepanNum) : '—',
      targetRenstraTahunDepanNum,
      satuanDisplay: String(row.satuan ?? row.indikator_satuan ?? '').trim(),
      ...tw,
    })
  }
  return out
})

const sasaranGroups = computed(() => {
  const grouped = groupBySasaranKey(indicators.value)
  return grouped.map((g) => {
    const first = g.items[0]
    return {
      sasaranKey: g.sasaranKey,
      kode: first?.kode ?? 'SK',
      sasaranTitle: first?.sasaranTitle ?? 'Sasaran kegiatan',
      items: g.items,
    }
  })
})

const activeInd = computed(() =>
  selectedRowKey.value ? indicators.value.find((i) => i.rowKey === selectedRowKey.value) ?? null : null,
)

function formStorageKey(rowKey: string, tw: LaporanTriwulan) {
  return `${rowKey}::${tw}`
}

function defaultFormState(): FormState {
  return {
    realisasi: '',
    linkReferensi: '',
    analisaPencapaian: '',
    analisaPermasalahan: '',
    rencanaTindakLanjut: '',
    analisisCapaianKinerja: emptyAnalisisTw4Payload(),
    usulanTargetTahunDepan: '',
    usulanTargetAlasan: '',
    capaianAksi: [],
  }
}

function ensureForm(rowKey: string, tw: LaporanTriwulan) {
  const key = formStorageKey(rowKey, tw)
  if (!forms[key]) forms[key] = defaultFormState()
}

const activeForm = computed((): FormState => {
  if (!activeInd.value || !selectedTw.value) return defaultFormState()
  ensureForm(activeInd.value.rowKey, selectedTw.value)
  return forms[formStorageKey(activeInd.value.rowKey, selectedTw.value)]!
})

function aktivitasFromSources(
  recordId: number | string,
  indikatorKinerjaId: number | null,
  y: number,
  lap?: ReturnType<typeof getLevelLaporan> | null,
): LevelLaporanCapaianLine[] {
  const pk = getLevelPkUsulan('kegiatan', recordId, y)
  const lines: { id: string; uraian: string }[] = []
  const seen = new Set<string>()

  const push = (id: string, uraian: string) => {
    const t = uraian.trim()
    if (!t || seen.has(t)) return
    seen.add(t)
    lines.push({ id, uraian: t })
  }

  for (const l of pk?.rencanaAksi ?? []) push(l.id, l.uraian)
  if (indikatorKinerjaId != null) {
    const u = unitName.value.toLowerCase()
    for (const row of parseRencanaAksiApiList(raApiRaw.value ?? [])) {
      if (rencanaAksiIndikatorKinerjaId(row) !== indikatorKinerjaId) continue
      const rowUnit = String(row.unit_kerja ?? row.unitKerjaNama ?? '').toLowerCase()
      if (u && rowUnit && !rowUnit.includes(u) && !u.includes(rowUnit)) continue
      push(`ra-${row.id ?? lines.length}`, rencanaAksiTitle(row))
    }
  }

  const saved = lap?.capaianAksi ?? []
  return lines.map((l, i) => ({
    id: l.id,
    uraian: l.uraian,
    capaian: saved.find((s) => s.id === l.id || s.uraian === l.uraian)?.capaian ?? '',
  }))
}

function syncActiveForm() {
  if (!activeInd.value || !selectedTw.value) return
  const ind = activeInd.value
  const y = Number(tahun.value)
  const tw = selectedTw.value
  ensureForm(ind.rowKey, tw)
  const lap = getLevelLaporan('kegiatan', ind.recordId, y, tw)
  const f = forms[formStorageKey(ind.rowKey, tw)]!
  f.realisasi = lap?.realisasi != null ? String(lap.realisasi) : ''
  f.linkReferensi = lap?.linkReferensi || ''
  f.analisaPencapaian = lap?.analisaPencapaian ?? ''
  f.analisaPermasalahan = lap?.analisaPermasalahan ?? ''
  f.rencanaTindakLanjut = lap?.rencanaTindakLanjut ?? ''
  const savedAnalisis = lap?.analisisCapaianKinerja
  f.analisisCapaianKinerja =
    savedAnalisis?.length === analisisTw4Labels.length
      ? [...savedAnalisis]
      : emptyAnalisisTw4Payload()
  f.usulanTargetTahunDepan =
    lap?.usulanTargetTahunDepan != null ? String(lap.usulanTargetTahunDepan) : ''
  f.usulanTargetAlasan = lap?.usulanTargetAlasan ?? ''
  f.capaianAksi = aktivitasFromSources(ind.recordId, ind.indikatorKinerjaId, y, lap)
}

watch([activeInd, selectedTw, tahun], () => syncActiveForm(), { immediate: true })

const activeLaporan = computed(() => {
  if (!activeInd.value || !selectedTw.value) return null
  const y = Number(tahun.value)
  return getLevelLaporan('kegiatan', activeInd.value.recordId, y, selectedTw.value)
})

const formStatusLabel = computed(() =>
  pemantauanLaporanStatusLabel(activeLaporan.value?.status),
)
const formStatusTone = computed(() =>
  pemantauanLaporanStatusTone(
    activeLaporan.value?.status,
    activeLaporan.value?.realisasi != null,
  ),
)

function lapStatusFor(recordId: number | string, tw: LaporanTriwulan) {
  const y = Number(tahun.value)
  return getLevelLaporan('kegiatan', recordId, y, tw)?.status ?? null
}

function twAccessFor(ind: IndicatorModel, tw: LaporanTriwulan) {
  void integrationRev.value
  void tahun.value
  return twAccess(tw, lapStatusFor(ind.recordId, tw))
}

function twCellClass(ind: IndicatorModel, tw: LaporanTriwulan) {
  const a = twAccessFor(ind, tw)
  if (!a.canOpen) return 'uk-td-tw--locked'
  if (a.phase === 'dibuka') return 'uk-td-tw--live'
  return 'uk-td-tw--archive'
}

const formAccess = computed(() => {
  if (!activeInd.value || !selectedTw.value) return null
  return twAccessFor(activeInd.value, selectedTw.value)
})

const formAccessHint = computed(() => formAccess.value?.hint ?? '')

const canEditForm = computed(() => formAccess.value?.canEdit === true)

const tahunBerikut = computed(() => Number(tahun.value) + 1)

const capaianFormDisplay = computed(() => {
  if (!activeInd.value) return '—'
  const num = parsePemantauanOptionalInput(activeForm.value.realisasi)
  const pct = computeCapaianPct(activeInd.value.targetPkNum, num)
  return pct != null ? `${pct}%` : '—'
})

const rencanaAksiTahunDepan = computed(() => {
  const ind = activeInd.value
  if (!ind?.indikatorKinerjaId) return [] as string[]
  const yNext = tahunBerikut.value
  const u = unitName.value.toLowerCase()
  const titles: string[] = []
  const seen = new Set<string>()
  for (const row of parseRencanaAksiApiList(raApiRaw.value ?? [])) {
    if (rencanaAksiIndikatorKinerjaId(row) !== ind.indikatorKinerjaId) continue
    const rowUnit = String(row.unit_kerja ?? row.unitKerjaNama ?? '').toLowerCase()
    if (u && rowUnit && !rowUnit.includes(u) && !u.includes(rowUnit)) continue
    const tahunRow = Number(row.tahun ?? row.year ?? yNext)
    if (tahunRow !== yNext) continue
    const t = rencanaAksiTitle(row).trim()
    if (!t || seen.has(t)) continue
    seen.add(t)
    titles.push(t)
  }
  return titles
})

function aktivitasDisplay(uraian: string): string {
  return uraian
    .replace(/\s*\(\s*ACC\s*\)\s*/gi, ' ')
    .replace(/\s+ACC\s*$/i, '')
    .replace(/\s+/g, ' ')
    .trim()
}

const usulanPeringatan = computed((): string[] => {
  if (!activeInd.value || selectedTw.value !== 'IV') return []
  void activeForm.value.usulanTargetTahunDepan
  void activeForm.value.realisasi
  const ind = activeInd.value
  const out: string[] = []
  const capNum = parsePemantauanOptionalInput(activeForm.value.realisasi)
  const usulNum = parsePemantauanOptionalInput(activeForm.value.usulanTargetTahunDepan)
  const rs = ind.targetRenstraTahunDepanNum
  if (usulNum != null && rs != null && usulNum !== rs) {
    const d = usulNum - rs
    const sign = d > 0 ? '+' : ''
    out.push(`Usulan beda ${sign}${d.toFixed(2)} dari Renstra ${tahunBerikut.value} (${rs}).`)
  }
  if (usulNum != null && capNum != null && rs != null) {
    const mundur = (rs >= ind.targetPkNum && usulNum < capNum) || (rs < ind.targetPkNum && usulNum > capNum)
    if (mundur) out.push(`Usulan tidak selaras dengan capaian ${tahun.value} (${capNum}).`)
  }
  if (!rencanaAksiTahunDepan.value.length) {
    out.push(`Belum ada rencana aksi ${tahunBerikut.value}.`)
  }
  return out
})

function openPanel(rowKey: string) {
  selectedRowKey.value = rowKey
  selectedTw.value = null
}

function closePanel() {
  selectedRowKey.value = null
  selectedTw.value = null
}

function openForm(tw: LaporanTriwulan) {
  const ind = activeInd.value
  if (!ind) return
  const acc = twAccessFor(ind, tw)
  if (!acc.canOpen) {
    toast.info('Triwulan tertutup', acc.hint || 'Belum dibuka verifikator.')
    return
  }
  selectedTw.value = tw
  syncActiveForm()
}

function closeForm() {
  selectedTw.value = null
}

function persist(ind: IndicatorModel, status: 'draft' | 'proposed') {
  if (!selectedTw.value) return false
  if (!twAccessFor(ind, selectedTw.value).canEdit) {
    toast.info('Tidak dapat mengubah', formAccessHint.value || 'Triwulan hanya baca.')
    return false
  }
  const tw = selectedTw.value
  const f = forms[formStorageKey(ind.rowKey, tw)]!
  const y = Number(tahun.value)
  const pk = getLevelPkUsulan('kegiatan', ind.recordId, y)
  if (!pk?.targetDisetujui) return false

  const realisasi = parsePemantauanOptionalInput(f.realisasi)
  const analisisRows = f.analisisCapaianKinerja.map((s) => s.trim())
  const usulanNum = parsePemantauanOptionalInput(f.usulanTargetTahunDepan)

  if (status === 'proposed') {
    if (realisasi == null) {
      toast.error('Capaian', 'Isi capaian indikator (angka).')
      return false
    }
    if (!f.linkReferensi.trim()) {
      toast.error('Kertas kerja', 'Isi kertas kerja / link referensi.')
      return false
    }
    if (tw === 'IV') {
      if (analisisRows.some((s) => !s)) {
        toast.error('Analisis', 'Lengkapi 7 poin analisis capaian kinerja.')
        return false
      }
      if (usulanNum == null) {
        toast.error('Usulan target', `Isi usulan target tahun ${y + 1}.`)
        return false
      }
      if (!f.usulanTargetAlasan.trim()) {
        toast.error('Usulan target', 'Isi alasan usulan target tahun berikutnya.')
        return false
      }
    } else if (
      f.analisaPencapaian.trim().length < 5 ||
      f.analisaPermasalahan.trim().length < 5 ||
      f.rencanaTindakLanjut.trim().length < 5
    ) {
      toast.error('Analisa', 'Lengkapi analisa pencapaian, permasalahan, dan tindak lanjut.')
      return false
    }
  }

  const analisaLegacy =
    tw === 'IV'
      ? analisisRows
          .map((text, i) => `${i + 1}. ${analisisTw4Labels[i]}\n${text}`)
          .concat(
            `8. ${usulanTargetLabel}\nUsulan ${y + 1}: ${usulanNum ?? '—'}\n${f.usulanTargetAlasan.trim()}`,
          )
          .join('\n\n')
      : [f.analisaPencapaian, f.analisaPermasalahan, f.rencanaTindakLanjut]
          .map((s) => s.trim())
          .filter(Boolean)
          .join('\n\n')

  const existing = getLevelLaporan('kegiatan', ind.recordId, y, tw)

  saveLevelLaporan({
    level: 'kegiatan',
    recordId: ind.recordId,
    rowKey: ind.rowKey,
    tahun: y,
    triwulan: tw,
    unitKerja: unitName.value || 'Unit Kerja',
    targetPkDisetujui: pk.targetDisetujui,
    realisasi,
    linkReferensi: f.linkReferensi.trim(),
    analisa: analisaLegacy,
    analisaPencapaian: tw === 'IV' ? '' : f.analisaPencapaian.trim(),
    analisaPermasalahan: tw === 'IV' ? '' : f.analisaPermasalahan.trim(),
    rencanaTindakLanjut: tw === 'IV' ? '' : f.rencanaTindakLanjut.trim(),
    analisisCapaianKinerja: tw === 'IV' ? analisisRows : undefined,
    usulanTargetTahunDepan: tw === 'IV' ? usulanNum : undefined,
    usulanTargetAlasan: tw === 'IV' ? f.usulanTargetAlasan.trim() : undefined,
    capaianAksi: f.capaianAksi.map((l) => ({ ...l, capaian: l.capaian.trim() })),
    status,
    catatanVerifikator: existing?.catatanVerifikator,
    updatedAt: new Date().toISOString(),
  })
  integrationRev.value++
  return true
}

function saveDraft(ind: IndicatorModel) {
  if (persist(ind, 'draft')) toast.success('Draft', 'Laporan triwulan tersimpan.')
}

function kirimLaporan(ind: IndicatorModel) {
  if (persist(ind, 'proposed')) {
    toast.success('Diajukan', 'Laporan menunggu verifikator.')
  }
}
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
.uk-hero-main {
  min-width: 0;
  flex: 1;
}
.uk-title {
  margin: 0;
  font-size: 1.375rem;
  font-weight: 800;
  color: var(--sv-brand-900, #0e3359);
}
.uk-hero-meta {
  margin: 0.35rem 0 0;
  font-size: 0.8125rem;
  color: #64748b;
}
.uk-hero-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}
.uk-tw-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.35rem 0.65rem;
  border-radius: 999px;
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--sv-brand-800, #1d5691);
  background: #fff;
  border: 1px solid var(--sv-brand-200, #a8c9e0);
}
.uk-panel {
  background: #fff;
  border: 1px solid #e2e5ec;
  border-radius: 10px;
  padding: 1rem 1.1rem;
}
.uk-panel--table {
  padding: 0;
  overflow: hidden;
}
.uk-panel--table .uk-panel-head {
  padding: 0.85rem 1.1rem;
  border-bottom: 1px solid #e2e5ec;
}
.uk-panel--table .uk-table-wrap {
  margin-top: 0;
}
.uk-panel-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.65rem;
}
.uk-panel-title {
  margin: 0;
  font-size: 0.9375rem;
  font-weight: 800;
  color: #0f172a;
}
.uk-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 0.75rem;
  margin: 0;
  padding: 0;
  list-style: none;
}
.uk-legend-item {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  font-size: 0.6875rem;
  font-weight: 600;
  color: #64748b;
}
.uk-legend-item--live {
  color: var(--sv-brand-700, #2457d6);
}
.uk-legend-lock {
  display: inline-flex;
  color: #d97706;
}
.uk-legend-bar {
  display: inline-block;
  width: 1.75rem;
  height: 4px;
  border-radius: 4px;
  background: #e2e5ec;
  overflow: hidden;
}
.uk-legend-bar i {
  display: block;
  width: 55%;
  height: 100%;
  background: var(--sv-brand-600, #2457d6);
  border-radius: 4px;
}
.uk-table-wrap {
  overflow-x: auto;
}
.uk-main-table {
  width: 100%;
  min-width: 720px;
  border-collapse: collapse;
  font-size: 0.8125rem;
}
.uk-th,
.uk-td-ind,
.uk-td-num,
.uk-td-act {
  border-bottom: 1px solid #e2e8f0;
  padding: 0.55rem 0.45rem;
  text-align: left;
  vertical-align: top;
}
.uk-main-table thead tr {
  background: #f8fafc;
}
.uk-th {
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: none;
  color: #6b7385;
  background: transparent;
  border-bottom: 1px solid #e2e5ec;
  padding-top: 0.65rem;
  padding-bottom: 0.65rem;
}
.uk-th-tw--live {
  color: var(--sv-brand-700, #2457d6);
  background: color-mix(in srgb, var(--sv-brand-600, #2457d6) 8%, #f8fafc);
}
.uk-th-kode {
  width: 5.5rem;
}
.uk-th-ind {
  min-width: 12rem;
}
.uk-th-num {
  text-align: right;
  white-space: nowrap;
}
.uk-td-num {
  text-align: right;
  font-variant-numeric: tabular-nums;
}
.uk-th-tw,
.uk-td-tw {
  text-align: center;
  vertical-align: middle;
  min-width: 4.75rem;
}
.uk-td-tw {
  border-bottom: 1px solid #e2e5ec;
  padding: 0.5rem 0.35rem;
}
.uk-td-tw--locked {
  background: #f6f7f9;
}
.uk-td-tw--archive {
  background: #fafbfc;
}
.uk-td-tw--live {
  background: color-mix(in srgb, var(--sv-brand-600, #2457d6) 6%, #fff);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--sv-brand-600, #2457d6) 14%, transparent);
}
.uk-tw-lock-cell {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 2.25rem;
  color: #d97706;
}
.uk-tw-val {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.2rem;
  min-width: 3.25rem;
  margin: 0 auto;
}
.uk-tw-num {
  font-size: 0.875rem;
  font-weight: 700;
  color: #1d2330;
  line-height: 1.2;
}
.uk-td-tw--archive .uk-tw-num {
  color: #475569;
  font-weight: 600;
}
.uk-tw-num--empty {
  font-weight: 600;
  color: #9aa1b0;
}
.uk-tr-sas td {
  padding: 0.6rem 0.75rem;
  border-bottom: 1px solid #dbeafe;
  background: linear-gradient(90deg, #eff6ff 0%, #f8fafc 100%);
}
.uk-sas-row {
  display: flex;
  align-items: flex-start;
  gap: 0.55rem;
}
.uk-sas-icon {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 1.75rem;
  height: 1.75rem;
  border-radius: 0.45rem;
  color: var(--sv-brand-700, #2457d6);
  background: #fff;
  border: 1px solid #bfdbfe;
}
.uk-sas-body {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem 0.5rem;
  min-width: 0;
}
.uk-sas-title {
  font-size: 0.8125rem;
  font-weight: 700;
  color: #0f172a;
  line-height: 1.35;
}
.uk-sk-pill {
  display: inline-block;
  font-size: 0.6875rem;
  font-weight: 800;
  color: #1e40af;
  background: #dbeafe;
  padding: 0.15rem 0.45rem;
  border-radius: 0.35rem;
}
.uk-layer-tag {
  display: inline-block;
  font-size: 0.5625rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  padding: 0.12rem 0.35rem;
  border-radius: 0.25rem;
}
.uk-layer-tag--sk {
  color: #1e40af;
  background: #bfdbfe;
}
.uk-layer-tag--ik {
  color: #0e7490;
  background: #cffafe;
}
.uk-tr-ind td {
  background: #fff;
}
.uk-tr-ind .uk-td-ind {
  border-left: 3px solid #e0f2fe;
  padding-left: 0.65rem;
}
.uk-ik-pill {
  display: inline-block;
  padding: 0.12rem 0.45rem;
  border-radius: 0.35rem;
  background: #e0f2fe;
  font-size: 0.6875rem;
  font-weight: 800;
  color: #0c4a6e;
  font-variant-numeric: tabular-nums;
}
.uk-ik-pill--lg {
  margin-right: 0.35rem;
  vertical-align: middle;
}
.uk-ind-name {
  margin: 0;
  font-size: 0.8125rem;
  font-weight: 600;
  color: #0f172a;
  line-height: 1.4;
}
.uk-td-kode {
  vertical-align: top;
}
.uk-form-note {
  margin: 0 0 1rem;
  padding: 0.55rem 0.75rem;
  border-radius: 0.5rem;
  border: 1px solid #e2e8f0;
  background: #f8fafc;
  font-size: 0.8125rem;
  color: #475569;
}
.uk-form-note--warn {
  border-color: #fecaca;
  background: #fef2f2;
  color: #991b1b;
}
.uk-block {
  margin: 1rem 0 0;
  padding-top: 0.25rem;
}
.uk-block-title {
  margin: 0 0 0.65rem;
  font-size: 0.875rem;
  font-weight: 800;
  color: #0f172a;
}
.uk-stack {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}
.uk-label--plain {
  text-transform: none;
  font-size: 0.8125rem;
  font-weight: 600;
  color: #334155;
  line-height: 1.35;
}
.uk-akt-cell {
  font-size: 0.8125rem;
  line-height: 1.35;
  color: #334155;
  max-width: 16rem;
}
.uk-ra-w-no {
  width: 2.25rem;
}
.uk-ra-empty {
  text-align: center;
  color: #94a3b8;
  font-size: 0.8125rem;
  padding: 0.75rem;
}
.uk-analisis-tahunan {
  margin-top: 1.25rem;
  padding-top: 1rem;
  border-top: 1px solid #e2e8f0;
}
.uk-analisis-list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
}
.uk-analisis-item {
  display: grid;
  grid-template-columns: 1.75rem 1fr;
  gap: 0.5rem 0.65rem;
  align-items: start;
}
.uk-analisis-n {
  font-weight: 800;
  color: var(--sv-brand-700, #2457d6);
  font-size: 0.875rem;
  padding-top: 0.15rem;
}
.uk-usulan-grid {
  display: grid;
  grid-template-columns: minmax(0, 10rem) 1fr;
  gap: 0.65rem 0.85rem;
  margin-top: 0.35rem;
}
@media (max-width: 640px) {
  .uk-usulan-grid {
    grid-template-columns: 1fr;
  }
}
.uk-ref-warn {
  margin: 0.45rem 0 0;
  font-size: 0.75rem;
  color: #b45309;
  line-height: 1.35;
}
.uk-readonly-foot {
  margin: 1rem 0 0;
  font-size: 0.8125rem;
  color: #64748b;
  font-style: italic;
}
.uk-tw-card:disabled,
.uk-tw-card--locked {
  background: #f6f7f9;
  border-color: #e2e5ec;
  color: #9aa1b0;
  cursor: not-allowed;
}
.uk-tw-card--locked b {
  color: #9aa1b0;
}
.uk-tw-lock-line {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  color: #d97706;
  font-weight: 600;
}
.uk-tw-card--live:not(:disabled) {
  border-color: var(--sv-brand-600, #2457d6);
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--sv-brand-600, #2457d6) 28%, transparent);
}
.uk-tw-card--archive:not(:disabled) {
  background: #fafbfc;
}
.uk-badge--current {
  background: #dbeafe;
  color: #1d4ed8;
}
.uk-pb-track {
  display: block;
  height: 4px;
  width: 100%;
  max-width: 3.25rem;
  background: #e2e5ec;
  border-radius: 4px;
  overflow: hidden;
}
.uk-pb {
  display: block;
  height: 100%;
  min-width: 0;
  background: var(--sv-brand-600, #2457d6);
  border-radius: 4px;
}
.uk-td-tw--archive .uk-pb {
  opacity: 0.75;
}
.uk-flow {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem 0.35rem;
  margin-bottom: 0.85rem;
  font-size: 0.75rem;
}
.uk-flow-link {
  border: none;
  background: none;
  padding: 0.2rem 0.35rem;
  border-radius: 0.35rem;
  font: inherit;
  font-weight: 600;
  color: var(--sv-brand-700, #2663a3);
  cursor: pointer;
}
.uk-flow-link:hover {
  background: #eff6ff;
}
.uk-flow-sep {
  color: #cbd5e1;
  flex-shrink: 0;
}
.uk-flow-here {
  font-weight: 800;
  color: #0f172a;
  padding: 0.2rem 0.35rem;
}
.uk-context {
  margin-bottom: 1rem;
  padding: 0.85rem 1rem;
  border-radius: 0.65rem;
  border: 1px solid #e2e8f0;
  background: #f8fafc;
}
.uk-context-line {
  margin: 0 0 0.5rem;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.8125rem;
}
.uk-context-line--tight {
  margin-bottom: 0.35rem;
  color: #475569;
}
.uk-context-muted {
  color: #64748b;
}
.uk-context-ik {
  margin: 0 0 0.65rem;
  font-size: 1rem;
  font-weight: 800;
  line-height: 1.35;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
}
.uk-targets {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem 1.25rem;
  margin: 0;
}
.uk-targets div {
  display: flex;
  align-items: baseline;
  gap: 0.35rem;
}
.uk-targets dt {
  margin: 0;
  font-size: 0.6875rem;
  font-weight: 700;
  text-transform: uppercase;
  color: #94a3b8;
}
.uk-targets dd {
  margin: 0;
  font-size: 0.875rem;
  font-weight: 800;
  color: #0f172a;
  font-variant-numeric: tabular-nums;
}
.uk-form-head {
  margin-bottom: 0.75rem;
}
.uk-form-head-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}
.uk-btn-laporan {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.3rem;
  padding: 0.38rem 0.65rem;
  font-size: 0.6875rem;
  font-weight: 800;
  color: #fff;
  background: var(--sv-brand-700, #2663a3);
  border: 1px solid var(--sv-brand-700, #2663a3);
  border-radius: 0.45rem;
  cursor: pointer;
  white-space: nowrap;
}
.uk-btn-laporan:hover {
  filter: brightness(1.05);
}
.uk-form-title {
  margin: 0;
  font-size: 1.05rem;
  font-weight: 800;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}
.uk-form-meta {
  margin: 0.35rem 0 1rem;
  font-size: 0.8125rem;
  color: #64748b;
}
.uk-tw-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 0.65rem;
}
.uk-tw-card {
  border: 1px solid #e2e8f0;
  border-radius: 0.65rem;
  padding: 0.75rem;
  text-align: left;
  background: #fff;
  cursor: pointer;
}
.uk-tw-card:hover {
  border-color: var(--sv-brand-600, #2663a3);
}
.uk-tw-cap {
  display: block;
  font-size: 0.75rem;
  color: #64748b;
  margin: 0.35rem 0;
}
.uk-badge {
  display: inline-block;
  font-size: 0.625rem;
  font-weight: 800;
  text-transform: uppercase;
  padding: 0.15rem 0.45rem;
  border-radius: 999px;
}
.uk-badge--draft,
.uk-badge--empty {
  background: #f1f5f9;
  color: #475569;
}
.uk-badge--proposed {
  background: #dbeafe;
  color: #1d4ed8;
}
.uk-badge--approved {
  background: #dcfce7;
  color: #166534;
}
.uk-badge--rejected {
  background: #fee2e2;
  color: #991b1b;
}
.uk-badge--inline {
  text-transform: none;
  font-size: 0.6875rem;
}
.uk-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.85rem 1rem;
}
@media (max-width: 640px) {
  .uk-grid {
    grid-template-columns: 1fr;
  }
}
.uk-field--wide {
  grid-column: 1 / -1;
}
.uk-label {
  display: block;
  font-size: 0.6875rem;
  font-weight: 700;
  text-transform: uppercase;
  color: #64748b;
  margin-bottom: 0.25rem;
}
.uk-field-hint {
  margin: 0.25rem 0 0;
  font-size: 0.6875rem;
  color: #94a3b8;
}
.req {
  color: #dc2626;
}
.uk-read {
  font-weight: 700;
  padding: 0.5rem 0.65rem;
  background: #f8fafc;
  border-radius: 0.5rem;
  border: 1px solid #e2e8f0;
}
.uk-input {
  width: 100%;
  border: 1px solid #cbd5e1;
  border-radius: 0.5rem;
  padding: 0.5rem 0.65rem;
  font-size: 0.875rem;
}
.uk-input--sm {
  font-size: 0.8125rem;
}
.uk-ra {
  margin-top: 1rem;
  border-top: 1px solid #e2e8f0;
  padding-top: 1rem;
}
.uk-ra-title {
  font-weight: 800;
  margin: 0;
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
.uk-foot {
  display: flex;
  gap: 0.65rem;
  margin-top: 1.25rem;
  flex-wrap: wrap;
}
.uk-btn {
  padding: 0.55rem 1.1rem;
  border-radius: 0.65rem;
  font-size: 0.8125rem;
  font-weight: 800;
  border: 1px solid transparent;
  cursor: pointer;
}
.uk-btn--sm {
  padding: 0.35rem 0.75rem;
  font-size: 0.75rem;
}
.uk-btn--ghost {
  border-color: #cbd5e1;
  background: #fff;
}
.uk-btn--primary {
  background: var(--sv-brand-700, #2663a3);
  color: #fff;
}
.uk-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.uk-empty {
  text-align: center;
  padding: 3rem 1rem;
  color: #64748b;
  background: #fff;
  border-radius: 1rem;
  border: 1px dashed #cbd5e1;
}
</style>