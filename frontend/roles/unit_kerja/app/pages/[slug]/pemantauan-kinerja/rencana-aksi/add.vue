<template>
  <div class="max-w-6xl mx-auto pb-20 space-y-8">
    <!-- Header Section -->
    <div class="flex items-center justify-between px-2">
      <div class="flex items-start gap-4">
        <div class="p-3 bg-blue-100 rounded-2xl text-[#2663A3]">
          <IconChartBar :size="28" stroke-width="2.5" />
        </div>
        <div>
          <h1 class="text-2xl font-black text-slate-900 tracking-tight">Pemantauan: Input Rencana Aksi</h1>
          <p class="text-slate-500 font-medium text-sm mt-0.5">
            Pelaporan progres aktivitas berdasarkan rencana aksi yang telah disusun.
          </p>
        </div>
      </div>
      <div class="px-4 py-1.5 bg-blue-50 border border-blue-200 rounded-full">
        <span class="text-[10px] font-black uppercase tracking-widest text-[#2663A3]">{{ isSuperAdmin ? 'Super Admin' : 'User Kerja' }}</span>
      </div>
    </div>

    <form @submit.prevent="handleSubmit" class="space-y-6">
      <div class="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden transition-all hover:shadow-md">
        <div class="px-6 py-4 bg-slate-50 border-b border-slate-100 flex items-center gap-3">
          <IconFileText :size="20" class="text-slate-500" stroke-width="2.5" />
          <h2 class="text-slate-700 font-bold text-sm uppercase tracking-wider">Formulir Pemantauan Rencana Aksi</h2>
        </div>

        <table class="w-full text-sm border-collapse">
          <tbody>
            <!-- 1. Unit Kerja -->
            <tr class="border-b border-slate-100">
              <td class="w-1/4 px-8 py-5 bg-slate-50/50 font-bold text-slate-700">1. Unit Kerja <span class="text-red-500">*</span></td>
              <td class="px-8 py-5">
                <div class="relative max-w-xl">
                  <select
                    v-model="form.unitKerjaId"
                    required
                    :disabled="!canPickUnit"
                    class="w-full appearance-none bg-white border-2 border-slate-200 rounded-xl px-4 py-2.5 font-medium text-slate-700 focus:outline-none focus:border-[#2663A3] transition-all disabled:bg-slate-50 disabled:text-slate-500"
                  >
                    <option :value="null" disabled>-- Pilih Unit Kerja --</option>
                    <option v-for="u in unitPickerList" :key="u.id" :value="u.id">{{ u.nama }}</option>
                  </select>
                  <IconChevronDown class="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" :size="18" />
                </div>
              </td>
            </tr>

            <!-- 2. Sasaran Program -->
            <tr class="border-b border-slate-100">
              <td class="w-1/4 px-8 py-5 bg-slate-50/50 font-bold text-slate-700">2. Sasaran Program <span class="text-red-500">*</span></td>
              <td class="px-8 py-5">
                <div class="relative max-w-2xl">
                  <select
                    v-model="form.sasaranProgramId"
                    required
                    :disabled="!form.unitKerjaId"
                    class="w-full appearance-none bg-white border-2 border-slate-200 rounded-xl px-4 py-2.5 font-medium text-slate-700 focus:outline-none focus:border-[#2663A3] transition-all disabled:bg-slate-50"
                  >
                    <option :value="null" disabled>-- Pilih Sasaran Program --</option>
                    <option v-for="sp in uniqueSasaranProgram" :key="sp.id" :value="sp.id">{{ sp.label }}</option>
                  </select>
                  <IconChevronDown class="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" :size="18" />
                </div>
              </td>
            </tr>

            <!-- 3. Indikator Kinerja (Auto-pull list) -->
            <tr class="border-b border-slate-100">
              <td class="w-1/4 px-8 py-5 bg-slate-50/50 font-bold text-slate-700">3. Indikator Kinerja Program (Tarik Otomatis)</td>
              <td class="px-8 py-5">
                <div v-if="filteredIndikators.length > 0" class="space-y-2">
                  <div v-for="(ind, i) in filteredIndikators" :key="i" class="px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-700 flex items-center gap-2">
                    <div class="w-1.5 h-1.5 rounded-full bg-blue-500"></div>
                    <span>{{ ind }}</span>
                  </div>
                </div>
                <div v-else class="text-slate-400 italic font-medium">
                  Belum ada indikator yang ditarik. Silakan pilih Sasaran Program terlebih dahulu.
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- 4. Rencana Kegiatan Dinamis Table Layout -->
      <div v-if="form.sasaranProgramId" class="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div class="px-6 py-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
          <div class="flex items-center gap-3">
            <IconClipboardList :size="20" class="text-slate-500" stroke-width="2.5" />
            <h2 class="text-slate-700 font-bold text-sm uppercase tracking-wider">Daftar Rencana Kegiatan & Keterangan</h2>
          </div>
          <div class="px-3 py-1 bg-blue-50 border border-blue-200 rounded-lg">
            <span class="text-[10px] font-bold text-[#2663A3] uppercase">Jumlah: {{ filteredRencanaAksi.length }} Kegiatan</span>
          </div>
        </div>

        <div v-if="filteredRencanaAksi.length > 0" class="overflow-x-auto">
          <table class="w-full text-sm border-collapse text-left">
            <thead>
              <tr class="border-b border-slate-200 bg-slate-50/50 text-slate-500 uppercase text-[10px] font-black tracking-wider">
                <th class="px-6 py-4 text-center w-12">No</th>
                <th class="px-6 py-4 w-1/3">Rencana Kegiatan (Aksi)</th>
                <th class="px-6 py-4 w-24 text-center">Target</th>
                <th class="px-6 py-4 w-28 text-center">Realisasi <span class="text-red-500">*</span></th>
                <th class="px-6 py-4">Keterangan Rencana Kegiatan (Min 100 Karakter) <span class="text-red-500">*</span></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(ra, idx) in filteredRencanaAksi" :key="ra.id" class="border-b border-slate-100 hover:bg-slate-50/30 transition-all">
                <td class="px-6 py-4 text-center font-bold text-slate-400">{{ idx + 1 }}</td>
                <td class="px-6 py-4">
                  <div class="font-bold text-slate-800 leading-normal">{{ ra.rencanaAksi }}</div>
                  <div class="text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-tight">Indikator: {{ ra.indikator }}</div>
                </td>
                <td class="px-6 py-4 text-center font-black text-slate-700">{{ ra.target || 0 }}</td>
                <td class="px-6 py-4">
                  <input
                    v-model="form.realisasiMap[ra.id]"
                    type="text"
                    required
                    maxlength="20"
                    class="w-full max-w-[6rem] mx-auto block bg-white border-2 border-slate-200 rounded-xl px-3 py-2 font-bold text-[#2663A3] text-center focus:outline-none focus:border-[#2663A3]"
                    placeholder="0"
                  />
                </td>
                <td class="px-6 py-4 space-y-2">
                  <textarea
                    v-model="form.keteranganMap[ra.id]"
                    required
                    maxlength="800"
                    rows="3"
                    class="w-full bg-white border-2 border-slate-200 rounded-xl px-4 py-2.5 font-medium text-slate-700 focus:outline-none focus:border-[#2663A3] transition-all"
                    placeholder="Tuliskan keterangan progres rencana kegiatan ini..."
                  ></textarea>
                  <div class="flex justify-between items-center px-1">
                    <span :class="(form.keteranganMap[ra.id] || '').length < 100 ? 'text-red-500 font-bold' : 'text-slate-400 font-bold'" class="text-[10px] uppercase tracking-widest">
                      {{ (form.keteranganMap[ra.id] || '').length }} / 800 Karakter (Min. 100)
                    </span>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div v-else class="p-12 text-center text-slate-400 font-medium text-sm">
          Belum ada rencana aksi untuk sasaran program yang dipilih.
        </div>
      </div>

      <div
        v-if="filteredRencanaAksi.length"
        class="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden px-8 py-6 space-y-4"
      >
        <h3 class="text-sm font-bold text-slate-700 uppercase tracking-wider m-0">Analisa capaian (berlaku untuk semua baris)</h3>
        <div>
          <label class="text-xs font-bold text-slate-600">Analisa pencapaian <span class="text-red-500">*</span></label>
          <textarea
            v-model="form.analisaPencapaian"
            required
            maxlength="500"
            rows="3"
            class="mt-1 w-full bg-white border-2 border-slate-200 rounded-xl px-4 py-2.5 text-sm"
            placeholder="Min. 100 karakter"
          />
        </div>
        <div>
          <label class="text-xs font-bold text-slate-600">Analisa permasalahan <span class="text-red-500">*</span></label>
          <textarea
            v-model="form.analisaPermasalahan"
            required
            maxlength="500"
            rows="3"
            class="mt-1 w-full bg-white border-2 border-slate-200 rounded-xl px-4 py-2.5 text-sm"
            placeholder="Min. 100 karakter"
          />
        </div>
      </div>

      <!-- Action Buttons -->
      <div class="flex items-center justify-end gap-4 pt-4">
        <button
          type="button"
          @click="router.push(`/${route.params.slug}/pemantauan-kinerja/rencana-aksi`)"
          class="px-8 py-3.5 rounded-2xl border-2 border-slate-200 text-slate-500 font-bold text-sm hover:bg-slate-50 transition-all flex items-center gap-2"
        >
          <IconX :size="18" /> Batal
        </button>
        <button
          type="submit"
          :disabled="submitting || !isFormValid"
          class="px-8 py-3.5 rounded-2xl bg-[#2663A3] text-white font-bold text-sm hover:bg-blue-700 shadow-lg shadow-blue-200 transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <IconDeviceFloppy v-if="!submitting" :size="18" />
          <div v-else class="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
          Simpan Pemantauan
        </button>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'dashboard' })

import { ref, computed, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { IconChartBar, IconFileText, IconChevronDown, IconX, IconDeviceFloppy, IconClipboardList } from '@tabler/icons-vue'
import { useAuthUser } from '~/composables/useAuthUser'
import { useToast } from '#imports'
import { spOptionsForPemantauanProgram } from '@/utils/pemantauanCascadeForm'
import { parseRencanaAksiApiList } from '@/utils/masterRencanaAksiRows'
import { extractApiErrorMessage } from '~/utils/apiErrorMessage'
import { normalizeUnitList, unitsForSasaranKegiatan } from '@/utils/sasaranUnitFilter'
import {
  canPickPemantauanUnit,
  coerceSelectId,
  findUnitIdForAuthUser,
  normalizeRoleSlug,
  pemantauanMasterApiUrl,
  unitNameById,
} from '@/utils/pemantauanCascadeForm'

const router = useRouter()
const route = useRoute()
const toast = useToast()
const submitting = ref(false)
const { authUser, role } = useAuthUser()

const { data: unitListRaw } = useFetch<any[]>('/api/unit-kerja', { lazy: true, default: () => [] })
const { data: raPlanning } = useFetch<any[]>('/api/rencana-aksi', { lazy: true, default: () => [] })

const unitList = computed(() => normalizeUnitList(unitListRaw.value))
const unitPickerList = computed(() => {
  const eselon2 = unitsForSasaranKegiatan(unitList.value)
  const list = eselon2.length ? eselon2 : unitList.value
  return [...list].sort((a, b) =>
    String(a.nama ?? '').localeCompare(String(b.nama ?? ''), 'id', { sensitivity: 'base' }),
  )
})

const roleSlug = computed(() => normalizeRoleSlug(role.value))
const canPickUnit = computed(() => canPickPemantauanUnit(roleSlug.value))
const isSuperAdmin = computed(() => roleSlug.value === 'super_admin')
const userUnitKerjaId = computed(() => findUnitIdForAuthUser(unitListRaw.value, authUser.value))

const form = ref({
  unitKerjaId: null as number | null,
  sasaranProgramId: null as number | null,
  keteranganMap: {} as Record<number, string>,
  realisasiMap: {} as Record<number, string>,
  analisaPencapaian: '',
  analisaPermasalahan: '',
})

watch([userUnitKerjaId, canPickUnit], () => {
  if (!canPickUnit.value && userUnitKerjaId.value != null) {
    form.value.unitKerjaId = userUnitKerjaId.value
  }
}, { immediate: true })

watch(
  () => form.value.unitKerjaId,
  (v, prev) => {
    const n = coerceSelectId(v)
    if (n !== v) {
      form.value.unitKerjaId = n
      return
    }
    if (coerceSelectId(prev) !== n) form.value.sasaranProgramId = null
  },
)

watch(
  () => form.value.sasaranProgramId,
  (v) => {
    const n = coerceSelectId(v)
    if (n !== v) form.value.sasaranProgramId = n
  },
)

const selectedUnitName = computed(() => unitNameById(unitListRaw.value, form.value.unitKerjaId))

const spApiUrl = computed(() => pemantauanMasterApiUrl('sasaran-program', form.value.unitKerjaId))
const skApiUrl = computed(() => pemantauanMasterApiUrl('sasaran-kegiatan', form.value.unitKerjaId))

const { data: spMaster } = useFetch<any>(() => spApiUrl.value, {
  lazy: true,
  default: () => [],
  watch: [spApiUrl],
})
const { data: skMaster } = useFetch<any>(() => skApiUrl.value, {
  lazy: true,
  default: () => [],
  watch: [skApiUrl],
})
const { data: spFallback } = useFetch<any>('/api/sasaran-program', { lazy: true, default: () => [] })
const { data: skFallback } = useFetch<any>('/api/sasaran-kegiatan', { lazy: true, default: () => [] })

const spSource = computed(() => {
  const local = spMaster.value
  if (Array.isArray(local) && local.length) return local
  return spFallback.value ?? []
})
const skSource = computed(() => {
  const local = skMaster.value
  if (Array.isArray(local) && local.length) return local
  return skFallback.value ?? []
})

const uniqueSasaranProgram = computed(() =>
  spOptionsForPemantauanProgram(
    spSource.value,
    skSource.value,
    form.value.unitKerjaId,
    unitList.value,
  ),
)

const filteredIndikators = computed(() => {
  const spId = coerceSelectId(form.value.sasaranProgramId)
  if (spId == null) return []
  const seen = new Set<string>()
  const out: string[] = []
  for (const ra of parseRencanaAksiApiList(raPlanning.value)) {
    const raSp = coerceSelectId(ra.sasaranProgramId ?? ra.sasaran_program_id)
    if (raSp !== spId) continue
    const unit = selectedUnitName.value.trim().toLowerCase()
    if (unit) {
      const raUnit = String(ra.unit_kerja ?? ra.unitKerjaNama ?? '').trim().toLowerCase()
      if (raUnit && raUnit !== unit && !raUnit.includes(unit) && !unit.includes(raUnit)) continue
    }
    const name = String(ra.indikatorNama ?? ra.indikator_ringkasan ?? '').trim()
    if (!name || seen.has(name)) continue
    seen.add(name)
    out.push(name)
  }
  return out
})

const filteredRencanaAksi = computed(() => {
  const spId = coerceSelectId(form.value.sasaranProgramId)
  if (spId == null) return []
  const unit = selectedUnitName.value.trim().toLowerCase()
  return parseRencanaAksiApiList(raPlanning.value)
    .filter((ra) => {
      const raSp = coerceSelectId(ra.sasaranProgramId ?? ra.sasaran_program_id)
      if (raSp !== spId) return false
      if (!unit) return true
      const raUnit = String(ra.unit_kerja ?? ra.unitKerjaNama ?? '').trim().toLowerCase()
      if (!raUnit) return true
      return raUnit === unit || raUnit.includes(unit) || unit.includes(raUnit)
    })
    .map((ra) => ({
      id: Number(ra.id),
      rencanaAksi: String(ra.rencanaAksiNama ?? ra.nama_rencana_aksi ?? '—'),
      indikator: String(ra.indikatorNama ?? ra.indikator_ringkasan ?? '—'),
      target: ra.target,
    }))
})

watch(filteredRencanaAksi, (newList) => {
  for (const ra of newList) {
    if (form.value.keteranganMap[ra.id] === undefined) form.value.keteranganMap[ra.id] = ''
    if (form.value.realisasiMap[ra.id] === undefined) form.value.realisasiMap[ra.id] = ''
  }
}, { immediate: true })

const isFormValid = computed(() => {
  if (filteredRencanaAksi.value.length === 0) return false
  if (form.value.analisaPencapaian.trim().length < 100) return false
  if (form.value.analisaPermasalahan.trim().length < 100) return false
  return filteredRencanaAksi.value.every((ra) => {
    const ket = String(form.value.keteranganMap[ra.id] || '').trim()
    const real = String(form.value.realisasiMap[ra.id] || '').trim()
    return ket.length >= 100 && ket.length <= 800 && /^\d+$/.test(real) && real.length <= 20
  })
})

const handleSubmit = async () => {
  if (!isFormValid.value || submitting.value) return
  submitting.value = true
  try {
    const analisaPencapaian = form.value.analisaPencapaian.trim()
    const analisaPermasalahan = form.value.analisaPermasalahan.trim()
    const submitPromises = filteredRencanaAksi.value.map((ra) =>
      $fetch('/api/pemantauan-rencana-aksi', {
        method: 'POST',
        body: {
          rencanaAksiId: ra.id,
          realisasi: form.value.realisasiMap[ra.id],
          analisaPencapaian,
          analisaPermasalahan,
          keterangan: form.value.keteranganMap[ra.id] || '',
        },
      }),
    )

    await Promise.all(submitPromises)
    toast.success('Pemantauan rencana aksi berhasil disimpan.')
    router.push(`/${route.params.slug}/pemantauan-kinerja/rencana-aksi`)
  } catch (error) {
    console.error('Error saving pemantauan rencana aksi:', error)
    toast.error(extractApiErrorMessage(error, 'Gagal menyimpan pemantauan. Periksa data dan koneksi.'))
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
table tr:last-child {
  border-bottom: none;
}
</style>
