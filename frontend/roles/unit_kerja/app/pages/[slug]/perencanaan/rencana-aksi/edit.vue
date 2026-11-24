<template>
  <div class="space-y-6 pb-10">
    <KinerjaModuleNotice feature="rencana-aksi" scope="perencanaan" />
    <UnitInputLockBanner
      v-if="!fetching"
      :scope-key="inputAccessScopeKey"
      :unit-kerja-id="recordUnitId"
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
        :planning-level="raAnchorKind"
        :unit-kerja-id="unitKerjaId"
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
        <!-- Section 01: konteks level (SS / SP / SK) — sama pola dengan form tambah -->
        <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div class="px-6 py-4 bg-slate-50/50 border-b border-slate-100 flex items-center gap-3">
            <div class="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-[#2663A3]">
              <IconTarget :size="18" stroke-width="2.5" />
            </div>
            <h2 class="text-sm font-black text-[#2663A3] uppercase tracking-wider">
              {{ contextSectionTitle }}
            </h2>
          </div>

          <dl v-if="planningContext" class="p-8 grid gap-4 sm:grid-cols-2 text-sm">
            <div class="sm:col-span-2">
              <dt class="text-[11px] font-black text-slate-400 uppercase tracking-widest">Indikator kinerja</dt>
              <dd class="mt-1 font-semibold text-slate-800">{{ planningContext.indikatorLabel }}</dd>
            </div>
            <div v-if="planningContext.unit">
              <dt class="text-[11px] font-black text-slate-400 uppercase tracking-widest">Unit</dt>
              <dd class="mt-1 text-slate-700">{{ planningContext.unit }}</dd>
            </div>
            <div>
              <dt class="text-[11px] font-black text-slate-400 uppercase tracking-widest">Tahun</dt>
              <dd class="mt-1 tabular-nums text-slate-700">{{ planningTahun }}</dd>
            </div>
            <div class="sm:col-span-2">
              <dt class="text-[11px] font-black text-slate-400 uppercase tracking-widest">
                {{ planningContext.sasaranHeading }}
              </dt>
              <dd class="mt-1 text-slate-700">{{ planningContext.sasaranLine }}</dd>
            </div>
          </dl>

          <div v-else class="p-8">
            <p class="m-0 text-sm text-slate-500">Memuat konteks indikator…</p>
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
              v-if="paketReady && !paketUi.canEditActivities"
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
                  :disabled="!paketReady || !paketUi.canEditActivities"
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
              :disabled="submitting || !paketReady || !paketUi.canEditActivities"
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

import { ref, computed, onMounted, reactive } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { 
  IconArrowLeft, IconTarget, 
  IconListDetails, IconX, IconDeviceFloppy 
} from '@tabler/icons-vue';
import { useToast } from '#imports';
import { useAuthUser } from '~/composables/useAuthUser';
import MasterConfirmDialog from '@/components/UI/MasterConfirmDialog.vue';
import { extractApiErrorMessage } from '~/utils/apiErrorMessage';
import KinerjaModuleNotice from '@/components/kinerja/KinerjaModuleNotice.vue';
import PerencanaanRaPaketWorkflowPanel from '@/components/kinerja/PerencanaanRaPaketWorkflowPanel.vue';
import UnitInputLockBanner from '@/components/unit/UnitInputLockBanner.vue';
import { useRencanaAksiModule } from '@/composables/useRencanaAksiModule';
import { getRenstraDefaultYear } from '@/utils/masterSasaranDisplay';
import { hydrateRaPaketFromApi } from '@/utils/raPaketUsulanApi';
import {
  rencanaAksiAnchorKind,
  rencanaAksiIndikatorKinerjaId,
} from '@/utils/masterRencanaAksiRows';
import {
  normalizeFlatSasaranList,
  resolveFlatRowIds,
} from '@/utils/sasaranStrategisApi';
import { sasaranNamaTanpaKode } from '@/utils/renstraLanOfficial';
import {
  raPaketStatusUiForIndikator,
  recordRaPaketActivityRevision,
  rencanaAksiLinesForIndikator,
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

const id = Number(route.query.id);
const fetching = ref(true);
const submitting = ref(false);
const loadedRaMeta = ref<Record<string, unknown> | null>(null);
const recordUnitId = computed(() =>
  Number(loadedRaMeta.value?.unitKerjaId ?? loadedRaMeta.value?.unit_kerja_id ?? unitKerjaId.value ?? 0) || null,
);
const paketReady = ref(false);
const paketRevision = ref(0);
const raAnchorKind = ref<'strategis' | 'program' | 'kegiatan'>('kegiatan');

const form = ref<{
  id: number
  sasaranProgramId: number | null
  indikatorId: number | null
  indikatorKinerjaId: number | null
  namaAksi: string
}>({
  id: id,
  sasaranProgramId: null,
  indikatorId: null,
  indikatorKinerjaId: null,
  namaAksi: '',
});

const activityCountForIndikator = computed(() => {
  const iku = form.value.indikatorKinerjaId;
  if (!iku) return 0;
  return rencanaAksiLinesForIndikator(allRaRows.value, iku, {
    planningLevel: raAnchorKind.value, unitKerjaId: recordUnitId.value, tahun: planningTahun.value,
  }).length;
});

const paketUi = computed(() => {
  void paketRevision.value;
  return raPaketStatusUiForIndikator({
    indikatorKinerjaId: form.value.indikatorKinerjaId ?? 0,
    tahun: planningTahun.value,
    activityCount: activityCountForIndikator.value,
    pkApproved: true,
    planningLevel: raAnchorKind.value,
    unitKerjaId: recordUnitId.value,
  });
});

async function syncPaketStatus() {
  if (!recordUnitId.value) throw new Error('Unit kerja aktivitas tidak diketahui.');
  await hydrateRaPaketFromApi({ tahun: planningTahun.value, unitKerjaId: recordUnitId.value });
  paketRevision.value++;
  paketReady.value = true;
}

const { data: ssMaster } = useFetch('/api/sasaran-strategis', { default: () => [] });
const { data: spMaster } = useFetch('/api/sasaran-program', { default: () => [] });
const { data: skMaster } = useFetch('/api/sasaran-kegiatan', { default: () => [] });

const contextSectionTitle = computed(() => {
  if (raAnchorKind.value === 'strategis') return 'Konteks sasaran strategis';
  if (raAnchorKind.value === 'program') return 'Konteks sasaran program';
  return 'Keterkaitan sasaran kegiatan';
});

const planningContext = computed(() => {
  const iku = form.value.indikatorKinerjaId;
  if (!iku) return null
  const indikatorApiLabel = String(
    loadedRaMeta.value?.indikatorRingkasan ?? loadedRaMeta.value?.indikatorNama ?? '',
  ).trim()

  if (raAnchorKind.value === 'strategis') {
    const flat = normalizeFlatSasaranList(ssMaster.value ?? [])
    const row = flat.find((r) => resolveFlatRowIds(r).indId === iku)
    const ssKode = row
      ? String(row.kodeSs ?? row.kode_ss ?? row.kode ?? 'SS').trim()
      : 'SS'
    const ssNama = row
      ? sasaranNamaTanpaKode(String(row.sasaranText ?? row.nama_ss ?? '').trim())
      : '—'
    return {
      indikatorLabel: indikatorApiLabel || `Indikator strategis #${iku}`,
      unit: String(row?.unit_kerja ?? (loggedUnit.value || 'Lembaga Administrasi Negara')).trim(),
      sasaranHeading: 'Sasaran strategis (SS)',
      sasaranLine: [ssKode, ssNama].filter((x) => x && x !== '—').join(' · ') || '—',
    }
  }

  if (raAnchorKind.value === 'program') {
    const list = (Array.isArray(spMaster.value) ? spMaster.value : []) as Record<string, unknown>[]
    const row = list.find((r) => Number(r.indikatorId ?? r.indikator_id) === iku)
    const spKode = row ? String(row.kode ?? row.kode_sp ?? 'SP').trim() : 'SP'
    const spNama = row
      ? sasaranNamaTanpaKode(String(row.sasaran_program_text ?? row.nama_sp ?? '').trim())
      : '—'
  return {
      indikatorLabel: indikatorApiLabel || `Indikator program #${iku}`,
      unit: String(row?.unit_kerja ?? row?.pengampu ?? loggedUnit.value ?? '—').trim(),
      sasaranHeading: 'Sasaran program (SP)',
      sasaranLine: [spKode, spNama].filter((x) => x && x !== '—').join(' · ') || '—',
    }
  }

  const skList = Array.isArray(skMaster.value) ? skMaster.value : []
  const hit = skList.find(
    (r: { indikatorId?: number; indikator_id?: number }) =>
      Number(r.indikatorId ?? r.indikator_id) === iku,
  ) as Record<string, unknown> | undefined
  const skKode = String(hit?.kode ?? hit?.kode_sk ?? 'SK').trim()
  const skNama = sasaranNamaTanpaKode(
    String(hit?.sasaranText ?? hit?.sasaran_kegiatan_text ?? '').trim(),
  )
  const spLine = hit
    ? String(hit.spKode ?? hit.kode_sp ?? '').trim()
    : ''
  return {
    indikatorLabel: indikatorApiLabel || String(hit?.indikatorNama ?? `Indikator ${iku}`),
    unit: String(hit?.unit_kerja ?? loggedUnit.value ?? '—').trim(),
    sasaranHeading: 'Sasaran kegiatan (SK)',
    sasaranLine: [skKode, skNama].filter(Boolean).join(' · ') || '—',
    spLine,
  }
})

const indikatorDisplayLabel = computed(
  () => planningContext.value?.indikatorLabel ?? '',
)

const deleteDialog = reactive({
  open: false,
  loading: false,
  message: '',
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
      loadedRaMeta.value = existingData as Record<string, unknown>;
      const row = existingData as Record<string, unknown>;
      raAnchorKind.value = rencanaAksiAnchorKind(row);
      const iku = rencanaAksiIndikatorKinerjaId(row);
      form.value = {
        id: existingData.id,
        sasaranProgramId: null,
        indikatorId: existingData.indikatorId ?? existingData.skId ?? null,
        indikatorKinerjaId: iku > 0 ? iku : null,
        namaAksi: existingData.namaRencanaAksi ?? existingData.nama_rencana_aksi,
      };
      await syncPaketStatus();
    }
  } catch (error) {
    console.error('Error fetching data:', error);
    toast.error('Gagal memuat status rencana aksi', extractApiErrorMessage(error, 'Muat ulang halaman sebelum mengubah aktivitas.'));
  } finally {
    fetching.value = false;
  }
});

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
  try {
    await syncPaketStatus();
  } catch (error) {
    paketReady.value = false;
    toast.error('Gagal memuat status rencana aksi', extractApiErrorMessage(error, 'Perubahan tidak disimpan.'));
    return;
  }
  if (!paketUi.value.canEditActivities) {
    toast.error('Aktivitas terkunci', `Status saat ini: ${paketUi.value.label}.`);
    return;
  }
  const err = validateForm();
  if (err) {
    toast.error('Data belum valid', err);
    return;
  }

  submitting.value = true;
  try {
    const body: Record<string, unknown> = {
      id: form.value.id,
      namaAksi: form.value.namaAksi.trim(),
      target: 0,
      tw1: 0,
      tw2: 0,
      tw3: 0,
      tw4: 0,
    }
    if (raAnchorKind.value === 'kegiatan') {
      body.indikatorId = form.value.indikatorId
      if (form.value.indikatorKinerjaId) {
        body.indikatorKinerjaId = form.value.indikatorKinerjaId
      }
    }
    await $fetch('/api/rencana-aksi', { method: 'PUT', body })

    const iku = Number(form.value.indikatorKinerjaId ?? 0)
    if (iku > 0) {
      recordRaPaketActivityRevision({
        indikatorKinerjaId: iku,
        tahun: planningTahun.value,
        activityId: form.value.id,
        preview: form.value.namaAksi.trim().slice(0, 80),
        planningLevel: raAnchorKind.value,
        unitKerjaId: recordUnitId.value,
      })
    }

    const q = new URLSearchParams({
      saved: '1',
      tahun: String(planningTahun.value),
    })
    await router.push(`${routes.value.list}?${q.toString()}`)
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
