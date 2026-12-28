import { useState } from '#app'
import { onMounted } from 'vue'

export const useI18n = () => {
  const locale = useState<'id' | 'en'>('locale', () => 'id')

  onMounted(() => {
    const saved = localStorage.getItem('sireva_locale')
    if (saved === 'id' || saved === 'en') {
      locale.value = saved
    }
  })

  const setLocale = (lang: 'id' | 'en') => {
    locale.value = lang
    localStorage.setItem('sireva_locale', lang)
  }

  const translations = {
    id: {
      // Navbar & Header
      home: 'Beranda',
      visionMission: 'Visi & Misi',
      documentsMenu: 'Dokumen',
      ppid: 'PPID',
      login: 'MASUK',
      logout: 'Logout',
      changePassword: 'Ubah Password',
      slogan: 'Sistem Informasi Perencanaan dan Evaluasi - New Generation',
      
      // Footer
      aboutSireva: 'Tentang Sireva',
      aboutSirevaDesc: 'Sireva merupakan Sistem Informasi Laporan Akuntabilitas Kinerja Instansi Pemerintah Online Lembaga Administrasi Negara',
      copyright: 'Copyright © 2026 Lembaga Administrasi Negara',

      // Home Cards
      // planning: 'Perencanaan',
      // planningSub: 'Sasaran sampai rencana aksi',
      // planningDesc: 'Kelola kesinambungan visi, sasaran strategis, program, kegiatan, hingga rencana aksi dalam alur yang lebih rapi.',
      // monitoring: 'Pemantauan',
      // monitoringSub: 'Capaian dan realisasi',
      // monitoringDesc: 'Pantau target, realisasi triwulan, dan indikator kinerja melalui tampilan data yang mudah dibaca lintas level jabatan.',
      // evaluation: 'Evaluasi',
      // evaluationSub: 'Pengambilan keputusan',
      // evaluationDesc: 'Gunakan informasi yang terpusat untuk evaluasi kinerja, pelaporan, dan tindak lanjut perbaikan secara lebih cepat.',

      // Home Carousel
      carouselSubtitle: 'SIREVA New Generation',
      carouselSlide1Title: 'Perencanaan dan evaluasi kinerja dalam satu ruang kerja yang terpadu.',
      carouselSlide1Desc: 'SIREVA NG membantu menyusun sasaran, memantau realisasi, dan menjaga kesinambungan antara target strategis hingga rencana aksi.',
      carouselSlide2Title: 'Selaraskan sasaran strategis, program, kegiatan, dan perjanjian kinerja.',
      carouselSlide2Desc: 'Tampilan yang terstruktur memudahkan setiap unit kerja melihat keterkaitan indikator, target, dan capaian secara lebih jelas.',
      carouselSlide3Title: 'Bangun pengambilan keputusan berbasis data yang lebih cepat dan terukur.',
      carouselSlide3Desc: 'Gunakan dashboard dan tabel monitoring untuk membaca progres triwulan, mengevaluasi target, dan menindaklanjuti rencana aksi prioritas.',
      slidePrev: 'Slide sebelumnya',
      slideNext: 'Slide berikutnya',

      cascadeHomeKicker: 'Tata kelola kinerja',
      cascadeHomeTitle: 'Cascading Kinerja',
      cascadeEntryLevelsAria: 'Tingkat sasaran dalam pohon cascading',
      cascadeEntryChipSs: 'Sasaran strategis',
      cascadeEntryChipSp: 'Sasaran program',
      cascadeEntryChipSk: 'Sasaran kegiatan',
      cascadeHomeLead:
        'Alur formal perencanaan dan evaluasi dari tingkat lembaga hingga unit kerja, sehingga sasaran strategis, program, kegiatan, dan perjanjian kinerja saling selaras.',
      cascadeStepLanTitle: 'Tingkat Lembaga',
      cascadeStepLanDesc: 'Visi, misi, tujuan, dan arah kebijakan kinerja LAN RI.',
      cascadeStepSsTitle: 'Sasaran Strategis',
      cascadeStepSsDesc: 'Sasaran strategis dan indikator strategis (Renstra).',
      cascadeStepSpTitle: 'Sasaran Program',
      cascadeStepSpDesc: 'Sasaran program dan indikator program per unit pengampu.',
      cascadeStepSkTitle: 'Sasaran Kegiatan',
      cascadeStepSkDesc: 'Sasaran kegiatan dan indikator kinerja unit kerja.',
      cascadeStepPkTitle: 'Perjanjian Kinerja',
      cascadeStepPkDesc: 'Target PK, pemantauan triwulan, rencana aksi, dan capaian.',
      cascadeHomeNote:
        'Pohon cascading interaktif seluruh LAN, capaian laporan yang disetujui, dan cetak dokumen dapat diakses tanpa akun.',
      cascadeHomeCta: 'Buka cascading kinerja',
      cascadePageDescription: 'Peta cascading kinerja Lembaga Administrasi Negara.',
      cascadeNav: 'Cascading Kinerja',

      // Visi & Misi Page
      visionMissionTitle: 'VISI, MISI DAN TUJUAN LEMBAGA LAN RI',
      vision: 'VISI',
      mission: 'MISI',
      goal: 'TUJUAN',

      // Dokumen Page
      documentsTitle: 'Dokumen',
      documentsSubtitle: 'Pusat dokumentasi peraturan, pedoman, dan dokumen referensi terkait perencanaan & evaluasi di lingkungan LAN RI.',
      searchPlaceholder: 'Cari peraturan atau kata kunci...',
      showing: 'Menampilkan',
      documents: 'Dokumen',
      openDocument: 'Buka',
      documentsPreview: 'Pratinjau',
      documentsDownload: 'Unduh',
      documentsOpenNewTab: 'Buka di tab baru',
      documentsPreviewAria: 'Pratinjau dokumen',
      documentsClosePreview: 'Tutup pratinjau',
      linkUnavailable: 'Link belum tersedia',
      newsLabel: 'Kabar Terbaru',
      newsHomeLead: 'Informasi dan kegiatan terbaru.',
      newsTitle: 'Berita',
      newsSubtitle: 'Kabar dan informasi terbaru seputar perencanaan, pemantauan, dan evaluasi kinerja.',
      newsViewAll: 'Lihat semua berita',
      newsReadMore: 'Baca selengkapnya',
      newsEmpty: 'Belum ada berita.',
      newsLoadError: 'Gagal memuat berita.',
      newsNotFound: 'Berita tidak ditemukan.',
      newsBack: 'Kembali ke berita',
      newsSummaryLabel: 'Ringkasan',
      newsSearchPlaceholder: 'Cari judul, ringkasan, atau tag berita…',
      newsSearchEmpty: 'Tidak ada berita yang cocok. Coba kata kunci lain.',
      newsSearchResult: 'Ditemukan',
      newsOpenSource: 'Buka sumber berita',
      prevPage: 'Sebelumnya',
      nextPage: 'Berikutnya',
      documentsLoadError: 'Gagal memuat dokumen.',
      loading: 'Memuat dokumen...',
      retry: 'Coba lagi',
      noDocuments: 'Tidak ada dokumen ditemukan',
      noDocumentsDesc: 'Coba kata kunci lain atau ubah kategori filter Anda.',
      resetFilter: 'Reset Semua Filter',
      categoryAll: 'Semua',
      categoryPerpres: 'Perpres',
      categoryPermenPANRB: 'Permen PANRB',
      categoryPedoman: 'Pedoman',
      categoryOthers: 'Lainnya',

    },
    en: {
      // Navbar & Header
      home: 'Home',
      visionMission: 'Vision & Mission',
      documentsMenu: 'Documents',
      ppid: 'PPID',
      login: 'LOGIN',
      logout: 'Logout',
      changePassword: 'Change Password',
      slogan: 'Information System for Planning and Evaluation - New Generation',

      // Footer
      aboutSireva: 'About Sireva',
      aboutSirevaDesc: 'Sireva is an Online Performance Accountability Report Information System of Government Agencies for the National Institute of Public Administration',
      copyright: 'Copyright © 2026 National Institute of Public Administration',

      // Home Cards
      // planning: 'Planning',
      // planningSub: 'Goals to action plans',
      // planningDesc: 'Manage the continuity of vision, strategic goals, programs, activities, up to action plans in a neater flow.',
      // monitoring: 'Monitoring',
      // monitoringSub: 'Achievements and realization',
      // monitoringDesc: 'Monitor targets, quarterly realizations, and performance indicators through easy-to-read data displays across position levels.',
      // evaluation: 'Evaluation',
      // evaluationSub: 'Decision making',
      // evaluationDesc: 'Use centralized information for performance evaluation, reporting, and follow-up improvements faster.',

      // Home Carousel
      carouselSubtitle: 'SIREVA New Generation',
      carouselSlide1Title: 'Planning and performance evaluation in a single integrated workspace.',
      carouselSlide1Desc: 'SIREVA NG helps draft goals, monitor realization, and maintain consistency from strategic targets to action plans.',
      carouselSlide2Title: 'Align strategic goals, programs, activities, and performance agreements.',
      carouselSlide2Desc: 'Structured layouts make it easier for each work unit to see the linkage of indicators, targets, and achievements clearly.',
      carouselSlide3Title: 'Build faster, measured data-driven decision-making.',
      carouselSlide3Desc: 'Use monitoring dashboards and tables to review quarterly progress, evaluate targets, and follow up on priority action plans.',
      slidePrev: 'Previous slide',
      slideNext: 'Next slide',

      cascadeHomeKicker: 'Performance governance',
      cascadeHomeTitle: 'Performance cascading',
      cascadeEntryLevelsAria: 'Goal levels in the cascading tree',
      cascadeEntryChipSs: 'Strategic goals',
      cascadeEntryChipSp: 'Program goals',
      cascadeEntryChipSk: 'Activity goals',
      cascadeHomeLead:
        'The formal planning and evaluation chain from institution level to work units, aligning strategic goals, programs, activities, and performance agreements.',
      cascadeStepLanTitle: 'Institution level',
      cascadeStepLanDesc: 'Vision, mission, goals, and LAN RI performance policy direction.',
      cascadeStepSsTitle: 'Strategic goals',
      cascadeStepSsDesc: 'Strategic goals and strategic indicators (Renstra).',
      cascadeStepSpTitle: 'Program goals',
      cascadeStepSpDesc: 'Program goals and program indicators per responsible unit.',
      cascadeStepSkTitle: 'Activity goals',
      cascadeStepSkDesc: 'Activity goals and performance indicators of work units.',
      cascadeStepPkTitle: 'Performance agreement',
      cascadeStepPkDesc: 'PK targets, quarterly monitoring, action plans, and achievements.',
      cascadeHomeNote:
        'Interactive agency-wide cascading, approved report achievements, and PDF export are available without an account.',
      cascadeHomeCta: 'Open performance cascading',
      cascadePageDescription: 'National Civil Service Agency performance cascading map.',
      cascadeNav: 'Performance cascading',

      // Visi & Misi Page
      visionMissionTitle: 'VISION, MISSION AND GOALS OF LAN RI',
      vision: 'VISION',
      mission: 'MISSION',
      goal: 'GOALS',

      // Dokumen Page
      documentsTitle: 'Documents',
      documentsSubtitle: 'Documentation center for regulations, guidelines, and reference documents related to planning & evaluation within LAN RI.',
      searchPlaceholder: 'Search regulations or keywords...',
      showing: 'Showing',
      documents: 'Documents',
      openDocument: 'Open',
      documentsPreview: 'Preview',
      documentsDownload: 'Download',
      documentsOpenNewTab: 'Open in new tab',
      documentsPreviewAria: 'Document preview',
      documentsClosePreview: 'Close preview',
      linkUnavailable: 'Link not available yet',
      newsLabel: 'Latest Updates',
      newsHomeLead: 'Latest information and activities.',
      newsTitle: 'News',
      newsSubtitle: 'Latest news and information on performance planning, monitoring, and evaluation.',
      newsViewAll: 'View all news',
      newsReadMore: 'Read more',
      newsEmpty: 'No news yet.',
      newsLoadError: 'Failed to load news.',
      newsNotFound: 'News not found.',
      newsBack: 'Back to news',
      newsSummaryLabel: 'Summary',
      newsSearchPlaceholder: 'Search news title, summary, or tags…',
      newsSearchEmpty: 'No matching news. Try another keyword.',
      newsSearchResult: 'Found',
      newsOpenSource: 'Open news source',
      prevPage: 'Previous',
      nextPage: 'Next',
      documentsLoadError: 'Failed to load documents.',
      loading: 'Loading documents...',
      retry: 'Try again',
      noDocuments: 'No documents found',
      noDocumentsDesc: 'Try another keyword or change your filter category.',
      resetFilter: 'Reset All Filters',
      categoryAll: 'All',
      categoryPerpres: 'Perpres',
      categoryPermenPANRB: 'Permen PANRB',
      categoryPedoman: 'Guideline',
      categoryOthers: 'Others',

    }
  }

  const t = (key: string): string => {
    const currentTranslations = translations[locale.value] as Record<string, string>
    return currentTranslations?.[key] || key
  }

  return {
    locale,
    setLocale,
    t
  }
}
