<template>
  <div class="min-h-screen bg-white font-sans">
    <section class="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
      <!-- Page Title -->
      <div class="mb-12">
        <h1 class="text-4xl font-extrabold text-[#2B6CB0] border-b-2 border-[#F7D628] pb-2 inline-block uppercase">
          {{ t('visionMissionTitle') }}
        </h1>
        <p
          v-if="vmtError && !vmtPending"
          class="mt-4 max-w-2xl rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-900"
          role="status"
        >
          {{
            locale === 'en'
              ? 'Could not load vision/mission/goals from master data. Update the backend (API /api/visi-misi-tujuan/public).'
              : 'Visi, misi, dan tujuan dari master belum bisa dimuat. Pastikan backend sudah diperbarui (API /api/visi-misi-tujuan/public).'
          }}
        </p>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        <!-- Left: Image -->
        <div class="lg:col-span-5 mt-24">
          <div class="rounded-2xl overflow-hidden shadow-2xl transform hover:scale-[1.02] transition-transform duration-300">
            <img 
              src="/Gedung_LAN.jpg" 
              alt="Gedung Lembaga Administrasi Negara" 
              class="w-full h-[340px] sm:h-[400px] md:h-[480px] lg:h-[520px] object-cover"
            />
          </div>
        </div>

        <!-- Right: Content -->
        <div class="lg:col-span-7 space-y-10">
          <!-- Visi -->
          <div>
            <h2 class="text-2xl font-bold text-gray-900 mb-4 flex items-center">
              <span class="w-2 h-8 bg-[#2B6CB0] mr-3 rounded-full"></span>
              {{ t('vision') }}
            </h2>
            <p
              v-if="visiDisplay"
              class="text-xl text-gray-700 italic leading-relaxed pl-5 border-l-2 border-gray-200 whitespace-pre-line"
            >
              {{ visiDisplay }}
            </p>
            <p v-else-if="!vmtPending" class="text-xl text-gray-500 italic leading-relaxed pl-5 border-l-2 border-gray-200">
              —
            </p>
            <p v-else class="text-xl text-gray-400 italic leading-relaxed pl-5 border-l-2 border-gray-200">
              {{ locale === 'en' ? 'Loading…' : 'Memuat…' }}
            </p>
          </div>

          <!-- Misi -->
          <div>
            <h2 class="text-2xl font-bold text-gray-900 mb-6 flex items-center">
              <span class="w-2 h-8 bg-[#F6AD55] mr-3 rounded-full"></span>
              {{ t('mission') }}
            </h2>
            <ol v-if="daftarMisi.length" class="space-y-4">
              <li v-for="(misi, index) in daftarMisi" :key="`misi-${index}-${misi.slice(0, 24)}`" class="flex items-start group">
                <span class="flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-full bg-blue-50 text-[#2B6CB0] font-bold mr-4 group-hover:bg-[#2B6CB0] group-hover:text-white transition-colors duration-200">
                  {{ index + 1 }}
                </span>
                <p class="text-gray-700 text-lg leading-snug pt-0.5 font-medium">
                  {{ misi }}
                </p>
              </li>
            </ol>
            <p v-else-if="!vmtPending" class="text-gray-500 pl-5">—</p>
            <p v-else class="text-gray-400 pl-5">{{ locale === 'en' ? 'Loading…' : 'Memuat…' }}</p>
          </div>

          <!-- Tujuan -->
          <div>
            <h2 class="text-2xl font-bold text-gray-900 mb-6 flex items-center">
              <span class="w-2 h-8 bg-[#2B6CB0] mr-3 rounded-full"></span>
              {{ t('goal') }}
            </h2>
            <ol v-if="daftarTujuan.length" class="space-y-4">
              <li v-for="(tujuan, index) in daftarTujuan" :key="`tujuan-${index}-${tujuan.slice(0, 24)}`" class="flex items-start group">
                <span class="flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-full bg-orange-50 text-[#F6AD55] font-bold mr-4 group-hover:bg-[#F6AD55] group-hover:text-white transition-colors duration-200">
                  {{ index + 1 }}
                </span>
                <p class="text-gray-700 text-lg leading-snug pt-0.5 font-medium">
                  {{ tujuan }}
                </p>
              </li>
            </ol>
            <p v-else-if="!vmtPending" class="text-gray-500 pl-5">—</p>
            <p v-else class="text-gray-400 pl-5">{{ locale === 'en' ? 'Loading…' : 'Memuat…' }}</p>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { usePublicVisiMisiTujuan } from '@/composables/usePublicVisiMisiTujuan'

const { t, locale } = useI18n()
const { pending: vmtPending, error: vmtError, visiLines, misiLines, tujuanLines } =
  usePublicVisiMisiTujuan()

const visiDisplay = computed(() => visiLines.value.join('\n\n'))

const daftarMisi = computed(() => misiLines.value)

const daftarTujuan = computed(() => tujuanLines.value)

useHead({
  title: 'Visi, Misi dan Tujuan - SIREVA',
  meta: [
    { name: 'description', content: 'Visi, Misi, dan Tujuan Lembaga Administrasi Negara RI (LAN RI)' }
  ]
})
</script>

<style scoped>
/* Custom animations or refinements if needed */
</style>
