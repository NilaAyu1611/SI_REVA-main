<template>
  <nav v-if="breadcrumbs.length" aria-label="Breadcrumb" class="mb-4">
    <ol class="flex flex-wrap items-center gap-2 text-sm text-slate-500">
      <li>
        <NuxtLink to="/" class="font-medium text-slate-500 hover:text-blue-700 transition-colors">Home</NuxtLink>
      </li>
      <li v-for="(crumb, index) in breadcrumbs" :key="crumb.path" class="flex items-center gap-2">
        <span class="text-slate-300">/</span>
        <NuxtLink
          v-if="index !== breadcrumbs.length - 1"
          :to="crumb.path"
          class="font-medium text-slate-500 hover:text-blue-700 transition-colors"
        >
          {{ crumb.label }}
        </NuxtLink>
        <span v-else class="font-semibold text-slate-700">
          {{ crumb.label }}
        </span>
      </li>
    </ol>
  </nav>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { detectKinerjaScopeFromPath } from '@/constants/kinerjaModules'

interface BreadcrumbItem {
  label: string
  path: string
}

const route = useRoute()

const labelMap: Record<string, string> = {
  dashboard: 'Dashboard',
  perencanaan: 'Perencanaan',
  'visi-misi-tujuan': 'Visi, Misi, dan Tujuan',
  'sasaran-strategis': 'Perencanaan Sasaran Strategis',
  'master-sasaran-strategis': 'Master Sasaran Strategis',
  'perjanjian-kinerja': 'Perjanjian Kinerja',
  'sasaran-program': 'Sasaran Program',
  'master-sasaran-program': 'Master Sasaran Program',
  'sasaran-kegiatan': 'Sasaran Kegiatan',
  'master-sasaran-kegiatan': 'Master Sasaran Kegiatan',
  cascading: 'Cascading',
  'rencana-aksi': 'Master Rencana Aksi',
  'pemantauan-kinerja': 'Pemantauan',
  'riwayat-laporan': 'Riwayat Laporan',
  laporan: 'Laporan',
  'manajemen-dokumen': 'Manajemen Dokumen',
  'manajemen-berita': 'Manajemen Berita',
  'master-unit-kerja': 'Master Unit Kerja',
  'master-user': 'Master User',
  'kelola-periode': 'Kelola Periode',
  'kelola-periode-tahunan': 'Kelola tahunan',
  'kelola-kalender-triwulan': 'Kalender Triwulan',
  'master-visi-misi-tujuan': 'Master Visi, Misi, Tujuan',
}

function titleFromSegment(segment: string, fullPath: string, index: number, segments: string[]) {
  if (index > 0 && segments[index - 1] === 'perencanaan' && segment === 'rencana-aksi') {
    return 'Perencanaan Rencana Aksi'
  }
  if (index > 0 && segments[index - 1] === 'pemantauan-kinerja' && segment === 'rencana-aksi') {
    return 'Pemantauan Rencana Aksi'
  }
  if (segment === 'rencana-aksi') {
    const scope = detectKinerjaScopeFromPath(fullPath, 'rencana-aksi')
    if (scope === 'perencanaan') return 'Perencanaan Rencana Aksi'
    if (scope === 'pemantauan') return 'Pemantauan Rencana Aksi'
    return 'Master Rencana Aksi'
  }
  if (segment === 'sasaran-strategis') {
    const scope = detectKinerjaScopeFromPath(fullPath, 'sasaran-strategis')
    if (scope === 'master') return 'Master Sasaran Strategis'
    if (scope === 'pemantauan') return 'Pemantauan Sasaran Strategis'
    return labelMap[segment] ?? 'Perencanaan Sasaran Strategis'
  }
  if (labelMap[segment]) return labelMap[segment]
  return segment
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

const breadcrumbs = computed<BreadcrumbItem[]>(() => {
  const slugParam = String(route.params.slug || '').toLowerCase()
  if (!slugParam) return []

  const segments = route.path.split('/').filter(Boolean)
  const fullPath = route.path
  return segments.map((segment, index) => {
    const label = index === 0 ? slugParam.toUpperCase() : titleFromSegment(segment, fullPath, index, segments)
    return {
      label,
      path: `/${segments.slice(0, index + 1).join('/')}`,
    }
  })
})
</script>
