<template>
  <div class="max-w-5xl mx-auto pb-20 space-y-8">
    <!-- Header Section -->
    <div class="flex items-center justify-between px-2">
      <div class="flex items-start gap-4">
        <div class="p-3 bg-blue-100 rounded-2xl text-[#2663A3]">
          <IconChartBar :size="28" stroke-width="2.5" />
        </div>
        <div>
          <h1 class="text-2xl font-black text-slate-900 tracking-tight">Pemantauan: Input Capaian Kegiatan</h1>
          <p class="text-slate-500 font-medium text-sm mt-0.5">
            Pelaporan realisasi kinerja berdasarkan target yang telah ditetapkan dalam Renstra.
          </p>
        </div>
      </div>
      <div class="px-4 py-1.5 bg-blue-50 border border-blue-200 rounded-full">
        <span class="text-[10px] font-black uppercase tracking-widest text-[#2663A3]">{{ role }}</span>
      </div>
    </div>

    <form @submit.prevent="handleSubmit" class="space-y-6">
      <div class="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden transition-all hover:shadow-md">
        <div class="px-6 py-4 bg-slate-50 border-b border-slate-100 flex items-center gap-3">
          <IconFileText :size="20" class="text-slate-500" stroke-width="2.5" />
          <h2 class="text-slate-700 font-bold text-sm uppercase tracking-wider">Formulir Pelaporan Capaian Kegiatan</h2>
        </div>

        <table class="w-full text-sm border-collapse">
          <tbody>
            <!-- 0. Unit Kerja -->
            <tr class="border-b border-slate-100">
              <td class="w-1/4 px-8 py-5 bg-slate-50/50 font-bold text-slate-700">1. Unit Kerja <span class="text-red-500">*</span></td>
              <td class="px-8 py-5">
                <div class="relative max-w-xl">
                  <select
                    v-model="form.unitKerjaId"
                    required
                    :disabled="!canPickUnit"
                    class="w-full appearance-none bg-white border-2 border-slate-200 rounded-xl px-4 py-2.5 font-medium text-slate-700 focus:outline-none focus:border-[#2663A3] transition-all disabled:bg-slate-100 disabled:text-slate-400"
                  >
                    <option :value="null" disabled>-- Pilih Unit Kerja --</option>
                    <option v-for="u in unitPickerList" :key="u.id" :value="u.id">{{ u.nama }}</option>
                  </select>
                  <IconChevronDown class="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" :size="18" />
                </div>
              </td>
            </tr>

            <!-- 1. Sasaran Kegiatan -->
            <tr class="border-b border-slate-100">
              <td class="w-1/4 px-8 py-5 bg-slate-50/50 font-bold text-slate-700">2. Sasaran Kegiatan <span class="text-red-500">*</span></td>
              <td class="px-8 py-5">
                <div class="relative max-w-2xl">
                  <select
                    v-model="form.sasaranKegiatanId"
                    required
                    :disabled="!form.unitKerjaId"
                    class="w-full appearance-none bg-white border-2 border-slate-200 rounded-xl px-4 py-2.5 font-medium text-slate-700 focus:outline-none focus:border-[#2663A3] transition-all disabled:bg-slate-50"
                  >
                    <option :value="null" disabled>-- Pilih Sasaran Kegiatan --</option>
                    <option v-for="sk in uniqueSasaranKegiatan" :key="sk.id" :value="sk.id">{{ sk.label }}</option>
                  </select>
                  <IconChevronDown class="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" :size="18" />
                </div>
              </td>
            </tr>

            <!-- 2. Indikator Kinerja -->
            <tr class="border-b border-slate-100">
              <td class="w-1/4 px-8 py-5 bg-slate-50/50 font-bold text-slate-700">3. Indikator Kinerja (SK.xx.xx) <span class="text-red-500">*</span></td>
              <td class="px-8 py-5">
                <div class="relative max-w-2xl">
                  <select
                    v-model="form.indikatorId"
                    required
                    :disabled="!form.sasaranKegiatanId"
                    class="w-full appearance-none bg-white border-2 border-slate-200 rounded-xl px-4 py-2.5 font-medium text-slate-700 focus:outline-none focus:border-[#2663A3] transition-all disabled:bg-slate-50 disabled:border-slate-100 disabled:text-slate-400"
                  >
                    <option :value="null" disabled>-- Pilih Indikator --</option>
                    <option v-for="ind in filteredIndikators" :key="ind.id" :value="ind.id">{{ ind.nama }}</option>
                  </select>
                  <IconChevronDown class="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" :size="18" />
                </div>
              </td>
            </tr>

            <!-- 3. Indikator KIK -->
            <tr class="border-b border-slate-100">
              <td class="w-1/4 px-8 py-5 bg-slate-50/50 font-bold text-slate-700 italic">4. Indikator KIK</td>
              <td class="px-8 py-5">
                <div class="relative max-w-2xl">
                  <select
                    v-model="form.kikId"
                    :disabled="!availableKiks.length"
                    class="w-full appearance-none bg-white border-2 border-slate-200 rounded-xl px-4 py-2.5 font-medium text-slate-700 focus:outline-none focus:border-[#2663A3] transition-all disabled:bg-slate-50 disabled:border-slate-100 disabled:text-slate-400"
                  >
                    <option :value="null">-- Tidak Ada KIK / Pilih KIK --</option>
                    <option v-for="kik in availableKiks" :key="kik.id" :value="kik.id">{{ kik.nama }}</option>
                  </select>
                  <IconChevronDown class="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" :size="18" />
                </div>
              </td>
            </tr>

            <tr class="border-b border-slate-100">
              <td class="w-1/4 px-8 py-5 bg-slate-50/50 font-bold text-slate-700">5. Tahun Renstra</td>
              <td class="px-8 py-5">
                <select
                  v-model="selectedYear"
                  class="max-w-xs w-full appearance-none bg-white border-2 border-slate-200 rounded-xl px-4 py-2.5 font-medium text-slate-700 focus:outline-none focus:border-[#2663A3]"
                >
                  <option v-for="y in renstraYears" :key="y" :value="String(y)">{{ y }}</option>
                </select>
              </td>
            </tr>
            <tr class="border-b border-slate-100">
              <td class="w-1/4 px-8 py-5 bg-slate-50/50 font-bold text-slate-700">6. Target (Master)</td>
              <td class="px-8 py-5">
                <PemantauanTargetField
                  :target="selectedTarget"
                  :satuan="selectedSatuan"
                  :tahun="Number(selectedYear)"
                />
              </td>
            </tr>

            <tr class="border-b border-slate-100">
              <td class="w-1/4 px-8 py-5 bg-slate-50/50 font-bold text-slate-700">7. Realisasi <span class="text-red-500">*</span></td>
              <td class="px-8 py-5">
                <input
                  v-model="form.realisasi"
                  @input="form.realisasi = form.realisasi.replace(/\D/g, '').slice(0, 20)"
                  type="text"
                  required
                  maxlength="20"
                  class="w-full md:w-1/3 bg-white border-2 border-slate-200 rounded-xl px-4 py-2.5 font-bold text-[#2663A3] focus:outline-none focus:border-[#2663A3] transition-all placeholder:font-normal"
                  placeholder="Input Realisasi"
                />
                <p class="text-[11px] font-medium text-slate-400 mt-1.5 ml-1">* Hanya menerima angka bulat (tanpa titik/koma/desimal)</p>
              </td>
            </tr>

            <tr class="border-b border-slate-100">
              <td class="w-1/4 px-8 py-5 bg-slate-50/50 font-bold text-slate-700 align-top pt-8">8. Analisa Pencapaian <span class="text-red-500">*</span></td>
              <td class="px-8 py-8 space-y-3">
                <textarea
                  v-model="form.analisaPencapaian"
                  required
                  maxlength="500"
                  rows="4"
                  class="w-full bg-white border-2 border-slate-200 rounded-2xl px-4 py-3 font-medium text-slate-700 focus:outline-none focus:border-[#2663A3] transition-all"
                  placeholder="Tuliskan analisa pencapaian (min. 100 karakter)..."
                ></textarea>
                <div class="flex justify-between items-center px-1">
                  <span :class="form.analisaPencapaian.length < 100 ? 'text-red-500 font-bold' : 'text-slate-400 font-bold'" class="text-[10px] uppercase tracking-widest">
                    {{ form.analisaPencapaian.length }} / 500 Karakter (Min. 100)
                  </span>
                </div>
              </td>
            </tr>

            <tr class="border-b border-slate-100">
              <td class="w-1/4 px-8 py-5 bg-slate-50/50 font-bold text-slate-700 italic">9. Realisasi KIK</td>
              <td class="px-8 py-5">
                <input
                  v-model="form.realisasiKik"
                  :disabled="!form.kikId"
                  type="text"
                  maxlength="20"
                  class="w-full md:w-1/3 bg-white border-2 border-slate-200 rounded-xl px-4 py-2.5 font-bold text-slate-700 focus:outline-none focus:border-[#2663A3] transition-all disabled:bg-slate-50 disabled:border-slate-100"
                  placeholder="Input Realisasi KIK"
                />
              </td>
            </tr>

            <tr>
              <td class="w-1/4 px-8 py-5 bg-slate-50/50 font-bold text-slate-700 align-top pt-8">10. Analisa Permasalahan <span class="text-red-500">*</span></td>
              <td class="px-8 py-8 space-y-3">
                <textarea
                  v-model="form.analisaPermasalahan"
                  required
                  maxlength="500"
                  rows="4"
                  class="w-full bg-white border-2 border-slate-200 rounded-2xl px-4 py-3 font-medium text-slate-700 focus:outline-none focus:border-[#2663A3] transition-all"
                  placeholder="Tuliskan analisa permasalahan (min. 100 karakter)..."
                ></textarea>
                <div class="flex justify-between items-center px-1">
                  <span :class="form.analisaPermasalahan.length < 100 ? 'text-red-500 font-bold' : 'text-slate-400 font-bold'" class="text-[10px] uppercase tracking-widest">
                    {{ form.analisaPermasalahan.length }} / 500 Karakter (Min. 100)
                  </span>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Action Buttons -->
      <div class="flex items-center justify-end gap-4 pt-4">
        <button
          type="button"
          @click="router.push(`/${route.params.slug}/pemantauan-kinerja/sasaran-kegiatan`)"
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
          Simpan Laporan Kegiatan
        </button>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'dashboard' })

import { ref, computed, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { IconChartBar, IconFileText, IconChevronDown, IconX, IconDeviceFloppy } from '@tabler/icons-vue'
import { useAuthUser } from '~/composables/useAuthUser'
import { useToast } from '#imports'
import PemantauanTargetField from '@/components/pemantauan/PemantauanTargetField.vue'
import { extractApiErrorMessage } from '~/utils/apiErrorMessage'
import { normalizeUnitList, unitsForSasaranKegiatan } from '@/utils/sasaranUnitFilter'
import {
  RENSTRA_MONITORING_YEARS,
  canPickPemantauanUnit,
  coerceSelectId,
  defaultRenstraMonitoringYear,
  findUnitIdForAuthUser,
  indikatorKegiatanOptionsForSk,
  indikatorOptionsFromKinerjaApi,
  mergeIndikatorOptions,
  normalizeRoleSlug,
  pemantauanMasterApiUrl,
  prepareSkMasterRows,
  prepareSkRowsForPemantauan,
  skOptionsForPemantauanKegiatan,
  targetForMonitoringYear,
} from '@/utils/pemantauanCascadeForm'

const router = useRouter()
const route = useRoute()
const toast = useToast()
const submitting = ref(false)
const { authUser, role } = useAuthUser()

const { data: unitListRaw } = useFetch<any[]>('/api/unit-kerja', { lazy: true, default: () => [] })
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
const userUnitKerjaId = computed(() => findUnitIdForAuthUser(unitListRaw.value, authUser.value))

const selectedYear = ref(String(defaultRenstraMonitoringYear()))
const renstraYears = RENSTRA_MONITORING_YEARS

const form = ref({
  unitKerjaId: null as number | null,
  sasaranKegiatanId: null as number | null,
  indikatorId: null as number | null,
  kikId: null as number | null,
  realisasi: '',
  realisasiKik: '',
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
    if (coerceSelectId(prev) !== n) {
      form.value.sasaranKegiatanId = null
      form.value.indikatorId = null
    }
  },
)

watch(
  () => form.value.sasaranKegiatanId,
  (v, prev) => {
    const n = coerceSelectId(v)
    if (n !== v) {
      form.value.sasaranKegiatanId = n
      return
    }
    if (coerceSelectId(prev) !== n) form.value.indikatorId = null
  },
)

watch(
  () => form.value.indikatorId,
  (v) => {
    const n = coerceSelectId(v)
    if (n !== v) form.value.indikatorId = n
  },
)

const skApiUrl = computed(() =>
  pemantauanMasterApiUrl('sasaran-kegiatan', form.value.unitKerjaId ?? userUnitKerjaId.value),
)

const { data: skMaster } = useFetch<any>(() => skApiUrl.value, {
  lazy: true,
  default: () => [],
  watch: [skApiUrl],
})
const { data: skFallback } = useFetch<any>('/api/sasaran-kegiatan', { lazy: true, default: () => [] })

const activeUnitId = computed(() => form.value.unitKerjaId ?? userUnitKerjaId.value)

const skSource = computed(() => {
  const local = skMaster.value
  if (Array.isArray(local) && local.length) return local
  return skFallback.value ?? []
})

const skRowsAll = computed(() => {
  const pem = prepareSkRowsForPemantauan(skSource.value)
  const master = prepareSkMasterRows(skSource.value)
  return pem.length ? pem : master
})

const uniqueSasaranKegiatan = computed(() =>
  skOptionsForPemantauanKegiatan(skSource.value, activeUnitId.value, unitList.value),
)

const indikatorApiUrl = computed(() => {
  const skId = coerceSelectId(form.value.sasaranKegiatanId)
  return skId != null ? `/api/indikator-kinerja?sk_id=${skId}` : null
})
const { data: indikatorApiRows } = useFetch<any>(() => indikatorApiUrl.value, {
  lazy: true,
  default: () => [],
  watch: [indikatorApiUrl],
})

const filteredIndikators = computed(() =>
  mergeIndikatorOptions(
    indikatorKegiatanOptionsForSk(
      skRowsAll.value,
      form.value.sasaranKegiatanId,
      Number(selectedYear.value),
    ),
    indikatorOptionsFromKinerjaApi(indikatorApiRows.value),
  ),
)

const availableKiks = computed<{ id: number; nama: string }[]>(() => [])

const selectedIndikator = computed(() =>
  filteredIndikators.value.find((i) => coerceSelectId(i.id) === coerceSelectId(form.value.indikatorId)),
)

const selectedTarget = computed(() =>
  targetForMonitoringYear(selectedIndikator.value, Number(selectedYear.value)),
)

const selectedSatuan = computed(() => selectedIndikator.value?.satuan ?? '')

const isFormValid = computed(() => {
  const realisasiVal = form.value.realisasi.trim()
  return (
    form.value.unitKerjaId &&
    form.value.sasaranKegiatanId &&
    form.value.indikatorId &&
    realisasiVal &&
    /^\d+$/.test(realisasiVal) &&
    realisasiVal.length <= 20 &&
    form.value.analisaPencapaian.length >= 100 &&
    form.value.analisaPencapaian.length <= 500 &&
    form.value.analisaPermasalahan.length >= 100 &&
    form.value.analisaPermasalahan.length <= 500
  )
})

const handleSubmit = async () => {
  if (!isFormValid.value || submitting.value) return
  submitting.value = true
  try {
    await $fetch('/api/pemantauan-kegiatan', {
      method: 'POST',
      body: {
        sasaranKegiatanId: form.value.sasaranKegiatanId,
        indikatorId: form.value.indikatorId,
        kikId: form.value.kikId,
        realisasi: form.value.realisasi,
        realisasiKik: form.value.realisasiKik,
        analisaPencapaian: form.value.analisaPencapaian,
        analisaPermasalahan: form.value.analisaPermasalahan
      }
    })
    toast.success('Laporan pemantauan sasaran kegiatan berhasil disimpan.')
    router.push(`/${route.params.slug}/pemantauan-kinerja/sasaran-kegiatan`)
  } catch (error) {
    console.error('Error saving:', error)
    toast.error(extractApiErrorMessage(error, 'Gagal menyimpan laporan. Periksa data dan koneksi.'))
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
