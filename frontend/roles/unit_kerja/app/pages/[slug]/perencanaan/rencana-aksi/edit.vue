<template>
  <div class="space-y-6 pb-10">
    <KinerjaModuleNotice feature="rencana-aksi" scope="perencanaan" />
    <UnitInputLockBanner
      v-if="!fetching"
      :scope-key="inputAccessScopeKey"
      :unit-kerja-id="unitKerjaId"
      :unit-label="loggedUnit"
      :indikator-kinerja-id="form.indikatorKinerjaId"
      context="rencana-aksi"
    />

    <div class="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase tracking-widest px-2">
      <button @click="router.push(routes.list)" class="hover:text-[#2663A3] transition-colors flex items-center gap-1">
        <IconArrowLeft :size="14" />
        {{ copy.listTitle }}
      </button>
      <span>/</span>
      <span class="text-slate-600 tracking-normal capitalize font-black">Edit Rencana</span>
    </div>

    <!-- Content Section -->
    <div class="max-w-5xl mx-auto space-y-6">
      <PerencanaanRaPaketWorkflowPanel
        v-if="!fetching && form.indikatorKinerjaId"
        :indikator-kinerja-id="form.indikatorKinerjaId"
        :tahun="planningTahun"
        :activity-count="activityCountForIndikator"
        :indikator-label="indikatorDisplayLabel"
        :list-href="listHrefWithTahun"
        :can-submit-from-here="false"
      />

      <div v-if="fetching" class="bg-white rounded-3xl border border-slate-200 p-20 text-center shadow-sm">
        <div class="inline-block animate-spin rounded-full h-12 w-12 border-4 border-blue-700/30 border-t-blue-700 mb-4"></div>
        <p class="text-slate-500 font-bold tracking-widest text-xs uppercase">Sinkronisasi Data...</p>
      </div>

      <form v-else @submit.prevent="handleSubmit" class="space-y-6">
        <!-- Section 01: Sasaran Program & Indikator Kinerja -->
        <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div class="px-6 py-4 bg-slate-50/50 border-b border-slate-100 flex items-center gap-3">
            <div class="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-[#2663A3]">
              <IconTarget :size="18" stroke-width="2.5" />
            </div>
            <h2 class="text-sm font-black text-[#2663A3] uppercase tracking-wider">Keterkaitan sasaran kegiatan</h2>
          </div>
          
          <div class="p-8 space-y-6">
            <!-- Sasaran Program -->
            <div class="space-y-2">
              <label class="block text-sm font-bold text-slate-700 ml-1">Sasaran Program</label>
              <select 
                v-model="form.sasaranProgramId" 
                class="field-input bg-slate-50 cursor-not-allowed"
                disabled
              >
                <option v-for="s in filteredSasaranProgramList" :key="s.id" :value="s.id">{{ s.namaSp }}</option>
              </select>
            </div>

            <!-- Indikator Kinerja -->
            <div class="space-y-2">
              <label class="block text-sm font-bold text-slate-700 ml-1">Sasaran kegiatan (SK)</label>
              <select 
                v-model="form.indikatorId" 
                class="field-input bg-slate-50 cursor-not-allowed"
                disabled
              >
                <option v-for="i in filteredIndikatorList" :key="i.id" :value="i.id">{{ i.namaSk }}</option>
              </select>
            </div>
          </div>
        </div>

        <!-- Section 02: Rencana Aksi -->
        <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div class="px-6 py-4 bg-slate-50/50 border-b border-slate-100 flex items-center gap-3">
            <div class="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600">
              <IconListDetails :size="18" stroke-width="2.5" />
            </div>
            <h2 class="text-sm font-black text-indigo-600 uppercase tracking-wider">Perencanaan · Rencana aksi</h2>
          </div>
          
          <div class="p-8 space-y-6">
            <p
              v-if="!paketUi.canEditActivities"
              class="m-0 text-sm font-semibold text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3"
              role="status"
            >
              Form terkunci ({{ paketUi.label.toLowerCase() }}). Simpan hanya tersedia saat draft atau setelah ditolak
              verifikator — lihat riwayat di panel atas.
            </p>
            <div class="space-y-4 p-6 bg-slate-50/50 rounded-2xl border border-slate-100">
              <div class="space-y-2">
                <label class="block text-[11px] font-black text-slate-400 uppercase tracking-widest ml-1">Rencana Aksi / Aktivitas <span class="text-red-500">*</span></label>
                <textarea 
                  v-model="form.namaAksi" 
                  rows="4"
                  class="field-input resize-none"
                  placeholder="Deskripsi aktivitas operasional (Renstra)…"
                  :disabled="!paketUi.canEditActivities"
                  required
                ></textarea>
                <div class="flex justify-end px-1">
                  <span
                    :class="[
                      'text-xs font-black px-2 py-0.5 rounded-lg border inline-flex items-center gap-1',
                      (form.namaAksi || '').trim().length >= 10
                        ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
                        : 'bg-rose-50 text-rose-600 border-rose-200',
                    ]"
                  >
                    {{ (form.namaAksi || '').trim().length }} / 10 karakter
                  </span>
                </div>
              </div>

            </div>
          </div>
        </div>

        <!-- Footer Actions -->
        <div class="flex flex-col sm:flex-row items-center justify-between gap-3 pt-6">
          <button
            v-if="false"
            type="button"
            class="w-full sm:w-auto px-8 py-3 rounded-xl bg-white border border-rose-200 text-rose-700 font-bold text-sm hover:bg-rose-50 transition-colors flex items-center justify-center gap-2"
            @click="openDeleteDialog"
          >
            Hapus rencana aksi
          </button>
          <div v-else class="hidden sm:block" />
          <div class="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
            <button 
              type="button" 
              @click="router.push(routes.list)"
              class="w-full sm:w-auto px-10 py-3 rounded-xl bg-white border border-slate-200 text-slate-600 font-bold text-sm hover:bg-slate-50 transition-colors flex items-center justify-center gap-2"
            >
              <IconX :size="18" />
              Batal
            </button>
            <button 
              type="submit" 
              :disabled="submitting || !paketUi.canEditActivities"
              class="w-full sm:w-auto px-10 py-3 rounded-xl bg-[#2663A3] text-white font-bold text-sm shadow-xl shadow-blue-700/20 hover:bg-blue-800 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <IconDeviceFloppy :size="18" />
              <span v-if="!submitting">{{ paketUi.pkgStatus === 'rejected' ? 'Simpan revisi' : 'Simpan Perubahan' }}</span>
              <span v-else class="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
            </button>
          </div>
        </div>
      </form>
    </div>

    <MasterConfirmDialog
      v-model:open="deleteDialog.open"
      title="Hapus rencana aksi?"
      :message="deleteDialog.message"
      hint="Entri pemantauan/laporan yang terhubung ikut terhapus."
      confirm-text="Ya, hapus"
      :loading="deleteDialog.loading"
      @confirm="confirmDelete"
    />
  </div>
</template>

<script setup lang="ts">
/**
 * Komponen Edit Rencana Aksi Standardized
 */

definePageMeta({ layout: 'dashboard' })

import { ref, computed, onMounted, watch, reactive } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { 
  IconArrowLeft, IconTarget, 
  IconListDetails, IconX, IconDeviceFloppy 
} from '@tabler/icons-vue';
import useSWRV from 'swrv';
import { useToast } from '#imports';
import { useAuthUser } from '~/composables/useAuthUser';
import MasterConfirmDialog from '@/components/UI/MasterConfirmDialog.vue';
import { extractApiErrorMessage } from '~/utils/apiErrorMessage';
import KinerjaModuleNotice from '@/components/kinerja/KinerjaModuleNotice.vue';
import PerencanaanRaPaketWorkflowPanel from '@/components/kinerja/PerencanaanRaPaketWorkflowPanel.vue';
import UnitInputLockBanner from '@/components/unit/UnitInputLockBanner.vue';
import { useRencanaAksiModule } from '@/composables/useRencanaAksiModule';
import { findMasterSkById } from '@/utils/masterSasaranKegiatanApi';
import { buildSasaranProgramOptionsForUnitSk } from '@/utils/renstraFormCascade';
import { getRenstraDefaultYear } from '@/utils/masterSasaranDisplay';
import {
  parseRencanaAksiApiList,
  rencanaAksiIndikatorKinerjaId,
} from '@/utils/masterRencanaAksiRows';
import {
  raPaketStatusUiForIndikator,
  recordRaPaketActivityRevision,
} from '@/utils/rencanaAksiPaketIntegration';

const { copy, routes } = useRencanaAksiModule('perencanaan');

const router = useRouter();
const route = useRoute();
const toast = useToast();
const { role, authUser } = useAuthUser();
const isSuperAdmin = computed(() => role.value?.toLowerCase() === 'super_admin');

const planningTahun = computed(() => {
  const q = Number(route.query.tahun);
  if (Number.isFinite(q) && q >= 2025 && q <= 2029) return q;
  return Number(getRenstraDefaultYear());
});

const loggedUnit = computed(() => String(authUser.value?.unit_kerja ?? '').trim());

const unitKerjaId = computed((): number | null => {
  const u = authUser.value;
  if (u?.unit_kerja_id != null && Number.isFinite(Number(u.unit_kerja_id))) {
    return Number(u.unit_kerja_id);
  }
  for (const r of u?.roles ?? []) {
    if (r.unit_kerja_id != null && Number.isFinite(Number(r.unit_kerja_id))) {
      return Number(r.unit_kerja_id);
    }
  }
  return null;
});

const inputAccessScopeKey = computed(() => `rencana-aksi-${planningTahun.value}`);

const listHrefWithTahun = computed(
  () => `${routes.value.list}?tahun=${planningTahun.value}`,
);

const { data: allRaRows } = useFetch('/api/rencana-aksi', { default: () => [] });

const activityCountForIndikator = computed(() => {
  const iku = form.value.indikatorKinerjaId;
  if (!iku) return 0;
  let n = 0;
  for (const row of parseRencanaAksiApiList(allRaRows.value ?? [])) {
    if (rencanaAksiIndikatorKinerjaId(row) === iku) n++;
  }
  return n;
});

const paketUi = computed(() =>
  raPaketStatusUiForIndikator({
    indikatorKinerjaId: form.value.indikatorKinerjaId ?? 0,
    tahun: planningTahun.value,
    activityCount: activityCountForIndikator.value,
    pkApproved: true,
  }),
);

const indikatorDisplayLabel = computed(() => {
  const iku = form.value.indikatorKinerjaId;
  if (!iku || !rawSasaranKegiatan.value) return '';
  const list = Array.isArray(rawSasaranKegiatan.value)
    ? rawSasaranKegiatan.value
    : rawSasaranKegiatan.value?.data || [];
  const hit = list.find(
    (r: { indikatorId?: number; indikator_id?: number }) =>
      Number(r.indikatorId ?? r.indikator_id) === iku,
  );
  if (!hit) return '';
  const nama = String(hit.indikatorNama ?? hit.nama_iku ?? hit.namaIku ?? '').trim();
  return nama || `Indikator ${iku}`;
});

// State
const id = Number(route.query.id);
const fetching = ref(true);
const submitting = ref(false);

const form = ref<any>({
  id: id,
  sasaranProgramId: null,
  indikatorId: null,
  indikatorKinerjaId: null as number | null,
  namaAksi: '',
});

const deleteDialog = reactive({
  open: false,
  loading: false,
  message: '',
});

// Fetchers
const fetcher = (url: string) => fetch(url).then(r => r.json());
const { data: rawSasaranProgram } = useSWRV('/api/sasaran-program', fetcher);
const { data: rawSasaranKegiatan } = useSWRV('/api/sasaran-kegiatan', fetcher);

// Computed / Filters for display labels in read-only mode
const filteredSasaranProgramList = computed(() => {
  const skList = Array.isArray(rawSasaranKegiatan.value)
    ? rawSasaranKegiatan.value
    : rawSasaranKegiatan.value?.data || [];
  const sk = skList.find((item: { id?: number }) => Number(item.id) === Number(form.value.indikatorId));
  const unit = String(sk?.unit_kerja ?? sk?.unitKerjaNama ?? '').trim();
  if (!unit) return [];
  return buildSasaranProgramOptionsForUnitSk(
    rawSasaranProgram.value,
    rawSasaranKegiatan.value,
    unit,
  ).map((sp) => ({ id: sp.id, namaSp: `[${sp.kode}] ${sp.text}` }));
});

const filteredIndikatorList = computed(() => {
  if (!rawSasaranKegiatan.value) return [];
  const list = Array.isArray(rawSasaranKegiatan.value)
    ? rawSasaranKegiatan.value
    : rawSasaranKegiatan.value.data || [];

  const uniqueKegiatan = new Map<number, { id: number; namaSk: string }>();
  for (const item of list) {
    const id = Number(item.id);
    if (!id || uniqueKegiatan.has(id)) continue;
    const hit = findMasterSkById(list, id);
    const nama = hit?.nama || item.sasaranText || item.sasaran_kegiatan_text || '—';
    const kode = hit?.kode || 'SK';
    uniqueKegiatan.set(id, { id, namaSk: `[${kode}] ${nama}` });
  }
  return Array.from(uniqueKegiatan.values());
});

onMounted(async () => {
  if (!id) {
    router.push(routes.value.list);
    return;
  }

  try {
    fetching.value = true;
    const res = await $fetch<any>(`/api/rencana-aksi?id=${id}`);
    const existingData = Array.isArray(res) ? res[0] : res;
    
    if (existingData) {
      form.value = {
        id: existingData.id,
        sasaranProgramId: null,
        indikatorId: existingData.indikatorId ?? existingData.skId,
        indikatorKinerjaId:
          existingData.indikatorKinerjaId ?? existingData.indikator_kinerja_id ?? null,
        namaAksi: existingData.namaRencanaAksi ?? existingData.nama_rencana_aksi,
      };
      
      if (rawSasaranKegiatan.value) {
        findParentSasaran();
      }
    }
  } catch (error) {
    console.error('Error fetching data:', error);
  } finally {
    fetching.value = false;
  }
});

watch(() => rawSasaranKegiatan.value, () => {
  if (rawSasaranKegiatan.value && form.value.indikatorId && !form.value.sasaranProgramId) {
    findParentSasaran();
  }
});

function findParentSasaran() {
  const skList = Array.isArray(rawSasaranKegiatan.value) ? rawSasaranKegiatan.value : (rawSasaranKegiatan.value?.data || []);
  const sk = skList.find((item: any) => Number(item.id) === Number(form.value.indikatorId));
  if (sk) {
    form.value.sasaranProgramId = sk.spId;
  }
}

function validateForm(): string | null {
  const nama = String(form.value.namaAksi ?? '').trim();
  if (!nama) return 'Uraian rencana aksi wajib diisi.';
  if (nama.length < 10) return 'Uraian rencana aksi minimal 10 karakter.';
  return null;
}

function openDeleteDialog() {
  const preview =
    String(form.value.namaAksi ?? '').trim().length > 96
      ? `${String(form.value.namaAksi).trim().slice(0, 95)}…`
      : String(form.value.namaAksi ?? '').trim();
  deleteDialog.message = `Anda akan menghapus rencana aksi ID ${form.value.id}: «${preview || '—'}».`;
  deleteDialog.open = true;
}

async function confirmDelete() {
  if (deleteDialog.loading) return;
  deleteDialog.loading = true;
  try {
    await $fetch('/api/rencana-aksi', { method: 'DELETE', body: { id: form.value.id } });
    deleteDialog.open = false;
    toast.success('Rencana aksi dihapus');
    const tahun = typeof route.query.tahun === 'string' ? route.query.tahun : ''
    const q = tahun ? `?tahun=${encodeURIComponent(tahun)}` : ''
    await router.push(`${routes.value.list}${q}`)
  } catch (error: unknown) {
    toast.error('Gagal menghapus', extractApiErrorMessage(error, 'Rencana aksi tidak dapat dihapus.'));
  } finally {
    deleteDialog.loading = false;
  }
}

const handleSubmit = async () => {
  const err = validateForm();
  if (err) {
    toast.error('Data belum valid', err);
    return;
  }

  submitting.value = true;
  try {
    const body: Record<string, unknown> = {
      id: form.value.id,
      indikatorId: form.value.indikatorId,
      namaAksi: form.value.namaAksi.trim(),
      target: 0,
      tw1: 0,
      tw2: 0,
      tw3: 0,
      tw4: 0,
    }
    if (form.value.indikatorKinerjaId) {
      body.indikatorKinerjaId = form.value.indikatorKinerjaId
    }
    await $fetch('/api/rencana-aksi', { method: 'PUT', body })

    const iku = Number(form.value.indikatorKinerjaId ?? 0)
    if (iku > 0) {
      recordRaPaketActivityRevision({
        indikatorKinerjaId: iku,
        tahun: planningTahun.value,
        activityId: form.value.id,
        preview: form.value.namaAksi.trim().slice(0, 80),
      })
    }

    if (paketUi.value.pkgStatus === 'rejected') {
      toast.success(
        'Revisi tersimpan',
        'Periksa catatan verifikator di atas, lalu ajukan ulang dari daftar rencana aksi.',
      )
    } else {
      toast.success('Perubahan tersimpan')
    }
  } catch (error: unknown) {
    toast.error('Gagal menyimpan', extractApiErrorMessage(error, 'Terjadi kesalahan saat menyimpan.'));
  } finally {
    submitting.value = false;
  }
};

</script>

<style scoped>
.field-input {
  width: 100%;
  border: 1px solid rgb(226 232 240);
  border-radius: 0.75rem;
  padding: 0.75rem 1rem;
  font-size: 0.875rem;
  color: rgb(30 41 59);
  background-color: white;
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
}

.field-input:focus {
  outline: none;
  border-color: #2663A3;
  box-shadow: 0 0 0 4px rgba(38, 99, 163, 0.1);
}

.field-input:disabled {
  background-color: #f8fafc;
  cursor: not-allowed;
}

select.field-input {
  appearance: none;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%2394a3b8' stroke-width='2'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' d='M19 9l-7 7-7-7'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 1rem center;
  background-size: 1rem;
  padding-right: 2.5rem;
}
</style>
