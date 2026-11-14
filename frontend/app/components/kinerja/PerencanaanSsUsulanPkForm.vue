<template>
  <form class="usulan-form space-y-6" @submit.prevent="onSubmit('proposed')">
    <div class="form-banner" role="note">
      <p class="form-banner-title">{{ bannerTitle }}</p>
      <p class="form-banner-text">{{ bannerText }}</p>
    </div>

    <div class="panel">
      <div class="panel-head">Referensi master (baca saja)</div>
      <div class="panel-body grid gap-4 md:grid-cols-2">
        <div class="field md:col-span-2">
          <label class="field-label">Sasaran strategis</label>
          <select
            v-model="form.ssId"
            class="field-input"
            :disabled="lockSsInd || readOnly"
            required
            @change="onSsChange"
          >
            <option :value="null" disabled>Pilih sasaran…</option>
            <option v-for="s in sasaranOptions" :key="s.ssId" :value="s.ssId">
              [{{ s.kode }}] {{ s.sasaranText }}
            </option>
          </select>
        </div>
        <div class="field md:col-span-2">
          <label class="field-label">Indikator kinerja</label>
          <select
            v-model="form.indId"
            class="field-input"
            :disabled="!form.ssId || lockSsInd || readOnly"
            required
            @change="syncContextFromSelection"
          >
            <option :value="null" disabled>Pilih indikator…</option>
            <option v-for="opt in indikatorOptions" :key="opt.indId" :value="opt.indId">
              {{ opt.kodeIk }} — {{ opt.nama }}
            </option>
          </select>
        </div>
        <div class="ref-card">
          <span class="ref-label">Baseline (acuan)</span>
          <KinerjaTargetMetric
            variant="baseline"
            :display-value="baselineUi.displayValue"
            :unit-label="baselineUi.unitLabel"
            :hint="baselineUi.hint"
            :empty="baselineUi.empty"
          />
        </div>
        <div class="ref-card">
          <span class="ref-label">Target Renstra {{ tahun }}</span>
          <KinerjaTargetMetric
            variant="renstra"
            :display-value="renstraUi.displayValue"
            :unit-label="renstraUi.unitLabel"
            :empty="renstraUi.empty"
          />
        </div>
      </div>
    </div>

    <div class="panel">
      <div class="panel-head">Usulan Target PK · {{ tahun }}</div>
      <div class="panel-body space-y-4">
        <div v-if="existingPk" class="status-row">
          <span class="status-pill" :class="statusClass">{{ statusLabel }}</span>
        </div>
        <div class="field max-w-xs">
          <label class="field-label">Nilai usulan <span v-if="!readOnly" class="req">*</span></label>
          <div class="target-input-row">
            <input
              v-model="form.targetUsulan"
              type="number"
              step="any"
              min="0"
              class="field-input font-semibold tabular-nums"
              :disabled="readOnly || !canEditUsulan"
              :required="!readOnly && canEditUsulan"
              placeholder="0"
            />
            <span class="unit-tag">{{ unitLabel }}</span>
          </div>
          <p v-if="!canEditUsulan && existingPk" class="field-hint">
            Usulan tidak dapat diubah pada status ini. Hubungi verifikator jika perlu revisi.
          </p>
        </div>
      </div>
    </div>

    <div v-if="access.canVerifyPk && existingPk?.status === 'proposed'" class="panel panel-verify">
      <div class="panel-head">Verifikasi (super admin / verifikator)</div>
      <div class="panel-body flex flex-wrap gap-2">
        <button type="button" class="btn-approve" :disabled="submitting" @click="onVerify('approve')">
          Setujui
        </button>
        <button type="button" class="btn-reject" :disabled="submitting" @click="onVerify('reject')">
          Tolak
        </button>
      </div>
    </div>

    <div class="form-actions">
      <button type="button" class="btn-secondary" @click="emit('cancel')">Batal</button>
      <template v-if="!readOnly && canEditUsulan">
        <button type="button" class="btn-secondary" :disabled="submitting" @click="onSubmit('draft')">
          Simpan draft
        </button>
        <button type="submit" class="btn-primary" :disabled="submitting">
          {{ submitting ? 'Menyimpan…' : 'Kirim usulan' }}
        </button>
      </template>
      <NuxtLink
        v-if="access.canManageMasterSs"
        :to="masterSsLink"
        class="btn-link-master"
      >
        Kelola master SS
      </NuxtLink>
    </div>
  </form>
</template>

<script setup lang="ts">
import { computed, ref, watch, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import KinerjaTargetMetric from '@/components/kinerja/KinerjaTargetMetric.vue'
import { usePerencanaanSsAccess, pkUsulanEditable } from '~/composables/usePerencanaanSsAccess'
import { usePerencanaanSsBaseline } from '~/composables/usePerencanaanSsBaseline'
import { usePerencanaanSsPkTargets } from '~/composables/usePerencanaanSsPkTargets'
import { listRegisteredMasterSs, normalizeFlatSasaranList } from '@/utils/sasaranStrategisApi'
import {
  displaySsIndikatorKode,
} from '@/utils/renstraIndikatorKode'
import {
  formatBaselineMetric,
  formatRenstraTargetMetric,
  perencanaanPkStatusUi,
  unitLabelForKind,
} from '@/utils/kinerjaTargetDisplay'
import { normalizeSatuanPresentaseNilai } from '@/utils/indikatorSatuan'
import { useAuthUser } from '~/composables/useAuthUser'

const props = withDefaults(
  defineProps<{
    mode: 'create' | 'edit'
    tahun: string
    initialSsId?: number | null
    initialIndId?: number | null
    /** Paksa baca saja (mis. pimpinan). */
    forceReadOnly?: boolean
  }>(),
  {
    initialSsId: null,
    initialIndId: null,
    forceReadOnly: false,
  },
)

const emit = defineEmits<{
  cancel: []
  saved: []
  verify: [action: 'approve' | 'reject']
}>()

const route = useRoute()
const { access } = usePerencanaanSsAccess()
const { authUser } = useAuthUser()
const submitting = ref(false)

const tahunRef = computed(() => props.tahun)
const { baselineByIndikatorId } = usePerencanaanSsBaseline(tahunRef)
const { pkByIndikatorId, submitPkUsulan, approvePkUsulan, rejectPkUsulan } =
  usePerencanaanSsPkTargets(tahunRef)

const { data: masterRaw } = useFetch('/api/sasaran-strategis', { default: () => [] })

const form = ref({
  ssId: null as number | null,
  indId: null as number | null,
  targetUsulan: '' as string | number,
})

const lockSsInd = computed(() => props.mode === 'edit' && props.initialIndId != null)

const readOnly = computed(
  () =>
    props.forceReadOnly
    || access.value.isReadOnlyPlanning
    || !access.value.canSubmitPkUsulan,
)

const sasaranOptions = computed(() =>
  listRegisteredMasterSs(normalizeFlatSasaranList(masterRaw.value)),
)

const flatRows = computed(() => normalizeFlatSasaranList(masterRaw.value))

const indikatorOptions = computed(() => {
  if (!form.value.ssId) return []
  const ssId = form.value.ssId
  const byInd = new Map<number, { indId: number; nama: string; kodeIk: string; satuanKind: ReturnType<typeof normalizeSatuanPresentaseNilai> }>()
  let kodeSs = 'SS.01'
  for (const row of flatRows.value) {
    if (Number(row.ssId) !== ssId) continue
    kodeSs = String(row.kodeSs ?? row.kode ?? kodeSs)
    const indRaw = row.indikatorId ?? String(row.id ?? '').split('-')[1]
    const indId = Number(indRaw)
    if (!Number.isFinite(indId) || indId <= 0) continue
    if (byInd.has(indId)) continue
    const satuanKind = normalizeSatuanPresentaseNilai(
      String(row.indikatorNama ?? ''),
      String(row.indikatorSatuan ?? ''),
    )
    const urut = byInd.size + 1
    byInd.set(indId, {
      indId,
      nama: String(row.indikatorNama ?? ''),
      kodeIk: displaySsIndikatorKode(kodeSs, String(row.indikatorKode ?? ''), urut),
      satuanKind,
    })
  }
  return [...byInd.values()]
})

const selectedRow = computed(() => {
  if (!form.value.indId) return null
  return flatRows.value.find((r) => Number(r.indikatorId ?? String(r.id).split('-')[1]) === form.value.indId)
})

const satuanKind = computed(() => {
  const opt = indikatorOptions.value.find((o) => o.indId === form.value.indId)
  if (opt) return opt.satuanKind
  if (selectedRow.value) {
    return normalizeSatuanPresentaseNilai(
      String(selectedRow.value.indikatorNama ?? ''),
      String(selectedRow.value.indikatorSatuan ?? ''),
    )
  }
  return 'NILAI' as const
})

const unitLabel = computed(() => unitLabelForKind(satuanKind.value))

const renstraUi = computed(() => {
  if (!selectedRow.value) {
    return formatRenstraTargetMetric(null, satuanKind.value)
  }
  const targets = selectedRow.value.targets as { tahun?: number; target?: number }[] | undefined
  const t = targets?.find((x) => Number(x.tahun) === Number(props.tahun))
  const raw = t?.target != null ? Number(t.target) : null
  return formatRenstraTargetMetric(raw, satuanKind.value)
})

const baselineUi = computed(() => {
  const indId = form.value.indId
  if (!indId) return formatBaselineMetric(null, satuanKind.value)
  const fromApi = baselineByIndikatorId.value.get(indId)
  const row = selectedRow.value
  const merged = fromApi ?? (row?.baseline != null
    ? { indikatorStrategisId: indId, nilai: Number(row.baseline), tahunAcuan: row.baselineTahun as number | undefined }
    : null)
  return formatBaselineMetric(merged, satuanKind.value)
})

const existingPk = computed(() =>
  form.value.indId ? pkByIndikatorId.value.get(form.value.indId) ?? null : null,
)

const canEditUsulan = computed(() => {
  if (readOnly.value || !access.value.canSubmitPkUsulan) return false
  return pkUsulanEditable(existingPk.value?.status)
})

const statusLabel = computed(() =>
  perencanaanPkStatusUi(existingPk.value).label,
)

const statusClass = computed(() => {
  const tone = perencanaanPkStatusUi(existingPk.value).tone
  return {
    'st-neutral': tone === 'neutral',
    'st-draft': tone === 'draft',
    'st-proposed': tone === 'proposed',
    'st-approved': tone === 'approved',
    'st-rejected': tone === 'rejected',
  }
})

const bannerTitle = computed(() => {
  if (access.value.canVerifyPk && readOnly.value) return 'Tinjau usulan Target PK'
  if (access.value.canSubmitPkUsulan) return 'Form usulan Target PK'
  return 'Perencanaan sasaran strategis'
})

const bannerText = computed(() => {
  if (access.value.canSubmitPkUsulan) {
    return 'Isi usulan berdasarkan baseline dan Target Renstra. Setelah dikirim, verifikator menyetujui agar nilai masuk database PK.'
  }
  if (access.value.canVerifyPk) {
    return 'Setujui atau tolak usulan unit. Target Renstra dan baseline tidak diubah di halaman ini.'
  }
  return 'Tampilan informasi perencanaan.'
})

const masterSsLink = computed(
  () => `/${route.params.slug}/master-sasaran-strategis`,
)

function onSsChange() {
  if (!lockSsInd.value) form.value.indId = null
  syncContextFromSelection()
}

function syncContextFromSelection() {
  const pk = existingPk.value
  if (pk?.targetUsulan != null && canEditUsulan.value) {
    form.value.targetUsulan = pk.targetUsulan
  } else if (pk?.targetDisetujui != null && pk.status === 'approved') {
    form.value.targetUsulan = pk.targetDisetujui
  }
}

watch(existingPk, () => syncContextFromSelection())

onMounted(() => {
  if (props.initialSsId) form.value.ssId = props.initialSsId
  if (props.initialIndId) form.value.indId = props.initialIndId
  syncContextFromSelection()
})

async function onVerify(action: 'approve' | 'reject') {
  if (!form.value.indId) return
  const pk = pkByIndikatorId.value.get(form.value.indId)
  const unitKerjaId = pk?.unitKerjaId
  if (unitKerjaId == null || unitKerjaId <= 0) {
    alert('unitKerjaId tidak ditemukan — muat ulang data usulan PK.')
    return
  }
  submitting.value = true
  try {
    const y = Number(props.tahun)
    if (action === 'approve') await approvePkUsulan(form.value.indId, y, unitKerjaId)
    else {
      const catatan = window.prompt('Catatan penolakan (wajib):')
      if (!catatan?.trim()) {
        alert('Catatan wajib saat menolak.')
        return
      }
      await rejectPkUsulan(form.value.indId, y, catatan.trim(), unitKerjaId)
    }
    emit('saved')
  } catch (e: unknown) {
    alert(e instanceof Error ? e.message : 'Gagal memverifikasi usulan.')
  } finally {
    submitting.value = false
  }
}

async function onSubmit(kind: 'draft' | 'proposed') {
  if (!form.value.ssId || !form.value.indId) return
  const val = Number(form.value.targetUsulan)
  if (!Number.isFinite(val) && kind === 'proposed') return

  submitting.value = true
  try {
    await submitPkUsulan({
      indikatorStrategisId: form.value.indId,
      sasaranStrategisId: form.value.ssId,
      tahun: Number(props.tahun),
      targetUsulan: Number.isFinite(val) ? val : 0,
      status: kind,
      unitKerja: String(authUser.value?.unit_kerja ?? '').trim() || undefined,
    })
    emit('saved')
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Gagal menyimpan usulan.'
    alert(msg)
  } finally {
    submitting.value = false
  }
}

defineExpose({ form, existingPk })
</script>

<style scoped>
.form-banner {
  padding: 0.75rem 1rem;
  border-radius: 0.5rem;
  border: 1px solid #e2e8f0;
  background: #f8fafc;
}

.form-banner-title {
  margin: 0;
  font-size: 0.8125rem;
  font-weight: 700;
  color: #0f172a;
}

.form-banner-text {
  margin: 0.35rem 0 0;
  font-size: 0.75rem;
  color: #64748b;
  line-height: 1.5;
}

.panel {
  border: 1px solid #e2e8f0;
  border-radius: 0.625rem;
  background: #fff;
  overflow: hidden;
}

.panel-head {
  padding: 0.65rem 1rem;
  font-size: 0.6875rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #475569;
  background: #f1f5f9;
  border-bottom: 1px solid #e2e8f0;
}

.panel-verify .panel-head {
  background: #fffbeb;
  color: #92400e;
}

.panel-body {
  padding: 1rem;
}

.field-label {
  display: block;
  font-size: 0.75rem;
  font-weight: 600;
  color: #475569;
  margin-bottom: 0.35rem;
}

.req {
  color: #dc2626;
}

.field-input {
  width: 100%;
  padding: 0.55rem 0.75rem;
  font-size: 0.8125rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
}

.field-input:disabled {
  background: #f8fafc;
  color: #64748b;
}

.field-hint {
  margin: 0.35rem 0 0;
  font-size: 0.6875rem;
  color: #94a3b8;
}

.ref-card {
  padding: 0.75rem;
  border: 1px dashed #e2e8f0;
  border-radius: 0.5rem;
  text-align: center;
}

.ref-label {
  display: block;
  font-size: 0.625rem;
  font-weight: 600;
  text-transform: uppercase;
  color: #94a3b8;
  margin-bottom: 0.35rem;
}

.target-input-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.unit-tag {
  font-size: 0.6875rem;
  font-weight: 700;
  color: #64748b;
  text-transform: uppercase;
}

.status-row {
  margin-bottom: 0.5rem;
}

.status-pill {
  display: inline-block;
  font-size: 0.6875rem;
  font-weight: 600;
  padding: 0.2rem 0.55rem;
  border-radius: 999px;
}

.st-neutral {
  background: #f1f5f9;
  color: #64748b;
}
.st-draft {
  background: #f8fafc;
  color: #475569;
  border: 1px solid #e2e8f0;
}
.st-proposed {
  background: #fffbeb;
  color: #b45309;
}
.st-approved {
  background: #ecfdf5;
  color: #047857;
}
.st-rejected {
  background: #fef2f2;
  color: #b91c1c;
}

.form-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  justify-content: flex-end;
  align-items: center;
}

.btn-primary,
.btn-secondary,
.btn-approve,
.btn-reject {
  font-size: 0.8125rem;
  font-weight: 600;
  padding: 0.55rem 1rem;
  border-radius: 0.5rem;
  border: 1px solid transparent;
  cursor: pointer;
}

.btn-primary {
  background: var(--sv-brand-700, #2663a3);
  color: #fff;
}

.btn-secondary {
  background: #fff;
  border-color: #e2e8f0;
  color: #475569;
}

.btn-approve {
  background: #ecfdf5;
  color: #047857;
  border-color: #a7f3d0;
}

.btn-reject {
  background: #fef2f2;
  color: #b91c1c;
  border-color: #fecaca;
}

.btn-link-master {
  margin-left: auto;
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--sv-brand-700, #2663a3);
  text-decoration: underline;
}
</style>
