<template>
  <div class="max-w-5xl mx-auto pb-20 space-y-8">
    <div class="flex items-center justify-between px-2">
      <div class="flex items-start gap-4">
        <div class="p-3 bg-amber-100 rounded-2xl text-amber-700">
          <IconPencil :size="28" stroke-width="2.5" />
        </div>
        <div>
          <h1 class="text-2xl font-black text-slate-900 tracking-tight">Edit Laporan: Sasaran Kegiatan</h1>
          <p class="text-slate-500 font-medium text-sm mt-0.5">
            Perbarui realisasi dan analisa capaian kinerja kegiatan.
          </p>
        </div>
      </div>
      <NuxtLink
        :to="`/${route.params.slug}/pemantauan-kinerja/sasaran-kegiatan`"
        class="px-6 py-3 rounded-2xl border-2 border-slate-200 text-slate-500 font-bold text-sm hover:bg-slate-50 transition-all flex items-center gap-2"
      >
        <IconArrowLeft :size="18" /> Kembali
      </NuxtLink>
    </div>

    <div v-if="loading" class="p-20 text-center flex flex-col items-center gap-4">
      <div class="w-12 h-12 border-4 border-slate-100 border-t-[#2663A3] rounded-full animate-spin"></div>
      <p class="text-slate-400 font-bold text-xs uppercase tracking-widest">Memuat Data Laporan...</p>
    </div>

    <form v-else @submit.prevent="handleUpdate" class="space-y-6">
      <div class="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden transition-all hover:shadow-md">
        <div class="px-6 py-4 bg-slate-50 border-b border-slate-100 flex items-center gap-3">
          <IconFileText :size="20" class="text-slate-500" stroke-width="2.5" />
          <h2 class="text-slate-700 font-bold text-sm uppercase tracking-wider">Formulir Pembaruan Data</h2>
        </div>

        <table class="w-full text-sm border-collapse">
          <tbody>
            <tr class="border-b border-slate-100">
              <td class="w-1/4 px-8 py-5 bg-slate-50/50 font-bold text-slate-700">Unit Kerja</td>
              <td class="px-8 py-5 text-slate-600 font-medium">{{ meta.unitKerjaNama || '—' }}</td>
            </tr>
            <tr class="border-b border-slate-100">
              <td class="w-1/4 px-8 py-5 bg-slate-50/50 font-bold text-slate-700">Sasaran Kegiatan</td>
              <td class="px-8 py-5 text-slate-600 font-medium">{{ meta.sasaranText || '—' }}</td>
            </tr>
            <tr class="border-b border-slate-100">
              <td class="w-1/4 px-8 py-5 bg-slate-50/50 font-bold text-slate-700">Indikator Kinerja (SK.xx.xx)</td>
              <td class="px-8 py-5 text-slate-600 font-medium">{{ meta.indikatorNama || '—' }}</td>
            </tr>
            <tr class="border-b border-slate-100">
              <td class="w-1/4 px-8 py-5 bg-slate-50/50 font-bold text-slate-700 italic">Indikator KIK</td>
              <td class="px-8 py-5 text-slate-500">{{ meta.kikNama || '—' }}</td>
            </tr>
            <tr class="border-b border-slate-100">
              <td class="w-1/4 px-8 py-5 bg-slate-50/50 font-bold text-slate-700">Target (Master)</td>
              <td class="px-8 py-5">
                <PemantauanTargetField
                  :target="meta.targetValue"
                  :satuan="meta.satuan"
                  :tahun="meta.tahunRenstra"
                />
              </td>
            </tr>
            <tr class="border-b border-slate-100">
              <td class="w-1/4 px-8 py-5 bg-slate-50/50 font-bold text-slate-700">Realisasi <span class="text-red-500">*</span></td>
              <td class="px-8 py-5">
                <input
                  v-model="form.realisasi"
                  @input="form.realisasi = form.realisasi.replace(/\D/g, '').slice(0, 20)"
                  type="text"
                  required
                  maxlength="20"
                  class="w-full md:w-1/3 bg-white border-2 border-slate-200 rounded-xl px-4 py-2.5 font-bold text-[#2663A3] focus:outline-none focus:border-[#2663A3] transition-all"
                  placeholder="Input Realisasi"
                />
                <p class="text-[11px] font-medium text-slate-400 mt-1.5 ml-1">* Hanya menerima angka bulat</p>
              </td>
            </tr>
            <tr class="border-b border-slate-100">
              <td class="w-1/4 px-8 py-5 bg-slate-50/50 font-bold text-slate-700 italic">Realisasi KIK</td>
              <td class="px-8 py-5">
                <input
                  v-model="form.realisasiKik"
                  :disabled="!meta.kikId"
                  type="text"
                  maxlength="20"
                  class="w-full md:w-1/3 bg-white border-2 border-slate-200 rounded-xl px-4 py-2.5 font-bold text-slate-700 focus:outline-none focus:border-[#2663A3] transition-all disabled:bg-slate-50"
                  placeholder="Input Realisasi KIK"
                />
              </td>
            </tr>
            <tr class="border-b border-slate-100">
              <td class="w-1/4 px-8 py-5 bg-slate-50/50 font-bold text-slate-700 align-top pt-8">Analisa Pencapaian <span class="text-red-500">*</span></td>
              <td class="px-8 py-8">
                <textarea
                  v-model="form.analisaPencapaian"
                  required
                  maxlength="500"
                  rows="4"
                  class="w-full bg-white border-2 border-slate-200 rounded-2xl px-4 py-3 font-medium text-slate-700 focus:outline-none focus:border-[#2663A3] transition-all"
                ></textarea>
                <span :class="form.analisaPencapaian.length < 100 ? 'text-red-500 font-bold' : 'text-slate-400 font-bold'" class="text-[10px] uppercase tracking-widest block mt-1">
                  {{ form.analisaPencapaian.length }} / 500 Karakter (Min. 100)
                </span>
              </td>
            </tr>
            <tr>
              <td class="w-1/4 px-8 py-5 bg-slate-50/50 font-bold text-slate-700 align-top pt-8">Analisa Permasalahan <span class="text-red-500">*</span></td>
              <td class="px-8 py-8">
                <textarea
                  v-model="form.analisaPermasalahan"
                  required
                  maxlength="500"
                  rows="4"
                  class="w-full bg-white border-2 border-slate-200 rounded-2xl px-4 py-3 font-medium text-slate-700 focus:outline-none focus:border-[#2663A3] transition-all"
                ></textarea>
                <span :class="form.analisaPermasalahan.length < 100 ? 'text-red-500 font-bold' : 'text-slate-400 font-bold'" class="text-[10px] uppercase tracking-widest block mt-1">
                  {{ form.analisaPermasalahan.length }} / 500 Karakter (Min. 100)
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="flex items-center justify-end gap-4">
        <button
          type="submit"
          :disabled="submitting || !isFormValid"
          class="px-10 py-4 rounded-2xl bg-[#2663A3] text-white font-black text-sm hover:bg-blue-700 shadow-xl shadow-blue-200 transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <IconDeviceFloppy :size="20" />
          Simpan Perubahan
        </button>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'dashboard' })

import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { IconPencil, IconArrowLeft, IconFileText, IconDeviceFloppy } from '@tabler/icons-vue'
import { useToast } from '#imports'
import PemantauanTargetField from '@/components/pemantauan/PemantauanTargetField.vue'
import { extractApiErrorMessage } from '~/utils/apiErrorMessage'
import { defaultRenstraMonitoringYear } from '@/utils/pemantauanCascadeForm'

const router = useRouter()
const route = useRoute()
const toast = useToast()
const submitting = ref(false)
const loading = ref(true)

const id = route.query.id

const meta = ref({
  unitKerjaNama: '',
  sasaranText: '',
  indikatorNama: '',
  kikNama: '',
  kikId: null as number | null,
  targetValue: 0 as number | string,
  satuan: '',
  tahunRenstra: defaultRenstraMonitoringYear(),
})

const form = ref({
  realisasi: '',
  realisasiKik: '',
  analisaPencapaian: '',
  analisaPermasalahan: '',
})

onMounted(async () => {
  if (!id) {
    router.push(`/${route.params.slug}/pemantauan-kinerja/sasaran-kegiatan`)
    return
  }
  try {
    const data = await $fetch<any>(`/api/pemantauan-kegiatan?id=${id}`)
    if (data) {
      form.value.realisasi = String(data.realisasi ?? '')
      form.value.realisasiKik = String(data.realisasiKik ?? '')
      form.value.analisaPencapaian = data.analisaCapaian || data.analisaPencapaian || ''
      form.value.analisaPermasalahan = data.analisaPermasalahan || ''

      meta.value = {
        unitKerjaNama: data.unitKerjaNama || data.unit_kerja_nama || '',
        sasaranText: data.sasaranText || '',
        indikatorNama: data.indikatorNama || '',
        kikNama: data.kikNama || '',
        kikId: data.kikId ?? null,
        targetValue: data.targetValue ?? 0,
        satuan: data.satuan || '',
        tahunRenstra: defaultRenstraMonitoringYear(),
      }
    }
  } catch (error) {
    console.error('Error fetching record:', error)
    toast.error('Gagal memuat laporan.')
  } finally {
    loading.value = false
  }
})

const isFormValid = computed(() => {
  const realisasiVal = String(form.value.realisasi || '').trim()
  return (
    realisasiVal &&
    /^\d+$/.test(realisasiVal) &&
    form.value.analisaPencapaian.length >= 100 &&
    form.value.analisaPencapaian.length <= 500 &&
    form.value.analisaPermasalahan.length >= 100 &&
    form.value.analisaPermasalahan.length <= 500
  )
})

const handleUpdate = async () => {
  if (!isFormValid.value || submitting.value) return
  submitting.value = true
  try {
    await $fetch('/api/pemantauan-kegiatan', {
      method: 'PUT',
      body: {
        id: Number(id),
        realisasi: form.value.realisasi,
        realisasiKik: form.value.realisasiKik,
        analisaPencapaian: form.value.analisaPencapaian,
        analisaPermasalahan: form.value.analisaPermasalahan,
      },
    })
    toast.success('Laporan berhasil diperbarui.')
    router.push(`/${route.params.slug}/pemantauan-kinerja/sasaran-kegiatan`)
  } catch (error) {
    console.error('Error:', error)
    toast.error(extractApiErrorMessage(error, 'Gagal memperbarui laporan.'))
  } finally {
    submitting.value = false
  }
}
</script>
