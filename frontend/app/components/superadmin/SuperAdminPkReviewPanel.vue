<template>
  <aside class="sa-review">
    <div class="sa-review-head">
      <h2 class="sa-review-title">Kelola usulan PK</h2>
      <p class="sa-review-sub">{{ row.unitLabel }} · {{ row.sasaranKode }}</p>
      <p class="sa-review-id">Indikator ID: {{ indikatorId ?? '—' }}</p>
      <button type="button" class="sa-close" aria-label="Tutup" @click="$emit('close')">×</button>
    </div>

    <div class="sa-review-body">
      <p class="sa-ind">{{ row.indikatorLabel }}</p>
      <p class="sa-hint">
        Super Admin: tambah / ubah / hapus usulan langsung di database. Verifikator tetap pakai Setuju/Tolak di menu Verifikasi usulan.
      </p>

      <div class="sa-readonly">
        <span class="field-label">Target Renstra {{ tahun }}</span>
        <p class="sa-read-val">{{ row.targetDisplay }}</p>
      </div>

      <label class="field-label">Baseline</label>
      <input v-model="form.baseline" type="number" step="any" class="field-input" />

      <label class="field-label">Usulan PK</label>
      <input v-model="form.targetUsulan" type="number" step="any" class="field-input" />

      <label class="field-label">Target disetujui (opsional)</label>
      <input v-model="form.targetDisetujui" type="number" step="any" class="field-input" />

      <label class="field-label">Link kertas kerja</label>
      <input v-model="form.linkReferensi" type="url" class="field-input" />

      <label class="field-label">Status usulan</label>
      <select v-model="form.status" class="field-input">
        <option value="draft">Draft</option>
        <option value="proposed">Diusulkan</option>
        <option value="approved">Disetujui</option>
        <option value="rejected">Ditolak</option>
      </select>

      <div class="sa-actions">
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
        v-if="unitKerjaId != null && (indikatorId != null || pkUsulanId != null)"
        class="sa-history"
        :indikator-kinerja-id="indikatorId"
        :pk-usulan-id="pkUsulanId"
        :unit-kerja-id="unitKerjaId"
        :tahun="Number(tahun)"
        :refresh-token="historyRefresh"
        audience="verifikator"
      />
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import KegiatanPkUsulanRiwayat from '@/components/kinerja/KegiatanPkUsulanRiwayat.vue'
import type { VerifikatorPreviewUnitRow } from '@/utils/verifikatorLevelPreviewRows'
import { getLevelPkUsulan } from '@/utils/kinerjaIntegrationStore'
import {
  apiAdminSaveKegiatanPk,
  apiDeleteKegiatanPk,
  kegiatanPkApiMessage,
  mapApiRowToLevelRecord,
  resolveKegiatanIndikatorIdForApi,
} from '@/utils/kegiatanPkUsulanApi'
import { removeLevelPkUsulan, saveLevelPkUsulan } from '@/utils/kinerjaIntegrationStore'
import { useToast } from '#imports'

const props = defineProps<{
  row: VerifikatorPreviewUnitRow
  tahun: string
}>()

const emit = defineEmits<{
  close: []
  saved: []
  deleted: []
}>()

const toast = useToast()
const acting = ref(false)
const historyRefresh = ref(0)

const form = ref({
  baseline: '',
  targetUsulan: '',
  targetDisetujui: '',
  linkReferensi: '',
  status: 'draft',
})

const indikatorId = computed(() =>
  resolveKegiatanIndikatorIdForApi(props.row.recordId, props.row.indikatorKinerjaId ?? null),
)

const pkUsulanId = computed((): number | null => {
  if (props.row.pkUsulanId != null && props.row.pkUsulanId > 0) return props.row.pkUsulanId
  if (typeof props.row.recordId === 'string' && props.row.recordId.startsWith('pk-')) {
    const n = Number(props.row.recordId.slice(3))
    return Number.isFinite(n) && n > 0 ? n : null
  }
  return null
})

const unitKerjaId = computed(() => {
  const uk = props.row.unitKerjaId
  return uk != null && Number.isFinite(Number(uk)) ? Number(uk) : null
})

const skId = computed(() => {
  const sk = Number(props.row.sasaranRecordId ?? 0)
  return Number.isFinite(sk) && sk > 0 ? sk : null
})

const stored = computed(() => {
  const y = Number(props.tahun)
  if (!Number.isFinite(y) || indikatorId.value == null) return null
  return getLevelPkUsulan('kegiatan', props.row.recordId, y)
})

const hasUsulan = computed(() => stored.value != null || props.row.pkStatus != null)

const canPersist = computed(
  () => indikatorId.value != null && unitKerjaId.value != null && skId.value != null,
)

function syncFormFromRow() {
  const u = stored.value
  const baseline =
    u?.baselineNilai != null
      ? String(u.baselineNilai)
      : props.row.baselineDisplay && props.row.baselineDisplay !== '—'
        ? String(props.row.baselineDisplay)
        : ''
  form.value = {
    baseline,
    targetUsulan:
      u?.targetUsulan != null
        ? String(u.targetUsulan)
        : props.row.usulanDisplay && props.row.usulanDisplay !== '—'
          ? String(props.row.usulanDisplay)
          : '',
    targetDisetujui: u?.targetDisetujui != null ? String(u.targetDisetujui) : '',
    linkReferensi: String(u?.linkReferensi ?? props.row.linkReferensi ?? ''),
    status: String(u?.status ?? props.row.pkStatus ?? 'draft'),
  }
}

watch(
  () => [props.row.rowKey, props.tahun] as const,
  () => syncFormFromRow(),
  { immediate: true },
)

async function save() {
  if (!canPersist.value || indikatorId.value == null || unitKerjaId.value == null || skId.value == null) {
    toast.error('Data tidak lengkap', 'Indikator, unit, atau SK tidak valid.')
    return
  }
  acting.value = true
  try {
    const y = Number(props.tahun)
    const row = await apiAdminSaveKegiatanPk({
      indikatorKinerjaId: indikatorId.value,
      skId: skId.value,
      unitKerjaId: unitKerjaId.value,
      tahun: y,
      baselineNilai: form.value.baseline === '' ? null : Number(form.value.baseline),
      targetUsulan: form.value.targetUsulan === '' ? null : Number(form.value.targetUsulan),
      targetDisetujui:
        form.value.targetDisetujui === '' ? null : Number(form.value.targetDisetujui),
      linkReferensi: form.value.linkReferensi.trim(),
      status: form.value.status,
    })
    saveLevelPkUsulan(mapApiRowToLevelRecord(row))
    historyRefresh.value++
    toast.success('Tersimpan', hasUsulan.value ? 'Usulan diperbarui.' : 'Usulan ditambahkan.')
    emit('saved')
  } catch (e) {
    toast.error('Gagal simpan', kegiatanPkApiMessage(e))
  } finally {
    acting.value = false
  }
}

async function remove() {
  if (indikatorId.value == null || unitKerjaId.value == null) return
  if (!window.confirm('Hapus usulan PK ini dari database?')) return
  acting.value = true
  try {
    await apiDeleteKegiatanPk({
      indikatorKinerjaId: indikatorId.value,
      unitKerjaId: unitKerjaId.value,
      tahun: Number(props.tahun),
    })
    removeLevelPkUsulan('kegiatan', props.row.recordId, Number(props.tahun))
    historyRefresh.value++
    toast.success('Dihapus', 'Usulan PK dihapus.')
    emit('deleted')
    emit('close')
  } catch (e) {
    toast.error('Gagal hapus', kegiatanPkApiMessage(e))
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
.sa-readonly {
  margin-bottom: 0.35rem;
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
