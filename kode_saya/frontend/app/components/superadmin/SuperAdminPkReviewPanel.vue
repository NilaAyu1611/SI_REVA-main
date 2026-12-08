<template>
  <aside class="sa-review">
    <div class="sa-review-head">
      <h2 class="sa-review-title">{{ hasUsulan ? 'Kelola usulan PK' : 'Tambah usulan PK manual' }}</h2>
      <p class="sa-review-sub">{{ row.unitLabel }} · {{ row.sasaranKode }}</p>
      <p class="sa-review-id">Indikator ID: {{ indikatorId ?? '—' }}</p>
      <button type="button" class="sa-close" aria-label="Tutup" @click="$emit('close')">×</button>
    </div>

    <div class="sa-review-body">
      <p class="sa-ind">{{ row.indikatorLabel }}</p>
      <p v-if="!hasUsulan" class="sa-hint sa-hint--add">
        Unit belum mengirim — simpan di sini atas nama unit yang dipilih (bantuan manual / kendala input).
      </p>
      <p v-else-if="unitUsulanActive" class="sa-hint sa-hint--warn">
        Sudah ada usulan untuk unit ini ({{ existingStatusLabel }}). Perubahan disimpan ke database yang sama — tampil juga di layar unit & antrian verifikator.
      </p>

      <div class="sa-readonly">
        <span class="field-label">Target Renstra {{ tahun }}</span>
        <p class="sa-read-val">{{ row.targetDisplay }}</p>
      </div>

      <p v-if="saranPemantauanDisplay" class="sa-hint">
        Saran dari pemantauan tahun {{ acuanYear }}: <strong>{{ saranPemantauanDisplay }}</strong>
        (unit bisa mengisi sendiri saat belum ada usulan).
      </p>

      <label class="field-label">Baseline usulan PK (opsional, default 0)</label>
      <input
        v-model="form.baseline"
        type="text"
        inputmode="decimal"
        class="field-input"
        autocomplete="off"
        placeholder="Isi manual jika unit mengajukan 0 / belum lengkap"
        @input="touchForm"
        @keydown="touchForm"
      />
      <p class="sa-hint">
        Satu sumber dengan layar unit di perencanaan. Setelah disimpan, verifikator yang menyetujui (audit lewat riwayat PK).
      </p>

      <template v-if="adminBaselineFilled">
        <label class="field-label">Link kertas kerja baseline <span class="req">*</span></label>
        <input
          v-model="form.baselineLinkReferensi"
          type="text"
          inputmode="url"
          class="field-input"
          autocomplete="off"
          placeholder="https://…"
          @input="touchForm"
        />
        <label class="field-label" :for="`sa-bl-alasan-${panelDraftKey}`">
          Alasan perubahan baseline <span class="req">*</span>
        </label>
        <textarea
          :id="`sa-bl-alasan-${panelDraftKey}`"
          v-model="form.baselineAlasan"
          class="field-input field-textarea"
          rows="3"
          autocomplete="off"
          placeholder="Contoh: Koreksi sesuai berita acara verifikasi internal unit, minimal 10 karakter."
          @input="touchForm"
        />
        <p class="sa-hint">
          Wajib untuk audit saat Super Admin mengubah baseline usulan. Tercatat di log baseline (minimal 10 karakter).
        </p>
      </template>

      <label class="field-label">Usulan PK</label>
      <input
        v-model="form.targetUsulan"
        type="text"
        inputmode="decimal"
        class="field-input"
        autocomplete="off"
        @input="touchForm"
        @keydown="touchForm"
        @paste="touchForm"
      />

      <label class="field-label">Target disetujui (opsional)</label>
      <input
        v-model="form.targetDisetujui"
        type="text"
        inputmode="decimal"
        class="field-input"
        autocomplete="off"
        @input="touchForm"
      />

      <label class="field-label">Unit kerja (pengampu)</label>
      <select
        v-model.number="pickedUnitKerjaId"
        class="field-input"
        :disabled="rowPengampuUnitId != null"
      >
        <option :value="null" disabled>Pilih unit…</option>
        <option v-for="u in unitOptions" :key="u.id" :value="u.id">{{ u.nama }}</option>
      </select>
      <p v-if="rowPengampuUnitId != null" class="sa-hint">
        Unit mengikuti pengampu indikator di master — usulan tersimpan untuk unit ini dan tampil di layar unit yang sama.
      </p>

      <label class="field-label">Link kertas kerja usulan PK</label>
      <input
        v-model="form.linkReferensi"
        type="text"
        inputmode="url"
        class="field-input"
        autocomplete="off"
        placeholder="https://…"
        @input="touchForm"
      />

      <label class="field-label">Status usulan</label>
      <select v-model="form.status" class="field-input" @change="touchForm">
        <option value="draft">Draft (belum ke verifikator)</option>
        <option value="proposed">Diusulkan (antrian verifikator)</option>
        <option value="approved">Disetujui (langkah verifikator)</option>
        <option value="rejected">Ditolak</option>
      </select>
      <p class="sa-hint sa-hint--status">
        Hak utama pengusul tetap di unit. Bantuan manual umumnya «Diusulkan» agar verifikator yang menyetujui.
      </p>

      <div class="sa-actions">
        <p v-if="!canPersist" class="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-2 py-1.5">
          Unit/indikator belum lengkap — pastikan baris punya unit kerja yang terdaftar.
        </p>
        <button type="button" class="sa-btn sa-btn--primary" :disabled="acting || !canPersist" @click="save">
          {{ acting ? 'Menyimpan…' : hasUsulan ? 'Simpan perubahan' : 'Tambah usulan' }}
        </button>
        <button
          v-if="hasUsulan"
          type="button"
          class="sa-btn sa-btn--danger"
          :disabled="acting"
          @click="remove"
        >
          Hapus
        </button>
      </div>

      <KegiatanPkUsulanRiwayat
        v-if="showUsulanHistory"
        class="sa-history"
        :indikator-kinerja-id="indikatorId"
        :pk-usulan-id="pkUsulanId"
        :unit-kerja-id="unitKerjaId"
        :tahun="Number(tahun)"
        :refresh-token="historyRefresh"
        audience="unit"
      />
    </div>
  </aside>

  <MasterConfirmDialog
    v-model:open="confirm.dlg.open"
    :eyebrow="confirm.dlg.eyebrow"
    :title="confirm.dlg.title"
    :message="confirm.dlg.message"
    :hint="confirm.dlg.hint"
    :confirm-text="confirm.dlg.confirmText"
    :cancel-text="confirm.dlg.cancelText"
    :variant="confirm.dlg.variant"
    :loading="confirm.dlg.loading"
    @confirm="confirm.onConfirm"
    @cancel="confirm.onCancel"
  />
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import MasterConfirmDialog from '@/components/UI/MasterConfirmDialog.vue'
import { useMasterConfirm } from '@/composables/useMasterConfirm'
import { baselineFormFilled, pkBaselineReferensiUrl } from '@/utils/perencanaanPkBaselineForm'
import KegiatanPkUsulanRiwayat from '@/components/kinerja/KegiatanPkUsulanRiwayat.vue'
import type { VerifikatorPreviewUnitRow } from '@/utils/verifikatorLevelPreviewRows'
import {
  getLevelPkUsulan,
  levelPkStatusLabel,
  removeLevelPkUsulan,
  saveLevelPkUsulan,
} from '@/utils/kinerjaIntegrationStore'
import { pkUsulanStoreRecordId } from '@/utils/kinerjaPkRecordId'
import type { PkUsulanStatus } from '@/utils/kinerjaTargetDisplay'
import {
  apiAdminSaveKegiatanPk,
  apiDeleteKegiatanPk,
  apiListKegiatanPk,
  kegiatanPkApiMessage,
  mapApiRowToLevelRecord as mapKegiatanApiRowToLevelRecord,
  resolveKegiatanIndikatorIdForApi,
  type KegiatanPkUsulanApiRow,
} from '@/utils/kegiatanPkUsulanApi'
import {
  apiAdminSaveProgramPk,
  apiDeleteProgramPk,
  apiListProgramPk,
  mapApiRowToLevelRecord as mapProgramApiRowToLevelRecord,
  programPkApiMessage,
  resolveProgramIndikatorIdForApi,
  type ProgramPkUsulanApiRow,
} from '@/utils/programPkUsulanApi'
import { resolveUnitKerjaIdFromLabel, type UnitKerjaRow } from '@/utils/sasaranUnitFilter'
import { useToast } from '#imports'

const props = defineProps<{
  level: 'program' | 'kegiatan'
  row: VerifikatorPreviewUnitRow
  tahun: string
}>()

export type SuperAdminPkSavedPayload = {
  level: 'program' | 'kegiatan'
  apiRow: ProgramPkUsulanApiRow | KegiatanPkUsulanApiRow
}

const emit = defineEmits<{
  close: []
  saved: [payload?: SuperAdminPkSavedPayload]
  deleted: []
}>()

const toast = useToast()
const confirm = useMasterConfirm()
const route = useRoute()
const acuanYear = computed(() => {
  const y = Number(props.tahun)
  return Number.isFinite(y) ? y - 1 : '—'
})
const baselineEffectiveDisplay = computed(() => {
  const b = String(props.row.baselineDisplay ?? '').trim()
  if (!b || b === '—' || b === '[baseline]') return '0'
  return b
})
const saranPemantauanDisplay = computed(() => {
  const r = props.row
  if (r.baselineSumber === 'usulan_pk' || r.baselineIsManual) return ''
  if (r.baselineFromPemantauan || r.baselineSumber === 'capaian_tahun_sebelumnya') {
    return baselineEffectiveDisplay.value
  }
  return ''
})
const acting = ref(false)

const levelLabel = computed(() => {
  switch (props.level) {
    case 'program':
      return 'Sasaran Program'
    case 'kegiatan':
      return 'Sasaran Kegiatan'
    default:
      return 'Perencanaan'
  }
})
const historyRefresh = ref(0)
/** Cegah sync dari tabel/cache menimpa isian yang sedang diketik user. */
const formDirty = ref(false)

type PkReviewFormState = {
  baseline: string
  baselineLinkReferensi: string
  baselineAlasan: string
  targetUsulan: string
  targetDisetujui: string
  linkReferensi: string
  status: string
}

const formDrafts = new Map<string, PkReviewFormState>()
let activePanelKey = ''

const form = ref<PkReviewFormState>({
  baseline: '',
  baselineLinkReferensi: '',
  baselineAlasan: '',
  targetUsulan: '',
  targetDisetujui: '',
  linkReferensi: '',
  status: 'draft',
})

const adminBaselineFilled = computed(() => baselineFormFilled(form.value.baseline))

const { data: unitDirectory } = useFetch<UnitKerjaRow[]>('/api/unit-kerja', {
  lazy: true,
  default: () => [],
})

const pickedUnitKerjaId = ref<number | null>(null)

const unitOptions = computed(() =>
  [...(unitDirectory.value ?? [])]
    .filter((u) => u.id != null && Number(u.id) > 0 && String(u.nama ?? '').trim())
    .map((u) => ({ id: Number(u.id), nama: String(u.nama).trim() }))
    .sort((a, b) => a.nama.localeCompare(b.nama, 'id')),
)

const indikatorId = computed(() =>
  props.level === 'program'
    ? resolveProgramIndikatorIdForApi(props.row.recordId, null)
    : resolveKegiatanIndikatorIdForApi(props.row.recordId, props.row.indikatorKinerjaId ?? null),
)

const pkUsulanId = computed((): number | null => {
  if (props.row.pkUsulanId != null && props.row.pkUsulanId > 0) return props.row.pkUsulanId
  if (typeof props.row.recordId === 'string' && props.row.recordId.startsWith('pk-')) {
    const n = Number(props.row.recordId.slice(3))
    return Number.isFinite(n) && n > 0 ? n : null
  }
  return null
})

const sasaranParentId = computed(() => {
  const id = Number(props.row.sasaranRecordId ?? 0)
  return Number.isFinite(id) && id > 0 ? id : null
})

const storeRecordId = computed(() =>
  pkUsulanStoreRecordId(props.level, props.row.recordId, unitKerjaId.value),
)

const stored = computed(() => {
  const y = Number(props.tahun)
  if (!Number.isFinite(y)) return null
  const scoped = getLevelPkUsulan(props.level, storeRecordId.value, y)
  if (scoped) return scoped
  return getLevelPkUsulan(props.level, props.row.recordId, y)
})

const effectiveStatus = computed((): PkUsulanStatus | null => {
  const s = stored.value?.status ?? props.row.pkStatus
  if (!s || s === 'empty') return null
  return s
})

const hasUsulan = computed(() => effectiveStatus.value != null)

const unitUsulanActive = computed(
  () => hasUsulan.value && effectiveStatus.value !== 'empty',
)

const existingStatusLabel = computed(() =>
  effectiveStatus.value ? levelPkStatusLabel(effectiveStatus.value) : '',
)

const resolvedUnitKerjaId = computed(() => {
  const uk = props.row.unitKerjaId
  if (uk != null && Number.isFinite(Number(uk)) && Number(uk) > 0) return Number(uk)
  return resolveUnitKerjaIdFromLabel(props.row.unitLabel, unitDirectory.value ?? [])
})

const rowPengampuUnitId = computed(() => {
  const uk = props.row.unitKerjaId
  return uk != null && Number.isFinite(Number(uk)) && Number(uk) > 0 ? Number(uk) : null
})

const unitKerjaId = computed(() => {
  if (rowPengampuUnitId.value != null) return rowPengampuUnitId.value
  const manual = pickedUnitKerjaId.value
  if (manual != null && Number.isFinite(manual) && manual > 0) return manual
  return resolvedUnitKerjaId.value
})

const canPersist = computed(
  () => indikatorId.value != null && unitKerjaId.value != null && sasaranParentId.value != null,
)

const showUsulanHistory = computed(
  () =>
    !formDirty.value
    && unitKerjaId.value != null
    && (indikatorId.value != null || pkUsulanId.value != null)
    && (hasUsulan.value || historyRefresh.value > 0),
)

function panelDraftKey(): string {
  return `${props.row.rowKey}::${String(props.tahun)}`
}

function touchForm() {
  formDirty.value = true
  formDrafts.set(panelDraftKey(), { ...form.value })
}

function parseOptionalNumber(raw: string | number | null | undefined): number | null {
  if (raw == null) return null
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null
  const s = String(raw).trim()
  if (!s) return null
  const n = Number(s.replace(',', '.'))
  return Number.isFinite(n) ? n : null
}

function applyFormFromApiRow(row: ProgramPkUsulanApiRow | KegiatanPkUsulanApiRow) {
  const n = (v: unknown) => (v == null || v === '' ? '' : String(v))
  form.value = {
    baseline: n(row.baselineNilai),
    baselineLinkReferensi: pkBaselineReferensiUrl(row),
    baselineAlasan: '',
    targetUsulan: n(row.targetUsulan),
    targetDisetujui: n(row.targetDisetujui),
    linkReferensi: String(row.linkReferensi ?? ''),
    status: String(row.status ?? form.value.status),
  }
  formDirty.value = false
  formDrafts.delete(panelDraftKey())
}

function syncFormFromRow(force = false) {
  if (!force && (acting.value || formDirty.value)) return
  const u = stored.value
  /** Hanya nilai baseline yang tersimpan di record usulan PK — bukan baseline ter-resolve di tabel. */
  const baseline =
    u?.baselineNilai != null && u.baselineNilai !== ''
      ? String(u.baselineNilai)
      : ''
  form.value = {
    baseline,
    baselineLinkReferensi:
      pkBaselineReferensiUrl(u) || pkBaselineReferensiUrl(props.row),
    baselineAlasan: '',
    targetUsulan:
      u?.targetUsulan != null
        ? String(u.targetUsulan)
        : props.row.usulanDisplay &&
            props.row.usulanDisplay !== '—' &&
            props.row.usulanDisplay.trim() !== ''
          ? String(props.row.usulanDisplay)
          : '',
    targetDisetujui: u?.targetDisetujui != null ? String(u.targetDisetujui) : '',
    linkReferensi: String(u?.linkReferensi ?? props.row.linkReferensi ?? ''),
    status: String(
      u?.status ?? props.row.pkStatus ?? (effectiveStatus.value ? effectiveStatus.value : 'proposed'),
    ),
  }
}

async function refreshUsulanFromApi() {
  const y = Number(props.tahun)
  const uk = unitKerjaId.value
  const ind = indikatorId.value
  if (!Number.isFinite(y) || uk == null || ind == null) return
  try {
    if (props.level === 'kegiatan') {
      const rows = await apiListKegiatanPk({ tahun: y, unitKerjaId: uk })
      const hit = rows.find((r) => Number(r.indikatorKinerjaId ?? r.indikatorId ?? 0) === ind)
        ?? rows.find((r) => pkUsulanId.value != null && Number(r.pkUsulanId ?? r.id) === pkUsulanId.value)
      if (hit) {
        saveLevelPkUsulan(mapKegiatanApiRowToLevelRecord(hit))
        if (!formDirty.value) applyFormFromApiRow(hit)
      }
      return
    }
    const rows = await apiListProgramPk({ tahun: y, unitKerjaId: uk })
    const hit = rows.find((r) => Number(r.indikatorProgramId ?? r.indikatorId ?? 0) === ind)
    if (hit) {
      saveLevelPkUsulan(mapProgramApiRowToLevelRecord(hit))
      if (!formDirty.value) applyFormFromApiRow(hit)
    }
  } catch {
    /* tampilkan cache jika API gagal */
  }
}

function openPanelForRow() {
  const k = panelDraftKey()
  if (k === activePanelKey) return
  activePanelKey = k
  pickedUnitKerjaId.value = rowPengampuUnitId.value ?? resolvedUnitKerjaId.value
  const draft = formDrafts.get(k)
  if (draft) {
    form.value = { ...draft }
    formDirty.value = true
    return
  }
  formDirty.value = false
  syncFormFromRow(true)
  void refreshUsulanFromApi()
}

watch(
  () => [props.row.rowKey, props.tahun] as const,
  () => {
    openPanelForRow()
  },
  { immediate: true },
)

watch(resolvedUnitKerjaId, (id) => {
  if (pickedUnitKerjaId.value == null && id != null) pickedUnitKerjaId.value = id
})

function statusLabelForConfirm(status: PkUsulanStatus | null): string {
  if (!status) return 'belum ada'
  return levelPkStatusLabel(status)
}

async function resolveProgramDeletePayload(tahun: number): Promise<{
  indikatorProgramId: number
  unitKerjaId: number
  pkUsulanId?: number
} | null> {
  const ind = indikatorId.value
  const uk = unitKerjaId.value
  if (ind == null || uk == null) return null
  let rows = await apiListProgramPk({ tahun, unitKerjaId: uk })
  let hit = rows.find((r) => Number(r.indikatorProgramId ?? r.indikatorId ?? 0) === ind)
  if (!hit) {
    rows = await apiListProgramPk({ tahun })
    hit = rows.find((r) => Number(r.indikatorProgramId ?? r.indikatorId ?? 0) === ind)
  }
  if (hit) {
    const dbUk = Number(hit.unitKerjaId ?? uk)
    const dbInd = Number(hit.indikatorProgramId ?? hit.indikatorId ?? ind)
    const pkId = Number(hit.pkUsulanId ?? hit.id ?? 0)
    return {
      indikatorProgramId: dbInd,
      unitKerjaId: dbUk,
      ...(pkId > 0 ? { pkUsulanId: pkId } : {}),
    }
  }
  return { indikatorProgramId: ind, unitKerjaId: uk }
}

function clearLocalPkCache(tahun: number) {
  removeLevelPkUsulan(props.level, storeRecordId.value, tahun)
  if (storeRecordId.value !== props.row.recordId) {
    removeLevelPkUsulan(props.level, props.row.recordId, tahun)
  }
}

async function save() {
  if (!canPersist.value || indikatorId.value == null || unitKerjaId.value == null || sasaranParentId.value == null) {
    toast.error(
      'Data tidak lengkap',
      'Indikator, unit kerja, atau sasaran induk tidak valid. Muat ulang halaman jika unit tidak dikenali.',
    )
    return
  }
  const prior = effectiveStatus.value
  if (prior && prior !== 'empty') {
    const ok = await confirm.ask({
      eyebrow: 'Perhatian',
      title: 'Ganti usulan yang sudah ada?',
      message: `Unit ini sudah punya usulan PK (status: ${statusLabelForConfirm(prior)}). Perubahan akan tampil sama di layar unit dan antrian verifikator.`,
      hint: 'Hak utama pengusul tetap di unit. Super Admin hanya membantu jika unit berkendala.',
      confirmText: 'Ya, simpan perubahan',
      variant: 'primary',
    })
    if (!ok) return
  }
  const targetUsulanNum = parseOptionalNumber(form.value.targetUsulan)
  const baselineNum = parseOptionalNumber(form.value.baseline)
  if (
    (form.value.status === 'proposed' || form.value.status === 'approved') &&
    targetUsulanNum == null
  ) {
    toast.error('Validasi', 'Isi kolom Usulan PK (angka) sebelum status Diusulkan/Disetujui.')
    return
  }
  if (
    (form.value.status === 'proposed' || form.value.status === 'approved') &&
    baselineFormFilled(form.value.baseline) &&
    !form.value.baselineLinkReferensi.trim()
  ) {
    toast.error('Validasi', 'Isi link kertas kerja baseline.')
    return
  }
  if (adminBaselineFilled.value) {
    const blUrl = form.value.baselineLinkReferensi.trim()
    if (blUrl && !/^https:\/\/.+/i.test(blUrl)) {
      toast.error('Validasi', 'Link baseline harus diawali https://')
      return
    }
    const alasan = form.value.baselineAlasan.trim()
    if (alasan.length < 10) {
      toast.error(
        'Validasi',
        'Isi «Alasan perubahan baseline» (di bawah link baseline), minimal 10 karakter.',
      )
      return
    }
  }
  if (form.value.status === 'proposed' && !form.value.linkReferensi.trim()) {
    toast.error('Validasi', 'Isi link usulan PK sebelum mengajukan ke verifikator.')
    return
  }
  if (form.value.status === 'approved' && !hasUsulan.value) {
    const ok = await confirm.ask({
      eyebrow: 'Alur verifikasi',
      title: 'Setujui tanpa verifikator?',
      message:
        'Status «Disetujui» melewati tahap verifikator. Untuk alur normal, pilih «Diusulkan» agar verifikator yang memutuskan.',
      hint: 'Pilih Batal lalu ubah status ke Diusulkan jika ingin antrian verifikator.',
      confirmText: 'Tetap simpan Disetujui',
      variant: 'primary',
    })
    if (!ok) return
  }
  acting.value = true
  const draftForm = { ...form.value }
  try {
    const y = Number(props.tahun)
    const baselineNum = parseOptionalNumber(form.value.baseline)
    const payload = {
      baselineNilai: baselineNum,
      baselineTahun: baselineNum != null ? y - 1 : null,
      baselineReferensiUrl: form.value.baselineLinkReferensi.trim(),
      baselineLinkReferensi: form.value.baselineLinkReferensi.trim(),
      baselineAlasan: form.value.baselineAlasan.trim(),
      targetUsulan: parseOptionalNumber(form.value.targetUsulan),
      targetDisetujui: parseOptionalNumber(form.value.targetDisetujui),
      linkReferensi: form.value.linkReferensi.trim(),
      status: form.value.status,
    }
    if (props.level === 'program') {
      const row = await apiAdminSaveProgramPk({
        indikatorProgramId: indikatorId.value,
        ...(sasaranParentId.value != null ? { spId: sasaranParentId.value } : {}),
        unitKerjaId: unitKerjaId.value,
        tahun: y,
        ...payload,
      })
      const mapped = mapProgramApiRowToLevelRecord(row)
      saveLevelPkUsulan(mapped)
      historyRefresh.value++
      toast.success('Tersimpan', hasUsulan.value ? 'Usulan diperbarui.' : 'Usulan ditambahkan atas nama unit.')
      emit('saved', { level: 'program', apiRow: row })
      applyFormFromApiRow(row)
      return
    }
    const row = await apiAdminSaveKegiatanPk({
      indikatorKinerjaId: indikatorId.value,
      ...(sasaranParentId.value != null ? { skId: sasaranParentId.value } : {}),
      unitKerjaId: unitKerjaId.value,
      tahun: y,
      ...payload,
    })
    saveLevelPkUsulan(mapKegiatanApiRowToLevelRecord(row))
    historyRefresh.value++
    toast.success('Tersimpan', hasUsulan.value ? 'Usulan diperbarui.' : 'Usulan ditambahkan atas nama unit.')
    emit('saved', { level: 'kegiatan', apiRow: row })
    applyFormFromApiRow(row)
  } catch (e) {
    form.value = draftForm
    const msg = props.level === 'program' ? programPkApiMessage(e) : kegiatanPkApiMessage(e)
    toast.error('Gagal simpan', msg)
  } finally {
    acting.value = false
  }
}

async function remove() {
  if (unitKerjaId.value == null) return
  const ok = await confirm.ask({
    eyebrow: 'Hapus data',
    title: 'Hapus usulan Target PK?',
    message: `${props.row.indikatorKode} · ${props.row.indikatorLabel}`,
    hint: `${levelLabel.value} · ${props.row.unitLabel} · tahun ${props.tahun}. Usulan dihapus dari database; unit bisa mengisi ulang jika input dibuka.`,
    confirmText: 'Ya, hapus usulan',
    variant: 'danger',
  })
  if (!ok) return
  acting.value = true
  try {
    const y = Number(props.tahun)
    if (props.level === 'program') {
      if (indikatorId.value == null) {
        toast.error('Gagal hapus', 'ID indikator tidak dikenali.')
        return
      }
      const del = await resolveProgramDeletePayload(y)
      if (!del) {
        toast.error('Gagal hapus', 'Data indikator / unit tidak valid.')
        return
      }
      const existsInDb = (await apiListProgramPk({ tahun: y })).some(
        (r) =>
          Number(r.indikatorProgramId ?? r.indikatorId ?? 0) === del.indikatorProgramId &&
          Number(r.unitKerjaId ?? 0) === del.unitKerjaId,
      )
      if (!existsInDb) {
        clearLocalPkCache(y)
        historyRefresh.value++
        toast.info(
          'Dibersihkan',
          'Tidak ada usulan di database untuk indikator ini — status lokal (cache) yang tadi tampil sudah dihapus.',
        )
        emit('deleted')
        emit('close')
        return
      }
      await apiDeleteProgramPk({
        indikatorProgramId: del.indikatorProgramId,
        unitKerjaId: del.unitKerjaId,
        tahun: y,
      })
    } else {
      if (indikatorId.value == null && (pkUsulanId.value == null || pkUsulanId.value <= 0)) {
        toast.error('Gagal hapus', 'ID indikator tidak dikenali.')
        return
      }
      await apiDeleteKegiatanPk({
        ...(indikatorId.value != null ? { indikatorKinerjaId: indikatorId.value } : {}),
        ...(indikatorId.value == null && pkUsulanId.value != null
          ? { pkUsulanId: pkUsulanId.value }
          : {}),
        unitKerjaId: unitKerjaId.value,
        tahun: y,
      })
    }
    clearLocalPkCache(y)
    historyRefresh.value++
    toast.success('Dihapus', 'Usulan PK dihapus.')
    emit('deleted')
    emit('close')
  } catch (e) {
    const msg = props.level === 'program' ? programPkApiMessage(e) : kegiatanPkApiMessage(e)
    toast.error('Gagal hapus', msg)
  } finally {
    acting.value = false
  }
}
</script>

<style scoped>
.sa-review {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 0.625rem;
  position: sticky;
  top: 1rem;
}
.sa-review-head {
  position: relative;
  padding: 1rem;
  border-bottom: 1px solid #e2e8f0;
  background: linear-gradient(135deg, #eff6ff 0%, #f8fafc 100%);
}
.sa-review-title {
  margin: 0;
  font-size: 0.9375rem;
  font-weight: 800;
  color: #0f172a;
}
.sa-review-sub {
  margin: 0.25rem 0 0;
  font-size: 0.75rem;
  color: #64748b;
}
.sa-review-id {
  margin: 0.15rem 0 0;
  font-size: 0.6875rem;
  font-family: ui-monospace, monospace;
  color: #94a3b8;
}
.sa-close {
  position: absolute;
  top: 0.5rem;
  right: 0.5rem;
  border: none;
  background: none;
  font-size: 1.25rem;
  cursor: pointer;
  color: #94a3b8;
}
.sa-review-body {
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  max-height: calc(100vh - 6rem);
  overflow-y: auto;
}
.sa-ind {
  margin: 0;
  font-size: 0.8125rem;
  font-weight: 600;
  color: #334155;
}
.sa-hint {
  margin: 0 0 0.5rem;
  font-size: 0.6875rem;
  color: #64748b;
  line-height: 1.4;
}
.sa-link {
  color: #1d4ed8;
  font-weight: 700;
  text-decoration: none;
}
.sa-link:hover {
  text-decoration: underline;
}
.sa-hint--add {
  color: #1e40af;
  background: #eff6ff;
  border: 1px solid #bfdbfe;
  border-radius: 0.375rem;
  padding: 0.35rem 0.5rem;
}
.sa-hint--warn {
  color: #92400e;
  background: #fffbeb;
  border: 1px solid #fde68a;
  border-radius: 0.375rem;
  padding: 0.35rem 0.5rem;
}
.sa-hint--status {
  margin-top: 0.15rem;
  font-size: 0.625rem;
}
.sa-readonly {
  margin-bottom: 0.35rem;
}
.sa-readonly--baseline {
  margin-bottom: 0.65rem;
  padding: 0.5rem 0.55rem;
  border-radius: 0.4rem;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
}
.sa-bl-tag {
  display: inline-block;
  margin-left: 0.35rem;
  font-size: 0.5625rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  vertical-align: middle;
}
.sa-bl-tag--manual {
  color: #7c3aed;
}
.sa-bl-tag--pm {
  color: #0d9488;
}
.sa-read-val {
  margin: 0;
  font-weight: 700;
  color: #0f172a;
  font-size: 0.875rem;
}
.field-label {
  display: block;
  font-size: 0.6875rem;
  font-weight: 600;
  text-transform: uppercase;
  color: #94a3b8;
  margin-top: 0.35rem;
}
.field-input {
  width: 100%;
  padding: 0.5rem 0.65rem;
  font-size: 0.8125rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
}
.field-textarea {
  resize: vertical;
  min-height: 4.5rem;
  line-height: 1.4;
}
.req {
  color: #b91c1c;
}
.sa-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 0.75rem;
}
.sa-btn {
  font-size: 0.8125rem;
  font-weight: 700;
  padding: 0.5rem 0.85rem;
  border-radius: 0.5rem;
  border: 1px solid #e2e8f0;
  cursor: pointer;
  background: #fff;
}
.sa-btn--primary {
  background: #2663a3;
  color: #fff;
  border-color: #2663a3;
  flex: 1;
}
.sa-btn--danger {
  color: #b91c1c;
  border-color: #fecaca;
}
.sa-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
.sa-history :deep(.pk-history) {
  max-height: 200px;
  margin-top: 0.75rem;
  padding: 0.65rem;
}
.sa-history :deep(.pk-history-sub) {
  display: none;
}
</style>
