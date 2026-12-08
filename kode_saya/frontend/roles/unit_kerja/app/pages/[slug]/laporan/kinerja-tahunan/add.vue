<template>
  <div class="max-w-3xl mx-auto pb-24 space-y-6 px-1">
    <div class="flex flex-col md:flex-row md:items-start gap-4 justify-between">
      <NuxtLink
        :to="`/${route.params.slug}/laporan/kinerja-tahunan`"
        class="mt-1 p-2 bg-slate-100 rounded-xl text-slate-500 hover:text-slate-700"
      >
        <IconArrowLeft :size="24" />
      </NuxtLink>
      <div>
        <h1 class="text-2xl font-black text-slate-900">Pengisian laporan kinerja tahunan</h1>
        <p class="text-slate-500 text-sm mt-1">
          Tahun {{ tahun }} · {{ authUnitKerja }}
        </p>
      </div>
      <div class="flex flex-col gap-2 shrink-0 mt-1 md:mt-0">
        <button
          type="button"
          class="px-4 py-2.5 rounded-xl bg-[#2663A3] text-white text-xs font-black shadow-sm hover:bg-[#1f5082]"
          @click="bukaPreview"
        >
          Pratinjau dokumen
        </button>
        <button type="button" class="px-4 py-2 rounded-xl border text-[10px] font-bold text-slate-600" @click="saveDraft">
          Simpan draft
        </button>
      </div>
    </div>

    <div
      class="rounded-2xl border p-4 text-sm space-y-2"
      :class="kesiapan.canSubmitTahunan ? 'bg-blue-50 border-blue-100 text-blue-900' : 'bg-amber-50 border-amber-200 text-amber-950'"
    >
      <p class="font-bold">Kesiapan data laporan</p>
      <p v-if="loadingKesiapan" class="text-xs">Memeriksa laporan Triwulan IV unit Anda…</p>
      <template v-else>
        <p class="text-xs whitespace-pre-wrap">{{ kesiapan.statusMessage }}</p>
        <ul
          v-if="kesiapan.summary.pkDisetujui || kesiapan.summary.pemantauanTw4Disetujui"
          class="text-xs list-disc pl-4"
        >
          <li>PK disetujui (BAB II): <strong class="tabular-nums">{{ kesiapan.summary.pkDisetujui }}</strong> indikator</li>
          <li>
            Pemantauan TW IV disetujui (BAB III):
            <strong class="tabular-nums">{{ kesiapan.summary.pemantauanTw4Disetujui }}</strong> indikator
          </li>
        </ul>
      </template>
    </div>

    <form class="space-y-6" @submit.prevent="submitReport">
      <section class="bg-white rounded-2xl border p-5 space-y-2">
        <label class="text-xs font-black uppercase text-slate-500">Ringkasan eksekutif *</label>
        <textarea v-model="form.ringkasanEksekutif" rows="5" class="w-full border rounded-xl p-3 text-sm" />
      </section>

      <section class="bg-white rounded-2xl border p-5 space-y-2">
        <label class="text-xs font-black uppercase text-slate-500">Kata pengantar *</label>
        <textarea v-model="form.kataPengantar" rows="5" class="w-full border rounded-xl p-3 text-sm" />
      </section>

      <section class="bg-white rounded-2xl border p-5 space-y-4">
        <h2 class="text-sm font-black text-slate-800">BAB I — Pendahuluan (manual)</h2>
        <div>
          <label class="text-xs font-bold text-slate-500">A. Latar belakang *</label>
          <textarea v-model="form.latarBelakang" rows="4" class="w-full border rounded-xl p-3 text-sm mt-1" />
        </div>
        <div>
          <label class="text-xs font-bold text-slate-500">B. Tugas, fungsi, dan struktur organisasi *</label>
          <p class="text-[10px] text-slate-500 mt-1 mb-2">
            Terisi otomatis dari hierarki master unit; Anda dapat mengedit atau melengkapi.
          </p>
          <textarea v-model="form.tugasFungsiStruktur" rows="6" class="w-full border rounded-xl p-3 text-sm" />
        </div>
      </section>

      <section class="bg-white rounded-2xl border p-5 space-y-4">
        <h2 class="text-sm font-black text-slate-800">BAB IV — Penutup (manual)</h2>
        <div>
          <label class="text-xs font-bold text-slate-500">A. Kesimpulan *</label>
          <textarea v-model="form.kesimpulan" rows="4" class="w-full border rounded-xl p-3 text-sm mt-1" />
        </div>
        <div>
          <label class="text-xs font-bold text-slate-500">B. Langkah strategis ke depan *</label>
          <textarea v-model="form.langkahStrategis" rows="4" class="w-full border rounded-xl p-3 text-sm mt-1" />
        </div>
      </section>

      <LaporanLampiranPanel v-model="form.lampiranFiles" />

      <div class="flex flex-wrap gap-3 pt-2">
        <button type="button" class="px-4 py-2.5 rounded-xl border text-xs font-bold" @click="saveDraft">
          Simpan draft
        </button>
        <button
          type="button"
          class="px-4 py-2.5 rounded-xl bg-slate-800 text-white text-xs font-bold"
          @click="bukaPreview"
        >
          Pratinjau dokumen
        </button>
        <button
          type="submit"
          :disabled="submitting"
          class="px-6 py-2.5 rounded-xl bg-[#2663A3] text-white text-xs font-black disabled:opacity-50"
        >
          {{ submitting ? 'Mengajukan…' : 'Ajukan laporan' }}
        </button>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'dashboard' })

import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { IconArrowLeft } from '@tabler/icons-vue'
import { useAuthUser } from '~/composables/useAuthUser'
import { getRenstraDefaultYear } from '@/utils/masterSasaranDisplay'
import { compileLaporanTahunanData, type LaporanTahunanCompileResult } from '@/utils/laporanTahunanCompile'
import {
  buildLaporanTahunanSnapshot,
  serializeLaporanTahunanSnapshot,
} from '@/utils/laporanTahunanSnapshot'
import { buildTugasFungsiStrukturFromMaster } from '@/utils/laporanUnitOrganisasi'
import {
  validateLaporanTahunanDocument,
  documentCanSubmit,
} from '@/utils/laporanTahunanValidation'
import LaporanLampiranPanel from '@/components/laporan/LaporanLampiranPanel.vue'

const route = useRoute()
const router = useRouter()
const { authUser } = useAuthUser()

const authUnitKerja = computed(() => (authUser.value?.unit_kerja || '').trim())
const authUnitKerjaId = computed(() => {
  const id = Number(authUser.value?.unit_kerja_id ?? 0)
  return Number.isFinite(id) && id > 0 ? id : null
})
const tahun = computed(() => Number(getRenstraDefaultYear()))

const form = ref({
  ringkasanEksekutif: '',
  kataPengantar: '',
  latarBelakang: '',
  tugasFungsiStruktur: '',
  kesimpulan: '',
  langkahStrategis: '',
  lampiranFiles: [] as { name: string; url: string }[],
})

const draftKey = computed(() => `draft_laporan_tahunan_${authUnitKerja.value}_${tahun.value}`)
const loadingKesiapan = ref(true)
const submitting = ref(false)

const kesiapan = ref<LaporanTahunanCompileResult>({
  pkRows: [],
  capaianTw4Rows: [],
  summary: { pkDisetujui: 0, pemantauanTw4Disetujui: 0 },
  dataSource: 'kosong',
  tw4LaporanId: null,
  tw4LaporanStatus: '',
  canSubmitTahunan: false,
  statusMessage: '',
})
let lastCompiled: LaporanTahunanCompileResult | null = null

async function refreshKesiapan() {
  if (!authUnitKerja.value) return
  loadingKesiapan.value = true
  try {
    lastCompiled = await compileLaporanTahunanData({
      tahun: tahun.value,
      unitKerja: authUnitKerja.value,
      unitKerjaId: authUnitKerjaId.value,
    })
    kesiapan.value = lastCompiled
  } finally {
    loadingKesiapan.value = false
  }
}

async function prefillOrganisasi() {
  if (form.value.tugasFungsiStruktur.trim().length >= 10) return
  const blok = await buildTugasFungsiStrukturFromMaster({
    unitKerjaId: authUnitKerjaId.value,
    unitKerjaNama: authUnitKerja.value,
  })
  if (blok.trim()) form.value.tugasFungsiStruktur = blok
}

function loadDraft() {
  try {
    const d = JSON.parse(localStorage.getItem(draftKey.value) || '{}')
    Object.assign(form.value, d)
  } catch {
    /* ignore */
  }
}

function persistDraft() {
  localStorage.setItem(draftKey.value, JSON.stringify(form.value))
}

function saveDraft() {
  persistDraft()
  alert('Draft tersimpan secara lokal.')
}

function bukaPreview() {
  persistDraft()
  void router.push(`/${route.params.slug}/laporan/kinerja-tahunan/preview?mode=draft`)
}

async function submitReport() {
  await refreshKesiapan()
  if (!lastCompiled?.canSubmitTahunan) {
    alert(
      lastCompiled?.statusMessage ||
        'Lengkapi PK disetujui dan pemantauan Triwulan IV yang telah disetujui verifikator untuk tahun ini.',
    )
    return
  }
  const issues = validateLaporanTahunanDocument({
    manual: form.value,
    pkRows: lastCompiled.pkRows,
    capaianTw4Rows: lastCompiled.capaianTw4Rows,
  })
  if (!documentCanSubmit(issues)) {
    const first = issues.find((i) => i.severity === 'error')
    alert(first?.message ?? 'Lengkapi bagian wajib sebelum mengajukan.')
    return
  }
  if (issues.some((i) => i.severity === 'warning') && !confirm('Ada peringatan kelengkapan data. Tetap ajukan laporan?')) {
    return
  }
  submitting.value = true
  try {
    const snapshot = buildLaporanTahunanSnapshot({
      tahun: tahun.value,
      pkRows: lastCompiled.pkRows,
      capaianTw4Rows: lastCompiled.capaianTw4Rows,
      summary: lastCompiled.summary,
    })
    const res = await $fetch<{ data?: { id: number } }>('/api/laporan-kinerja-tahunan', {
      method: 'POST',
      body: {
        tahun: tahun.value,
        unitKerja: authUnitKerja.value,
        ringkasanEksekutif: form.value.ringkasanEksekutif,
        kataPengantar: form.value.kataPengantar,
        latarBelakang: form.value.latarBelakang,
        tugasFungsiStruktur: form.value.tugasFungsiStruktur,
        kesimpulan: form.value.kesimpulan,
        langkahStrategis: form.value.langkahStrategis,
        lampiranUrl: JSON.stringify(form.value.lampiranFiles),
        snapshotCapaian: serializeLaporanTahunanSnapshot(snapshot),
        status: 'Submitted',
      },
    })
    localStorage.removeItem(draftKey.value)
    const reportId = res?.data?.id
    if (reportId) {
      await router.push(`/${route.params.slug}/laporan/kinerja-tahunan/preview?id=${reportId}`)
    } else {
      await router.push(`/${route.params.slug}/laporan/kinerja-tahunan`)
    }
  } catch {
    alert('Gagal mengajukan. Pastikan migrasi 0046 dan backend aktif.')
  } finally {
    submitting.value = false
  }
}

onMounted(async () => {
  loadDraft()
  await refreshKesiapan()
  await prefillOrganisasi()
})
watch(authUnitKerja, () => {
  void refreshKesiapan()
  void prefillOrganisasi()
})
</script>