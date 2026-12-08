<template>
  <details class="dash-pelaksanaan">
    <summary>Penandaan tidak dilaksanakan / ditunda (tahun {{ tahun }})</summary>
    <p class="dash-pelaksanaan__intro">
      Untuk IKU Renstra yang sengaja tidak dijalankan tahun ini. Master tetap ada; tidak masuk hitungan wajib PK
      operasional.
    </p>
  <p v-if="!tabelSiap" class="dash-pelaksanaan__warn" role="status">
    Tabel database belum ada — jalankan <code>npm run db:apply-iku-pelaksanaan</code>.
  </p>
    <form class="dash-pelaksanaan__form" @submit.prevent="onSubmit">
      <label>
        Level
        <select v-model="form.level" required>
          <option value="strategis">SS strategis</option>
          <option value="program">SP program</option>
          <option value="kegiatan">SK kegiatan</option>
        </select>
      </label>
      <label>
        ID indikator
        <input v-model.number="form.indikator_id" type="number" min="1" required />
      </label>
      <label>
        ID unit kerja
        <input v-model.number="form.unit_kerja_id" type="number" min="1" required />
      </label>
      <label>
        Status
        <select v-model="form.pelaksanaan" required>
          <option value="tidak_dilaksanakan">Tidak dilaksanakan</option>
          <option value="ditunda">Ditunda</option>
        </select>
      </label>
      <label class="dash-pelaksanaan__full">
        Catatan (opsional)
        <textarea v-model="form.catatan" rows="2" placeholder="Mis. penyesuaian kebijakan / kondisi lapangan" />
      </label>
      <button type="submit" class="dash-pelaksanaan__btn" :disabled="saving || !tabelSiap">
        {{ saving ? 'Menyimpan…' : 'Simpan penandaan' }}
      </button>
    </form>
    <p v-if="message" class="dash-pelaksanaan__msg" role="status">{{ message }}</p>
    <ul v-if="rows.length" class="dash-pelaksanaan__list">
      <li v-for="row in rows" :key="row.id">
        <span>{{ row.indikator_label }} · {{ row.unit_kerja }} · {{ row.pelaksanaan }}</span>
        <button type="button" class="dash-pelaksanaan__link" @click="onRemove(row)">Hapus</button>
      </li>
    </ul>
  </details>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  deleteIkuPelaksanaan,
  listIkuPelaksanaan,
  upsertIkuPelaksanaan,
  type IkuPelaksanaanRow,
  type IkuPelaksanaanLevel,
  type IkuPelaksanaanStatus,
} from '@/utils/ikuPelaksanaanApi'

const props = defineProps<{
  tahun: number
  tabelSiap?: boolean
}>()

const emit = defineEmits<{ saved: [] }>()

const rows = ref<IkuPelaksanaanRow[]>([])
const saving = ref(false)
const message = ref('')

const tabelSiap = computed(() => props.tabelSiap !== false)

const form = ref({
  level: 'kegiatan' as IkuPelaksanaanLevel,
  indikator_id: 0,
  unit_kerja_id: 0,
  pelaksanaan: 'tidak_dilaksanakan' as IkuPelaksanaanStatus,
  catatan: '',
})

async function load() {
  if (!tabelSiap.value) {
    rows.value = []
    return
  }
  try {
    rows.value = await listIkuPelaksanaan({ tahun: props.tahun })
  } catch {
    rows.value = []
  }
}

watch(
  () => props.tahun,
  () => load(),
  { immediate: true },
)

async function onSubmit() {
  saving.value = true
  message.value = ''
  try {
    await upsertIkuPelaksanaan({
      tahun: props.tahun,
      level: form.value.level,
      indikator_id: form.value.indikator_id,
      unit_kerja_id: form.value.unit_kerja_id,
      pelaksanaan: form.value.pelaksanaan,
      catatan: form.value.catatan.trim() || undefined,
    })
    message.value = 'Penandaan disimpan.'
    emit('saved')
    await load()
  } catch (e) {
    message.value = e instanceof Error ? e.message : 'Gagal menyimpan.'
  } finally {
    saving.value = false
  }
}

async function onRemove(row: IkuPelaksanaanRow) {
  if (!row.indikator_id || !row.unit_kerja_id || !row.level) return
  try {
    await deleteIkuPelaksanaan({
      tahun: props.tahun,
      level: row.level as IkuPelaksanaanLevel,
      indikator_id: row.indikator_id,
      unit_kerja_id: row.unit_kerja_id,
    })
    emit('saved')
    await load()
  } catch {
    message.value = 'Gagal menghapus penandaan.'
  }
}
</script>

<style scoped>
.dash-pelaksanaan {
  margin: 0 0 1rem;
  padding: 0.75rem 1rem;
  border: 1px dashed #cbd5e1;
  border-radius: 0.5rem;
  font-size: 0.8125rem;
  background: #fff;
}

.dash-pelaksanaan summary {
  cursor: pointer;
  font-weight: 700;
  color: #334155;
}

.dash-pelaksanaan__intro,
.dash-pelaksanaan__warn {
  margin: 0.5rem 0;
  color: #64748b;
  line-height: 1.45;
}

.dash-pelaksanaan__warn {
  color: #b45309;
}

.dash-pelaksanaan__form {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(9rem, 1fr));
  gap: 0.5rem 0.75rem;
  margin-top: 0.75rem;
}

.dash-pelaksanaan__full {
  grid-column: 1 / -1;
}

.dash-pelaksanaan label {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  font-weight: 600;
  color: #475569;
}

.dash-pelaksanaan select,
.dash-pelaksanaan input,
.dash-pelaksanaan textarea {
  font-weight: 400;
  padding: 0.35rem 0.5rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.375rem;
}

.dash-pelaksanaan__btn {
  align-self: end;
  padding: 0.45rem 0.85rem;
  font-weight: 700;
  border-radius: 0.375rem;
  border: none;
  background: #5b21b6;
  color: #fff;
  cursor: pointer;
}

.dash-pelaksanaan__btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.dash-pelaksanaan__msg {
  margin: 0.5rem 0 0;
  color: #15803d;
}

.dash-pelaksanaan__list {
  margin: 0.75rem 0 0;
  padding: 0;
  list-style: none;
}

.dash-pelaksanaan__list li {
  display: flex;
  justify-content: space-between;
  gap: 0.5rem;
  padding: 0.35rem 0;
  border-top: 1px solid #f1f5f9;
}

.dash-pelaksanaan__link {
  border: none;
  background: none;
  color: #dc2626;
  font-weight: 600;
  cursor: pointer;
  text-decoration: underline;
}
</style>