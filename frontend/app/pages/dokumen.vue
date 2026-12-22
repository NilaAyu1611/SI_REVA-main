<template>
  <div class="min-h-screen bg-gray-50 font-sans">
    <!-- Hero Section -->
    <header class="bg-[#2663A3] text-white py-16 px-4 relative rounded-3xl mt-6 mx-2 shadow-lg">
      <div class="max-w-5xl mx-auto relative z-10 text-center">
        <div class="inline-flex items-center justify-center p-3 bg-blue-500/20 rounded-2xl mb-6 backdrop-blur-sm border border-white/10">
          <IconFileText class="w-8 h-8 text-blue-300" />
        </div>
        <h1 class="text-4xl md:text-5xl font-extrabold mb-4 tracking-tight">{{ t('documentsTitle') }}</h1>
        <p class="text-xl text-blue-100 max-w-2xl mx-auto mb-8 leading-relaxed">
          {{ t('documentsSubtitle') }}
        </p>

        <!-- Search Bar -->
        <div class="max-w-xl mx-auto relative">
          <input
            v-model="searchQuery"
            type="text"
            :placeholder="t('searchPlaceholder')"
            class="w-full py-4 pl-12 pr-4 bg-white text-gray-900 rounded-2xl shadow-2xl focus:ring-4 focus:ring-blue-500/50 outline-none transition-all text-lg"
          />
          <IconSearch class="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-6 h-6" />
        </div>
      </div>
    </header>

    <main class="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8 -mt-8">
      <!-- Filters & Stats -->
      <div class="flex flex-col md:flex-row justify-between items-center mb-10 gap-6">
        <div class="flex flex-wrap gap-2">
          <button
            v-for="cat in categories"
            :key="cat.key"
            @click="activeCategory = cat.key"
            :class="[
              'px-6 py-2.5 rounded-full font-medium transition-all duration-200 border cursor-pointer',
              activeCategory === cat.key
                ? 'bg-[#2B6CB0] text-white border-[#2B6CB0] shadow-lg shadow-blue-500/20'
                : 'bg-white text-gray-600 border-gray-200 hover:border-blue-300 hover:bg-blue-50'
            ]"
          >
            {{ t(cat.label) }}
          </button>
        </div>
        <div class="text-gray-500 font-medium bg-white px-4 py-2 rounded-xl shadow-sm border border-gray-100">
          {{ t('showing') }} <span class="text-blue-600">{{ filteredDocuments.length }}</span> {{ t('documents') }}
        </div>
      </div>

      <!-- Loading -->
      <div v-if="pending && !documents.length" class="text-center py-24 text-gray-500">{{ t('loading') }}</div>

      <!-- Error -->
      <div v-else-if="error" class="text-center py-24 bg-white rounded-3xl border border-dashed border-red-200">
        <p class="text-red-600 font-semibold">{{ t('documentsLoadError') }}</p>
        <button @click="refresh()" class="mt-4 text-blue-600 font-bold hover:underline cursor-pointer">{{ t('retry') }}</button>
      </div>

      <!-- Documents Grid -->
      <div v-else-if="filteredDocuments.length > 0" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        <div
          v-for="doc in filteredDocuments"
          :key="doc.id"
          class="group bg-white rounded-3xl p-6 shadow-sm border border-gray-100 hover:shadow-2xl hover:-translate-y-2 transition-all duration-300 flex flex-col"
        >
          <div class="flex justify-between items-start mb-4 gap-2">
            <div :class="['px-3 py-1 rounded-lg text-xs font-bold uppercase tracking-wider', badgeClass(doc.kategori)]">
              {{ categoryLabel(doc.kategori) }}
            </div>
            <div v-if="doc.tanggalTerbit || doc.tahun" class="text-gray-400 text-sm font-medium text-right">
              {{ doc.tanggalTerbit ? formatDate(doc.tanggalTerbit) : doc.tahun }}
            </div>
          </div>

          <h3 class="text-xl font-bold text-gray-900 mb-3 group-hover:text-blue-700 transition-colors line-clamp-2">
            {{ doc.judul }}
          </h3>

          <div v-if="doc.nomor" class="flex items-center text-sm text-gray-500 mb-4 font-medium italic">
            <IconFileDescription class="w-4 h-4 mr-1 shrink-0" />
            {{ doc.nomor }}
          </div>

          <p class="text-gray-600 text-sm mb-6 flex-grow leading-relaxed">
            {{ doc.deskripsi }}
          </p>

          <a
            v-if="doc.linkUrl"
            :href="doc.linkUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="py-3 px-4 bg-[#2B6CB0] hover:bg-[#1A365D] text-white rounded-xl font-bold text-sm shadow-lg shadow-blue-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <IconExternalLink class="w-4 h-4" /> {{ t('openDocument') }}
          </a>
          <span
            v-else
            class="py-3 px-4 bg-gray-100 text-gray-400 rounded-xl font-bold text-sm flex items-center justify-center gap-2 cursor-not-allowed"
          >
            {{ t('linkUnavailable') }}
          </span>
        </div>
      </div>

      <!-- Empty State -->
      <div v-else class="text-center py-24 bg-white rounded-3xl border border-dashed border-gray-300">
        <div class="inline-flex p-6 bg-gray-50 rounded-full mb-6">
          <IconSearchOff class="w-12 h-12 text-gray-300" />
        </div>
        <h3 class="text-xl font-bold text-gray-900">{{ t('noDocuments') }}</h3>
        <p class="text-gray-500 mt-2">{{ t('noDocumentsDesc') }}</p>
        <button @click="resetFilters" class="mt-6 text-blue-600 font-bold hover:underline cursor-pointer">{{ t('resetFilter') }}</button>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import {
  IconFileText,
  IconSearch,
  IconSearchOff,
  IconFileDescription,
  IconExternalLink
} from '@tabler/icons-vue';
import { ref, computed } from 'vue';
import { useI18n } from '@/composables/useI18n';

interface DokumenItem {
  id: number;
  judul: string;
  kategori: string;
  nomor: string | null;
  tanggalTerbit: string | null;
  tahun: string | null;
  deskripsi: string | null;
  linkUrl: string | null;
}

const { t, locale } = useI18n();

const searchQuery = ref('');
const activeCategory = ref('Semua');

const { data, pending, error, refresh } = useFetch<DokumenItem[]>('/api/dokumen', {
  lazy: true,
  default: () => []
});

const documents = computed(() => (Array.isArray(data.value) ? data.value : []));

const categories = [
  { key: 'Semua', label: 'categoryAll' },
  { key: 'Perpres', label: 'categoryPerpres' },
  { key: 'Permen PANRB', label: 'categoryPermenPANRB' },
  { key: 'Pedoman', label: 'categoryPedoman' },
  { key: 'Lainnya', label: 'categoryOthers' }
];

const CATEGORY_LABEL_KEY: Record<string, string> = Object.fromEntries(
  categories.filter(c => c.key !== 'Semua').map(c => [c.key, c.label])
);

const BADGE_CLASS: Record<string, string> = {
  'Perpres': 'bg-indigo-100 text-indigo-700',
  'Permen PANRB': 'bg-emerald-100 text-emerald-700',
  'Pedoman': 'bg-amber-100 text-amber-700',
  'Lainnya': 'bg-rose-100 text-rose-700'
};

const categoryLabel = (kategori: string) => (CATEGORY_LABEL_KEY[kategori] ? t(CATEGORY_LABEL_KEY[kategori]) : kategori);
const badgeClass = (kategori: string) => BADGE_CLASS[kategori] || 'bg-blue-100 text-blue-700';

const formatDate = (iso: string) => {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(locale.value === 'en' ? 'en-GB' : 'id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
};

const filteredDocuments = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  return documents.value.filter(d => {
    const matchesSearch =
      !q ||
      d.judul.toLowerCase().includes(q) ||
      (d.nomor || '').toLowerCase().includes(q) ||
      (d.deskripsi || '').toLowerCase().includes(q);
    const matchesCat = activeCategory.value === 'Semua' || d.kategori === activeCategory.value;
    return matchesSearch && matchesCat;
  });
});

const resetFilters = () => {
  searchQuery.value = '';
  activeCategory.value = 'Semua';
};

useHead({
  title: 'Dokumen - SIREVA',
  meta: [
    { name: 'description', content: 'Daftar dokumen peraturan, pedoman, dan referensi terkait perencanaan dan evaluasi di LAN RI.' }
  ]
});
</script>
