<template>
  <div class="mikro-wrap">
    <p class="mikro-hint">
      Tampilan matriks (model display mikro): satu baris per rantai SS → indikator strategis → program → kegiatan → IKU.
    </p>
    <div class="mikro-scroll">
      <table class="mikro-table">
        <thead>
          <tr>
            <th class="col-no">No</th>
            <th>Sasaran strategis</th>
            <th>Indikator strategis</th>
            <th>Sasaran program</th>
            <th>Sasaran kegiatan</th>
            <th>Unit kerja</th>
            <th>Indikator kinerja (IKU)</th>
            <th class="col-target">Target {{ year }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, idx) in rows" :key="row.key">
            <td class="col-no tabular-nums">{{ idx + 1 }}</td>
            <td>{{ row.ssText }}</td>
            <td>
              <span v-if="row.isKode" class="cell-kode">{{ row.isKode }}</span>
              {{ row.isNama || '—' }}
            </td>
            <td>{{ row.spText }}</td>
            <td>{{ row.skText }}</td>
            <td>{{ row.unitKerja || '—' }}</td>
            <td>{{ row.ikuNama || '—' }}</td>
            <td class="col-target tabular-nums font-bold text-emerald-700">
              {{ row.target ?? '—' }}
            </td>
          </tr>
          <tr v-if="!rows.length">
            <td colspan="8" class="empty-cell">Belum ada data cascading untuk tahun {{ year }}.</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type {
  CascadingIsNode,
  CascadingSkNode,
  CascadingSpNode,
  CascadingSsNode,
} from '@/components/kinerja/CascadingKinerjaTree.vue'

export type MikroRow = {
  key: string
  ssText: string
  isKode?: string
  isNama?: string
  spText: string
  skText: string
  unitKerja?: string
  ikuNama?: string
  target?: string | number | null
}

const props = defineProps<{
  year: string
  sasaranStrategis: CascadingSsNode[]
  programs: CascadingSpNode[]
  kegiatan: CascadingSkNode[]
  indikatorStrategis?: CascadingIsNode[]
}>()

const rows = computed((): MikroRow[] => {
  const out: MikroRow[] = []
  const isList = props.indikatorStrategis ?? []

  for (const ss of props.sasaranStrategis) {
    const programs = props.programs.filter((p) => p.ssId === ss.id)
    const isForSs = isList.filter((is) => Number(is.ssId) === ss.id)
    const isFallback = isForSs.length
      ? isForSs
      : [{ id: 0, ssId: ss.id, nama: '—', kode: '' }]

    if (!programs.length) {
      for (const is of isFallback) {
        out.push({
          key: `ss-${ss.id}-is-${is.id}-empty`,
          ssText: ss.sasaranText,
          isKode: is.kode,
          isNama: is.nama,
          spText: '—',
          skText: '—',
        })
      }
      continue
    }

    for (const sp of programs) {
      const skList = props.kegiatan.filter((k) => k.spId === sp.id)
      if (!skList.length) {
        const is = isForSs[0] ?? { id: 0, nama: '—', kode: '' }
        out.push({
          key: `sp-${sp.id}-empty`,
          ssText: ss.sasaranText,
          isKode: is.kode,
          isNama: is.nama,
          spText: sp.sasaranText,
          skText: '—',
          unitKerja: sp.unitKerja,
        })
        continue
      }

      for (const sk of skList) {
        const inds = sk.indicators?.length
          ? sk.indicators
          : [{ id: 0, nama: '—', target: null }]
        const is = isForSs[0] ?? { id: 0, nama: '—', kode: '' }

        for (const ind of inds) {
          out.push({
            key: `sk-${sk.id}-iku-${ind.id}`,
            ssText: ss.sasaranText,
            isKode: is.kode,
            isNama: is.nama,
            spText: sp.sasaranText,
            skText: sk.sasaranText,
            unitKerja: sk.unitKerja || sp.unitKerja,
            ikuNama: ind.nama,
            target: ind.target,
          })
        }
      }
    }
  }

  return out
})
</script>

<style scoped>
.mikro-wrap {
  border-radius: 1rem;
  border: 1px solid #e2e8f0;
  background: #fff;
  overflow: hidden;
}

.mikro-hint {
  padding: 0.75rem 1rem;
  font-size: 0.75rem;
  font-weight: 600;
  color: #64748b;
  border-bottom: 1px solid #f1f5f9;
  background: #f8fafc;
}

.mikro-scroll {
  overflow-x: auto;
}

.mikro-table {
  width: 100%;
  min-width: 56rem;
  border-collapse: collapse;
  font-size: 0.75rem;
}

.mikro-table thead {
  background: #1e3a8a;
  color: #fff;
}

.mikro-table th {
  padding: 0.55rem 0.65rem;
  text-align: left;
  font-size: 0.625rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  white-space: nowrap;
}

.mikro-table td {
  padding: 0.5rem 0.65rem;
  border-bottom: 1px solid #f1f5f9;
  vertical-align: top;
  line-height: 1.4;
  color: #334155;
}

.mikro-table tbody tr:hover {
  background: #f8fafc;
}

.col-no {
  width: 2.5rem;
  text-align: center;
}

.col-target {
  min-width: 4.5rem;
  text-align: right;
}

.cell-kode {
  display: inline-block;
  font-weight: 800;
  font-size: 0.625rem;
  color: #1d4ed8;
  margin-right: 0.25rem;
}

.empty-cell {
  text-align: center;
  padding: 2rem;
  color: #94a3b8;
  font-weight: 600;
}
</style>