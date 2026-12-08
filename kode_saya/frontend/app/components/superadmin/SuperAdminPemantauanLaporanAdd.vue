<template>
  <div class="pm-add">
    <header class="pm-add-hero">
      <NuxtLink :to="listPath" class="pm-add-back">
        <IconArrowLeft :size="16" aria-hidden="true" />
        Kembali ke ringkasan
      </NuxtLink>
      <p class="pm-add-eyebrow">Pemantauan · {{ levelLabel }}</p>
      <h1>Input laporan triwulan</h1>
      <p class="pm-add-intro">
        Isi laporan atas nama unit (form sama dengan pengisian unit): capaian indikator, analisa per triwulan,
        aktivitas rencana aksi dari perencanaan, dan blok analisis khusus Triwulan IV.
      </p>
    </header>

    <UiAlert variant="info" title="Input Super Admin">
      <p class="pm-add-notice">
        Pilih unit yang memiliki target PK disetujui pada level {{ levelShort }}. Rencana aksi yang sudah
        diverifikasi muncul otomatis — Anda hanya mengisi realisasi aktivitas per triwulan.
      </p>
    </UiAlert>

    <template v-if="!showForm">
      <section class="pm-add-card">
        <div class="pm-add-card-header">
          <span class="pm-add-step">01</span>
          <div>
            <h2>Konteks laporan</h2>
            <p>Tahun, triwulan, unit, sasaran, dan indikator.</p>
          </div>
        </div>
        <div class="pm-add-card-body">
          <div class="pm-add-grid">
            <label class="pm-add-field">
              <span>Tahun</span>
              <select v-model.number="year">
                <option v-for="y in years" :key="y" :value="y">{{ y }}</option>
              </select>
            </label>
            <label class="pm-add-field">
              <span>Triwulan</span>
              <select v-model="triwulan">
                <option v-for="tw in twOrder" :key="tw" :value="tw">{{ twLabel[tw] }}</option>
              </select>
            </label>
          </div>
          <p v-if="loadError" role="alert" class="pm-add-error">{{ loadError }}</p>
          <p v-else-if="loading" class="pm-add-hint" role="status">Memuat indikator dengan PK disetujui…</p>
          <template v-else>
            <label class="pm-add-field">
              <span>Unit kerja</span>
              <select v-model.number="unitId">
                <option :value="0">Pilih unit kerja</option>
                <option v-for="u in units" :key="u.id" :value="u.id">{{ u.label }}</option>
              </select>
            </label>
            <label class="pm-add-field">
              <span>Sasaran</span>
              <select v-model.number="sasaranId" :disabled="!unitId">
                <option :value="0">Pilih sasaran</option>
                <option v-for="s in sasaran" :key="s.id" :value="s.id">{{ s.label }}</option>
              </select>
            </label>
            <label class="pm-add-field">
              <span>Indikator</span>
              <select v-model.number="indicatorId" :disabled="!sasaranId">
                <option :value="0">Pilih indikator</option>
                <option v-for="i in indicators" :key="i.indicatorId" :value="i.indicatorId">{{ i.indicatorLabel }}</option>
              </select>
            </label>
            <p v-if="!options.length && !loading" class="pm-add-warn">
              Belum ada PK disetujui untuk {{ levelShort }} pada tahun {{ year }}.
            </p>
          </template>
          <div v-if="selected" class="pm-add-summary">
            <div><span>Unit</span><strong>{{ selected.unitLabel }}</strong></div>
            <div><span>Target PK</span><strong>{{ selected.target }}</strong></div>
            <div><span>Triwulan</span><strong>{{ twLabel[triwulan] }}</strong></div>
          </div>
          <p v-if="duplicateHint" class="pm-add-warn">{{ duplicateHint }}</p>
        </div>
        <footer class="pm-add-foot">
          <button
            type="button"
            class="pm-add-btn pm-add-btn--primary"
            :disabled="!canContinue"
            @click="beginForm"
          >
            Lanjut isi laporan
          </button>
        </footer>
      </section>
    </template>

    <section v-else class="pm-add-form-wrap">
      <UnitPemantauanKegiatanWorkbench
        :level="level"
        :delegate-unit-kerja-id="unitId"
        :delegate-unit-label="selected?.unitLabel ?? ''"
        embedded-admin
        super-admin-actor
        :initial-tahun="year"
        :initial-indicator-id="indicatorId"
        :initial-triwulan="triwulan"
        @wizard-back="showForm = false"
        @submitted="onSubmitted"
      />
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { IconArrowLeft } from '@tabler/icons-vue'
import { useRoute, useRouter } from 'vue-router'
import UiAlert from '@/components/UI/UiAlert.vue'
import UnitPemantauanKegiatanWorkbench from '@/components/unit/UnitPemantauanKegiatanWorkbench.vue'
import { getRenstraDefaultYear, RENSTRA_YEARS } from '@/utils/masterSasaranDisplay'
import { extractApiErrorMessage } from '@/utils/apiErrorMessage'
import type { UnitPemantauanLevel } from '@/utils/unitPemantauanLevelConfig'
import { UNIT_PEMANTAUAN_LEVEL } from '@/utils/unitPemantauanLevelConfig'
import {
  getLevelLaporanForUnit,
  type LaporanTriwulan,
} from '@/utils/kinerjaIntegrationStore'
import { pkUsulanStoreRecordId } from '@/utils/kinerjaPkRecordId'
import { PEMANTAUAN_TW_LABEL, PEMANTAUAN_TW_ORDER } from '@/utils/unitPemantauanTriwulan'
import { useToast } from '#imports'

type PkOption = {
  unitId: number
  unitLabel: string
  sasaranId: number
  sasaranLabel: string
  indicatorId: number
  indicatorLabel: string
  target: string
}

const props = defineProps<{ level: UnitPemantauanLevel }>()

const route = useRoute()
const router = useRouter()
const toast = useToast()

const levelMeta = computed(() => UNIT_PEMANTAUAN_LEVEL[props.level])
const levelLabel = computed(() => levelMeta.value.title)
const levelShort = computed(() => levelMeta.value.layerTag.toUpperCase())

const listPath = computed(
  () => `/${String(route.params.slug ?? '')}/pemantauan-kinerja/sasaran-${props.level}`,
)

const years = [...RENSTRA_YEARS]
const twOrder = PEMANTAUAN_TW_ORDER
const twLabel = PEMANTAUAN_TW_LABEL

const year = ref(Number(getRenstraDefaultYear()))
const triwulan = ref<LaporanTriwulan>('I')
const unitId = ref(0)
const sasaranId = ref(0)
const indicatorId = ref(0)
const options = ref<PkOption[]>([])
const loading = ref(false)
const loadError = ref('')
const showForm = ref(false)

const endpoints: Record<UnitPemantauanLevel, string> = {
  strategis: '/api/perencanaan/strategis/pk-usulan',
  program: '/api/perencanaan/program/pk-usulan',
  kegiatan: '/api/perencanaan/kegiatan/pk-usulan',
}

let loadSequence = 0
watch([() => props.level, year], async () => {
  const seq = ++loadSequence
  unitId.value = 0
  sasaranId.value = 0
  indicatorId.value = 0
  options.value = []
  loadError.value = ''
  showForm.value = false
  loading.value = true
  try {
    const rows = await $fetch<Record<string, unknown>[]>(endpoints[props.level], {
      query: { tahun: year.value },
    })
    if (seq !== loadSequence) return
    options.value = rows.flatMap((r) => {
      const ind = Number(
        props.level === 'strategis'
          ? r.indikatorStrategisId
          : props.level === 'program'
            ? r.indikatorProgramId
            : r.indikatorKinerjaId,
      )
      const sid = Number(props.level === 'strategis' ? r.ssId : props.level === 'program' ? r.spId : r.skId)
      const uid = Number(r.unitKerjaId)
      if (r.status !== 'approved' || Number(r.tahun) !== year.value || !(ind > 0 && sid > 0 && uid > 0)) {
        return []
      }
      const sasaranCode =
        props.level === 'strategis' ? r.kodeSs : props.level === 'program' ? r.kodeSp : r.kodeSk
      const sasaranName =
        props.level === 'strategis'
          ? r.sasaranStrategisText
          : props.level === 'program'
            ? r.sasaranProgramText
            : r.sasaranKegiatanText
      const indCode = props.level === 'strategis' ? r.kodeIkss : r.kodeIku
      const indName =
        props.level === 'strategis'
          ? r.indikatorStrategis
          : props.level === 'program'
            ? r.indikatorProgram
            : r.indikatorKinerja
      return [
        {
          unitId: uid,
          unitLabel: String(r.unitKerja ?? `Unit #${uid}`),
          sasaranId: sid,
          sasaranLabel: [sasaranCode, sasaranName].filter(Boolean).join(' · ') || `Sasaran #${sid}`,
          indicatorId: ind,
          indicatorLabel: [indCode, indName].filter(Boolean).join(' · ') || `Indikator #${ind}`,
          target: String(r.targetDisetujui ?? r.targetUsulan ?? '—'),
        },
      ]
    })
  } catch (error) {
    if (seq === loadSequence) {
      loadError.value = extractApiErrorMessage(error, 'Gagal memuat data PK.')
    }
  } finally {
    if (seq === loadSequence) loading.value = false
  }
}, { immediate: true })

const unique = (values: { id: number; label: string }[]) =>
  [...new Map(values.map((v) => [v.id, v])).values()].sort((a, b) =>
    a.label.localeCompare(b.label, 'id', { numeric: true }),
  )

const units = computed(() => unique(options.value.map((o) => ({ id: o.unitId, label: o.unitLabel }))))
const sasaran = computed(() =>
  unique(options.value.filter((o) => o.unitId === unitId.value).map((o) => ({ id: o.sasaranId, label: o.sasaranLabel }))),
)
const indicators = computed(() =>
  options.value.filter((o) => o.unitId === unitId.value && o.sasaranId === sasaranId.value),
)
const selected = computed(() => indicators.value.find((o) => o.indicatorId === indicatorId.value) ?? null)

watch(unitId, () => {
  sasaranId.value = 0
  indicatorId.value = 0
})
watch(sasaranId, () => {
  indicatorId.value = 0
})

const duplicateHint = computed(() => {
  const sel = selected.value
  if (!sel || !triwulan.value) return ''
  const integration = levelMeta.value.integrationLevel
  const recordId = pkUsulanStoreRecordId(integration, sel.indicatorId, sel.unitId)
  const lap = getLevelLaporanForUnit(integration, recordId, year.value, triwulan.value, sel.unitId)
  if (!lap) return ''
  if (lap.status === 'proposed') return 'Sudah ada laporan menunggu verifikasi untuk kombinasi ini — Anda bisa melanjutkan mengubah isinya.'
  if (lap.status === 'approved') return 'Laporan triwulan ini sudah disetujui. Pengisian akan memperbarui data yang ada.'
  if (lap.realisasi != null || lap.status === 'draft') return 'Sudah ada draf tersimpan — lanjutkan untuk melengkapi atau mengajukan ulang.'
  return ''
})

const canContinue = computed(
  () => !!selected.value && !!unitId.value && !!indicatorId.value && !loading.value && !loadError.value,
)

function beginForm() {
  if (!canContinue.value) return
  showForm.value = true
}

async function onSubmitted() {
  toast.success('Laporan diajukan', 'Kembali ke ringkasan pemantauan.')
  await router.push(listPath.value)
}
</script>

<style scoped>
.pm-add {
  max-width: 62rem;
  margin: 0 auto;
  padding-bottom: 3rem;
  display: grid;
  gap: 1rem;
}
.pm-add-hero {
  padding: 1.5rem;
  border: 1px solid #d5e4f2;
  border-radius: 0.875rem;
  background: linear-gradient(120deg, #f1f7fc 0%, #fff 80%);
}
.pm-add-back {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  color: #245d96;
  font-size: 0.8125rem;
  font-weight: 600;
  text-decoration: none;
}
.pm-add-back:hover {
  text-decoration: underline;
}
.pm-add-eyebrow {
  margin: 1.25rem 0 0.35rem;
  color: #47749c;
  font-size: 0.6875rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}
.pm-add-hero h1 {
  margin: 0;
  color: #0f2743;
  font-size: 1.5rem;
  font-weight: 700;
}
.pm-add-intro,
.pm-add-notice {
  margin: 0.45rem 0 0;
  color: #475569;
  font-size: 0.875rem;
  line-height: 1.6;
}
.pm-add-notice {
  margin: 0;
  font-size: 0.8125rem;
}
.pm-add-card {
  border: 1px solid #dbe5f0;
  border-radius: 0.875rem;
  background: #fff;
  overflow: hidden;
}
.pm-add-card-header {
  display: flex;
  gap: 0.85rem;
  padding: 1.1rem 1.25rem;
  border-bottom: 1px solid #e8eef5;
  background: #f8fafc;
}
.pm-add-step {
  flex-shrink: 0;
  width: 2rem;
  height: 2rem;
  border-radius: 999px;
  background: #1e4f83;
  color: #fff;
  font-size: 0.75rem;
  font-weight: 800;
  display: grid;
  place-items: center;
}
.pm-add-card-header h2 {
  margin: 0;
  font-size: 1rem;
  font-weight: 700;
  color: #0f2743;
}
.pm-add-card-header p {
  margin: 0.2rem 0 0;
  font-size: 0.8125rem;
  color: #64748b;
}
.pm-add-card-body {
  padding: 1.25rem;
  display: grid;
  gap: 0.85rem;
}
.pm-add-grid {
  display: grid;
  gap: 0.85rem;
  grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
}
.pm-add-field {
  display: grid;
  gap: 0.35rem;
  font-size: 0.8125rem;
}
.pm-add-field span {
  font-weight: 700;
  color: #334155;
}
.pm-add-field select {
  border: 1px solid #cbd5e1;
  border-radius: 0.5rem;
  padding: 0.55rem 0.65rem;
  font-size: 0.875rem;
}
.pm-add-hint {
  font-size: 0.8125rem;
  color: #64748b;
}
.pm-add-error {
  color: #b91c1c;
  font-size: 0.8125rem;
  font-weight: 600;
}
.pm-add-warn {
  color: #b45309;
  font-size: 0.8125rem;
}
.pm-add-summary {
  display: grid;
  gap: 0.35rem;
  padding: 0.85rem;
  border-radius: 0.5rem;
  border: 1px solid #e2e8f0;
  background: #f8fafc;
  font-size: 0.8125rem;
}
.pm-add-summary div {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem 0.5rem;
}
.pm-add-summary span {
  color: #64748b;
  font-weight: 600;
}
.pm-add-foot {
  padding: 1rem 1.25rem;
  border-top: 1px solid #e8eef5;
  display: flex;
  justify-content: flex-end;
}
.pm-add-btn {
  border: 1px solid #cbd5e1;
  border-radius: 0.5rem;
  padding: 0.55rem 1rem;
  font-size: 0.875rem;
  font-weight: 700;
  cursor: pointer;
  background: #fff;
  color: #334155;
}
.pm-add-btn--primary {
  border-color: #1e4f83;
  background: #1e4f83;
  color: #fff;
}
.pm-add-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.pm-add-form-wrap {
  min-width: 0;
}
</style>