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
            {{ cat.key === 'Semua' ? t(cat.label) : cat.label }}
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
            <div v-if="displayYear(doc)" class="text-gray-400 text-sm font-medium tabular-nums">
              {{ displayYear(doc) }}
            </div>
          </div>

          <h3 class="text-xl font-bold text-gray-900 mb-3 group-hover:text-blue-700 transition-colors line-clamp-2">
            {{ doc.judul }}
          </h3>

          <div v-if="doc.nomor" class="flex items-center text-sm text-gray-500 mb-4 font-medium italic">
            <IconFileDescription class="w-4 h-4 mr-1 shrink-0" />
            {{ doc.nomor }}
          </div>

          <p class="text-gray-600 text-sm mb-6 flex-grow leading-relaxed line-clamp-4">
            {{ doc.deskripsi }}
          </p>

          <div v-if="doc.linkUrl" class="mt-auto flex gap-2.5">
            <button
              type="button"
              class="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-100"
              :aria-label="t('documentsPreviewAria')"
              @click="openPreview(doc)"
            >
              <IconEye class="h-4 w-4 shrink-0" />
              {{ t('documentsPreview') }}
            </button>
            <a
              :href="downloadHref(doc.linkUrl)"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#2B6CB0] px-3 py-3 text-sm font-bold text-white shadow-md shadow-blue-500/20 transition-colors hover:bg-[#1A365D]"
            >
              <IconDownload class="h-4 w-4 shrink-0" />
              {{ t('documentsDownload') }}
            </a>
          </div>
          <span
            v-else
            class="mt-auto py-3 px-4 bg-gray-100 text-gray-400 rounded-xl font-bold text-sm flex items-center justify-center gap-2 cursor-not-allowed"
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

    <DokumenPreviewModal
      :open="previewOpen"
      :title="previewDoc?.judul ?? ''"
      :preview-src="previewSrc"
      :open-url="previewOpenUrl"
      :download-url="previewDownloadUrl"
      :preview-label="t('documentsPreview')"
      :close-label="t('documentsClosePreview')"
      :open-in-new-tab-label="t('documentsOpenNewTab')"
      :download-label="t('documentsDownload')"
      @close="closePreview"
    />
  </div>
</template>

<script setup lang="ts">
import {
  IconFileText,
  IconSearch,
  IconSearchOff,
  IconFileDescription,
  IconEye,
  IconDownload
} from '@tabler/icons-vue';
import { ref, computed } from 'vue';
import { useI18n } from '@/composables/useI18n';
import {
  dokumenDisplayYear,
  dokumenPreviewUrl,
  dokumenDownloadUrl,
  sortDokumenNewestFirst,
} from '@/utils/dokumenLinks';
import { dokumenKategoriBadgeClass } from '@/utils/dokumenKategoriStyle';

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

const { t } = useI18n();

const searchQuery = ref('');
const activeCategory = ref('Semua');
const previewOpen = ref(false);
const previewDoc = ref<DokumenItem | null>(null);

const previewSrc = computed(() =>
  previewDoc.value?.linkUrl ? dokumenPreviewUrl(previewDoc.value.linkUrl) : null
);
const previewOpenUrl = computed(() => previewDoc.value?.linkUrl?.trim() || null);
const previewDownloadUrl = computed(() =>
  previewDoc.value?.linkUrl ? dokumenDownloadUrl(previewDoc.value.linkUrl) : null
);

const displayYear = (doc: DokumenItem) => dokumenDisplayYear(doc);
const downloadHref = (linkUrl: string | null) => dokumenDownloadUrl(linkUrl) || '#';

function openPreview(doc: DokumenItem) {
  if (!doc.linkUrl?.trim()) return;
  previewDoc.value = doc;
  previewOpen.value = true;
}

function closePreview() {
  previewOpen.value = false;
  previewDoc.value = null;
}

const { data, pending, error, refresh } = useFetch<DokumenItem[]>('/api/dokumen', {
  lazy: true,
  default: () => []
});

const documents = computed(() => (Array.isArray(data.value) ? data.value : []));

interface DokumenKategoriPublic {
  id: number;
  nama: string;
  urutan: number;
  warna: string;
  aktif: boolean;
}

const { data: kategoriData } = useFetch<DokumenKategoriPublic[]>('/api/dokumen/kategori', {
  lazy: true,
  default: () => [],
});

const kategoriList = computed(() => {
  const list = Array.isArray(kategoriData.value) ? kategoriData.value : [];
  return list.slice().sort((a, b) => a.urutan - b.urutan || a.nama.localeCompare(b.nama, 'id'));
});

const categories = computed(() => [
  { key: 'Semua', label: 'categoryAll' },
  ...kategoriList.value.map((k) => ({ key: k.nama, label: k.nama })),
]);

const kategoriWarnaByNama = computed(() =>
  Object.fromEntries(kategoriList.value.map((k) => [k.nama, k.warna])),
);

const categoryLabel = (kategori: string) => kategori;
const badgeClass = (kategori: string) =>
  dokumenKategoriBadgeClass(kategoriWarnaByNama.value[kategori]);

const filteredDocuments = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  const filtered = documents.value.filter(d => {
    const matchesSearch =
      !q ||
      d.judul.toLowerCase().includes(q) ||
      (d.nomor || '').toLowerCase().includes(q) ||
      (d.deskripsi || '').toLowerCase().includes(q);
    const matchesCat = activeCategory.value === 'Semua' || d.kategori === activeCategory.value;
    return matchesSearch && matchesCat;
  });
  return sortDokumenNewestFirst(filtered);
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
