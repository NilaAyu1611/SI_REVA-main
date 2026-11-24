<template>
  <div
    class="ra-view-page w-full min-w-0 max-w-5xl mx-auto space-y-5 pb-12"
    :class="scope === 'perencanaan' ? 'ra-view-page--planning' : ''"
  >
    <KinerjaModuleNotice feature="rencana-aksi" :scope="scope" />

    <nav class="ra-view-nav" aria-label="Navigasi">
      <NuxtLink :to="listLink" class="ra-view-back">
        <IconArrowLeft :size="16" stroke-width="2" />
        Kembali ke {{ copy.listTitle }}
      </NuxtLink>
    </nav>

    <header class="ra-view-hero">
      <div class="ra-view-hero-main">
        <p class="ra-view-eyebrow">{{ copy.eyebrow }}</p>
        <h1 class="ra-view-title">{{ copy.detailTitle }}</h1>
        <p class="ra-view-subtitle">
          {{ copy.listSubtitle }}
        </p>
      </div>
      <div v-if="detail && !loading" class="ra-view-id-block">
        <span class="ra-view-id-label">ID data</span>
        <span class="ra-view-id-value tabular-nums">{{ detail.id }}</span>
      </div>
    </header>

    <div v-if="loading" class="ra-view-panel py-20 text-center">
      <div
        class="w-10 h-10 mx-auto rounded-full border-4 border-slate-100 border-t-[var(--sv-brand-700,#2c78c8)] animate-spin"
        aria-hidden="true"
      />
      <p class="mt-4 text-sm font-semibold text-slate-600">Memuat detail rencana aksi…</p>
    </div>

    <template v-else-if="detail">
      <PerencanaanRaPaketWorkflowPanel
        v-if="scope === 'perencanaan' && indikatorKinerjaId > 0"
        :indikator-kinerja-id="indikatorKinerjaId"
        :planning-level="raAnchor"
        :unit-kerja-id="detailUnitId"
        :tahun="planningTahun"
        :activity-count="activityCountForIndikator"
        :indikator-label="ikskLabel"
        :list-href="listLinkWithTahun"
        :show-steps="false"
        :show-actions="false"
        :can-submit-from-here="false"
      />

      <div class="ra-view-meta-bar">
        <div class="ra-view-meta-item">
          <IconBuilding :size="18" class="ra-view-meta-icon" aria-hidden="true" />
          <div>
            <span class="ra-view-meta-label">Unit Eselon II</span>
            <p class="ra-view-meta-value">{{ unitLabel }}</p>
          </div>
        </div>
        <div class="ra-view-meta-divider" aria-hidden="true" />
        <div class="ra-view-meta-item">
          <IconTarget :size="18" class="ra-view-meta-icon" aria-hidden="true" />
          <div>
            <span class="ra-view-meta-label">{{ metaSasaranShortLabel }}</span>
            <p class="ra-view-meta-value">{{ metaSasaranValue }}</p>
          </div>
        </div>
      </div>

      <section class="ra-view-panel" aria-labelledby="ra-rel-heading">
        <div class="ra-view-panel-head">
          <IconRoute :size="20" stroke-width="2" class="text-[var(--sv-brand-700,#2c78c8)]" aria-hidden="true" />
          <h2 id="ra-rel-heading" class="ra-view-panel-title">Keterkaitan Renstra</h2>
        </div>
        <dl v-if="raAnchor === 'strategis'" class="ra-view-dl">
          <div class="ra-view-dl-row ra-view-dl-row-full">
            <dt>Sasaran strategis (SS)</dt>
            <dd>
              <span class="ra-sk-kode">{{ ssContext.kode }}</span>
              <p class="ra-sk-text">{{ ssContext.sasaranNama }}</p>
            </dd>
          </div>
          <div class="ra-view-dl-row ra-view-dl-row-full">
            <dt>Indikator kinerja strategis (SS-n.m)</dt>
            <dd class="ra-iksk-text">{{ ikskLabel }}</dd>
          </div>
          <div class="ra-view-dl-row">
            <dt>Tahun perencanaan</dt>
            <dd class="tabular-nums">{{ planningTahun }}</dd>
          </div>
        </dl>
        <dl v-else-if="raAnchor === 'program'" class="ra-view-dl">
          <div class="ra-view-dl-row ra-view-dl-row-full">
            <dt>Sasaran program (SP)</dt>
            <dd>
              <span class="ra-sk-kode">{{ spContext.kode }}</span>
              <p class="ra-sk-text">{{ spContext.sasaranNama }}</p>
            </dd>
          </div>
          <div class="ra-view-dl-row ra-view-dl-row-full">
            <dt>Indikator kinerja program (SP-n.m)</dt>
            <dd class="ra-iksk-text">{{ ikskLabel }}</dd>
          </div>
          <div class="ra-view-dl-row">
            <dt>Unit eselon II</dt>
            <dd>{{ unitLabel }}</dd>
          </div>
        </dl>
        <dl v-else class="ra-view-dl">
          <div class="ra-view-dl-row">
            <dt>Sasaran program (SP)</dt>
            <dd>{{ spLabel }}</dd>
          </div>
          <div class="ra-view-dl-row ra-view-dl-row-full">
            <dt>Sasaran kegiatan (SK)</dt>
            <dd>
              <span class="ra-sk-kode">{{ kodeSkLabel }}</span>
              <p class="ra-sk-text">{{ sasaranTitle }}</p>
            </dd>
          </div>
          <div class="ra-view-dl-row ra-view-dl-row-full">
            <dt>Indikator kinerja (SK-n.m)</dt>
            <dd class="ra-iksk-text">{{ ikskLabel }}</dd>
          </div>
        </dl>
      </section>

      <section class="ra-view-panel" aria-labelledby="ra-akt-heading">
        <div class="ra-view-panel-head">
          <IconListDetails :size="20" stroke-width="2" class="text-[var(--sv-brand-700,#2c78c8)]" aria-hidden="true" />
          <h2 id="ra-akt-heading" class="ra-view-panel-title">Uraian rencana aksi / aktivitas</h2>
        </div>
        <div class="ra-view-prose">
          <p class="ra-view-activity">{{ activityText }}</p>
        </div>
      </section>

      <footer class="ra-view-footer">
        <NuxtLink :to="listLink" class="ra-view-btn-secondary"> Tutup </NuxtLink>
        <NuxtLink v-if="canInput && canEditActivity" :to="editLinkWithTahun" class="ra-view-btn-primary">
          <IconPencil :size="17" stroke-width="2" />
          {{ paketUi.pkgStatus === 'rejected' ? 'Revisi aktivitas' : 'Ubah rencana aksi' }}
        </NuxtLink>
        <p v-else-if="canInput && !canEditActivity" class="ra-view-locked-note">
          Usulan {{ paketUi.label.toLowerCase() }} — aktivitas hanya dapat dilihat. Riwayat ada di panel atas.
        </p>
      </footer>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { KinerjaModuleScope } from '@/constants/kinerjaModules'
import KinerjaModuleNotice from '@/components/kinerja/KinerjaModuleNotice.vue'
import PerencanaanRaPaketWorkflowPanel from '@/components/kinerja/PerencanaanRaPaketWorkflowPanel.vue'
import { getRenstraDefaultYear } from '@/utils/masterSasaranDisplay'
import {
  rencanaAksiAnchorKind,
  rencanaAksiIndikatorKinerjaId,
} from '@/utils/masterRencanaAksiRows'
import {
  findFlatIndikatorRow,
  normalizeFlatSasaranList,
  resolveFlatRowIds,
} from '@/utils/sasaranStrategisApi'
import { raPaketStatusUiForIndikator, rencanaAksiLinesForIndikator } from '@/utils/rencanaAksiPaketIntegration'
import { useRencanaAksiModule } from '@/composables/useRencanaAksiModule'

const props = withDefaults(
  defineProps<{
    scope?: KinerjaModuleScope
  }>(),
  { scope: 'master' },
)

const { copy, routes } = useRencanaAksiModule(props.scope)
import {
  IconArrowLeft,
  IconBuilding,
  IconListDetails,
  IconPencil,
  IconRoute,
  IconTarget,
} from '@tabler/icons-vue'
import { useToast } from '#imports'
import { useAuthUser } from '~/composables/useAuthUser'
import {
  displayKodeSk,
  enrichRencanaAksiFromSkMaster,
  formatSkIndikatorSummaryForSk,
  rencanaAksiSasaranLabel,
  rencanaAksiSkId,
  rencanaAksiTitle,
  spIndukFromRaRow,
  unwrapRencanaAksiApiRow,
  type RawRencanaAksiRow,
} from '@/utils/masterRencanaAksiRows'
import {
  parseSasaranKegiatanApiList,
  spIndukLabel,
  type RawSasaranKegiatanRow,
} from '@/utils/masterSasaranKegiatanRows'
import { sasaranNamaTanpaKode } from '@/utils/renstraLanOfficial'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const { role } = useAuthUser()

const recordId = computed(() => Number(route.query.id))

const listLink = computed(() => routes.value.list)

const planningTahun = computed(() => {
  const q = Number(route.query.tahun)
  if (Number.isFinite(q) && q >= 2025 && q <= 2029) return q
  return Number(getRenstraDefaultYear())
})

const listLinkWithTahun = computed(() => `${listLink.value}?tahun=${planningTahun.value}`)
const editLinkWithTahun = computed(() => {
  const base = routes.value.edit(recordId.value)
  const sep = base.includes('?') ? '&' : '?'
  return `${base}${sep}tahun=${planningTahun.value}`
})

const { data: allRaList } = await useFetch(copy.value.apiPath, {
  default: () => [],
  watch: [copy],
})

const indikatorKinerjaId = computed(() => {
  const d = bareDetail.value
  if (!d) return 0
  return rencanaAksiIndikatorKinerjaId(d)
})

const raAnchor = computed(() =>
  bareDetail.value ? rencanaAksiAnchorKind(bareDetail.value) : 'kegiatan',
)
const detailUnitId = computed(() =>
  Number(bareDetail.value?.unitKerjaId ?? bareDetail.value?.unit_kerja_id ?? 0) || null,
)

const { data: ssMaster } = await useFetch('/api/sasaran-strategis', { default: () => [] })

const { data: spMaster } = await useFetch('/api/sasaran-program', { default: () => [] })

const activityCountForIndikator = computed(() => {
  const iku = indikatorKinerjaId.value
  if (!iku) return 0
  return rencanaAksiLinesForIndikator(allRaList.value, iku, {
    planningLevel: raAnchor.value, unitKerjaId: detailUnitId.value, tahun: planningTahun.value,
  }).length
})

const paketUi = computed(() =>
  raPaketStatusUiForIndikator({
    indikatorKinerjaId: indikatorKinerjaId.value,
    tahun: planningTahun.value,
    activityCount: activityCountForIndikator.value,
    pkApproved: true,
    planningLevel: raAnchor.value,
    unitKerjaId: detailUnitId.value,
  }),
)

const canEditActivity = computed(
  () => props.scope !== 'perencanaan' || paketUi.value.canEditActivities,
)

const canInput = computed(() => {
  const r = role.value?.toLowerCase()
  return r === 'super_admin' || r === 'admin' || r === 'unit_kerja'
})

onMounted(() => {
  if (!import.meta.client) return
  if (route.hash === '#riwayat') {
    requestAnimationFrame(() => {
      document.getElementById('riwayat')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }
})

const { data: rawDetail, pending: loadingRa } = await useFetch(
  () => (recordId.value > 0 ? `${copy.value.apiPath}?id=${recordId.value}` : null),
  { watch: [recordId, copy], default: () => null },
)

const { data: skMaster, pending: loadingSk } = await useFetch('/api/sasaran-kegiatan', {
  default: () => [],
})

const bareDetail = computed(() => unwrapRencanaAksiApiRow(rawDetail.value))

const skById = computed(() => {
  const map = new Map<number, RawSasaranKegiatanRow>()
  for (const row of parseSasaranKegiatanApiList(skMaster.value ?? [])) {
    const id = Number(row.id)
    if (id) map.set(id, row)
  }
  return map
})

const linkSkId = computed(() => (bareDetail.value ? rencanaAksiSkId(bareDetail.value) : 0))

const { data: ikForSk } = await useFetch(
  () =>
    raAnchor.value === 'kegiatan' && linkSkId.value > 0
      ? `/api/indikator-kinerja?sk_id=${linkSkId.value}`
      : null,
  { watch: [linkSkId, raAnchor], default: () => [] },
)

const detail = computed((): RawRencanaAksiRow | null => {
  const base = bareDetail.value
  if (!base) return null
  if (rencanaAksiAnchorKind(base) !== 'kegiatan') return base
  const sk = skById.value.get(rencanaAksiSkId(base)) ?? null
  const skKode = displayKodeSk(base, skMaster.value ?? [], rencanaAksiSkId(base))
  const iksk = formatSkIndikatorSummaryForSk(ikForSk.value, skKode)
  return enrichRencanaAksiFromSkMaster(base, sk, iksk, skMaster.value ?? [])
})

const loading = computed(
  () => loadingRa.value || (raAnchor.value === 'kegiatan' && loadingSk.value),
)

watch(
  () => [loadingRa.value, recordId.value, bareDetail.value] as const,
  ([pending, id, row]) => {
    if (pending) return
    if (!id || id <= 0) {
      router.replace(listLink.value)
      return
    }
    if (!row) {
      toast.error('Data tidak ditemukan')
      router.replace(listLink.value)
    }
  },
  { immediate: true },
)

const unitLabel = computed(() => {
  if (raAnchor.value === 'strategis') {
    return String(ssContext.value.unit || 'Lembaga Administrasi Negara').trim()
  }
  return String(detail.value?.unitKerjaNama ?? detail.value?.unit_kerja ?? '—').trim() || '—'
})

const ssContext = computed(() => {
  const d = bareDetail.value
  const indId = d ? rencanaAksiIndikatorKinerjaId(d) : 0
  const ssId = Number(d?.skId ?? d?.sk_id ?? 0)
  const flat = normalizeFlatSasaranList(ssMaster.value ?? [])
  const row =
    (indId > 0 ? findFlatIndikatorRow(flat, ssId, indId) : null) ??
    flat.find((r) => resolveFlatRowIds(r).indId === indId)
  if (!row) {
    return {
      kode: 'SS',
      sasaranNama: '—',
      unit: 'Lembaga Administrasi Negara',
    }
  }
  const ids = resolveFlatRowIds(row)
  const kode = String(row.kodeSs ?? row.kode_ss ?? row.kode ?? `SS.${ids.ssId}`).trim()
  const nama = sasaranNamaTanpaKode(
    String(row.sasaranText ?? row.sasaran_strategis_text ?? row.nama_ss ?? '').trim(),
  )
  return {
    kode,
    sasaranNama: nama || '—',
    unit: String(row.unit_kerja ?? row.pengampu ?? 'Lembaga Administrasi Negara').trim(),
  }
})

const spContext = computed(() => {
  const d = bareDetail.value
  const indId = d ? rencanaAksiIndikatorKinerjaId(d) : 0
  const list = (Array.isArray(spMaster.value) ? spMaster.value : []) as Record<string, unknown>[]
  const row = list.find((r) => Number(r.indikatorId ?? r.indikator_id) === indId)
  if (!row) {
    return { kode: 'SP', sasaranNama: '—' }
  }
  const kode = String(row.kode ?? row.kode_sp ?? 'SP').trim()
  const nama = sasaranNamaTanpaKode(
    String(row.sasaran_program_text ?? row.nama_sp ?? '').trim(),
  )
  return { kode, sasaranNama: nama || '—' }
})

const metaSasaranShortLabel = computed(() => {
  if (raAnchor.value === 'strategis') return 'Sasaran strategis'
  if (raAnchor.value === 'program') return 'Sasaran program'
  return 'Sasaran kegiatan'
})

const metaSasaranValue = computed(() => {
  if (raAnchor.value === 'strategis') return ssContext.value.kode
  if (raAnchor.value === 'program') return spContext.value.kode
  return kodeSkLabel.value
})

const kodeSkLabel = computed(() =>
  detail.value ? displayKodeSk(detail.value, skMaster.value ?? []) : '—',
)

const spLabel = computed(() => {
  const d = detail.value
  if (!d) return '—'
  let label = spIndukFromRaRow(d)
  if (label && label !== '—') return label
  const sk = skById.value.get(rencanaAksiSkId(d))
  if (sk) {
    label = spIndukLabel(sk)
    if (label && label !== '—') return label
  }
  return '—'
})

const sasaranTitle = computed(() => {
  if (!detail.value) return '—'
  const raw = rencanaAksiSasaranLabel(detail.value)
  return sasaranNamaTanpaKode(raw) || raw || '—'
})

const ikskLabel = computed(() =>
  String(detail.value?.indikatorRingkasan ?? detail.value?.indikatorNama ?? '—').trim() || '—',
)

const activityText = computed(() => {
  if (!detail.value) return '—'
  return rencanaAksiTitle(detail.value) || '—'
})

</script>

<style scoped>
.ra-view-nav {
  padding: 0 0.125rem;
}

.ra-view-back {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--sv-brand-700, #2c78c8);
}

.ra-view-back:hover {
  color: var(--sv-brand-900, #164a7a);
}

.ra-view-hero {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 1.25rem 1.375rem;
  background: linear-gradient(118deg, var(--sv-brand-50, #f3f8fc) 0%, #fff 55%);
  border: 1px solid var(--sv-brand-100, #cbdeec);
  border-radius: 0.75rem;
}

@media (min-width: 640px) {
  .ra-view-hero {
    flex-direction: row;
    align-items: flex-start;
    justify-content: space-between;
  }
}

.ra-view-eyebrow {
  margin: 0;
  font-size: 0.6875rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--sv-brand-700, #2c78c8);
}

.ra-view-title {
  margin: 0.25rem 0 0;
  font-size: 1.375rem;
  font-weight: 800;
  color: var(--sv-brand-900, #164a7a);
  line-height: 1.25;
}

.ra-view-subtitle {
  margin: 0.35rem 0 0;
  font-size: 0.8125rem;
  color: #64748b;
  line-height: 1.45;
  max-width: 36rem;
}

.ra-view-id-block {
  flex-shrink: 0;
  padding: 0.625rem 1rem;
  background: #fff;
  border: 1px solid var(--sv-brand-100, #cbdeec);
  border-radius: 0.5rem;
  text-align: center;
  min-width: 5.5rem;
}

.ra-view-id-label {
  display: block;
  font-size: 0.625rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #94a3b8;
}

.ra-view-id-value {
  display: block;
  margin-top: 0.15rem;
  font-size: 1.25rem;
  font-weight: 800;
  color: var(--sv-brand-800, #1d5691);
}

.ra-view-panel {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 0.625rem;
  box-shadow: 0 1px 2px rgb(15 23 42 / 0.04);
}

.ra-view-meta-bar {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  padding: 1rem 1.125rem;
  background: #fff;
  border: 1px solid var(--sv-brand-100, #cbdeec);
  border-radius: 0.625rem;
}

@media (min-width: 640px) {
  .ra-view-meta-bar {
    flex-direction: row;
    align-items: center;
  }
}

.ra-view-meta-item {
  display: flex;
  align-items: flex-start;
  gap: 0.625rem;
  min-width: 0;
  flex: 1;
}

.ra-view-meta-icon {
  flex-shrink: 0;
  color: var(--sv-brand-700, #2c78c8);
  margin-top: 0.125rem;
}

.ra-view-meta-label {
  display: block;
  font-size: 0.625rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #94a3b8;
}

.ra-view-meta-value {
  margin: 0.2rem 0 0;
  font-size: 0.875rem;
  font-weight: 600;
  color: #1e293b;
  line-height: 1.4;
}

.ra-view-meta-divider {
  display: none;
  width: 1px;
  align-self: stretch;
  background: var(--sv-brand-100, #cbdeec);
}

@media (min-width: 640px) {
  .ra-view-meta-divider {
    display: block;
  }
}

.ra-view-panel-head {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  padding: 0.875rem 1.125rem;
  border-bottom: 1px solid var(--sv-brand-100, #cbdeec);
  background: var(--sv-brand-50, #f3f8fc);
}

.ra-view-panel-head-tight {
  align-items: flex-start;
}

.ra-view-panel-title {
  margin: 0;
  font-size: 0.8125rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--sv-brand-900, #164a7a);
}

.ra-view-panel-hint {
  margin: 0.2rem 0 0;
  font-size: 0.6875rem;
  color: #64748b;
  font-weight: 500;
  text-transform: none;
  letter-spacing: normal;
}

.ra-view-dl {
  margin: 0;
  padding: 1rem 1.125rem 1.125rem;
  display: grid;
  gap: 1rem;
}

@media (min-width: 768px) {
  .ra-view-dl {
    grid-template-columns: 1fr 1fr;
  }
}

.ra-view-dl-row {
  margin: 0;
}

.ra-view-dl-row-full {
  grid-column: 1 / -1;
}

.ra-view-dl dt {
  margin: 0;
  font-size: 0.625rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #94a3b8;
}

.ra-view-dl dd {
  margin: 0.35rem 0 0;
  font-size: 0.875rem;
  font-weight: 600;
  color: #334155;
  line-height: 1.45;
}

.ra-sk-kode {
  display: inline-block;
  font-family: ui-monospace, monospace;
  font-size: 0.6875rem;
  font-weight: 800;
  color: var(--sv-brand-700, #2c78c8);
  background: var(--sv-brand-50, #f3f8fc);
  border: 1px solid var(--sv-brand-100, #cbdeec);
  padding: 0.1rem 0.4rem;
  border-radius: 0.25rem;
}

.ra-sk-text {
  margin: 0.5rem 0 0;
  font-size: 0.875rem;
  font-weight: 600;
  color: #1e293b;
  line-height: 1.5;
}

.ra-iksk-text {
  font-weight: 500;
  color: #475569;
}

.ra-view-prose {
  padding: 1.125rem 1.25rem 1.25rem;
}

.ra-view-activity {
  margin: 0;
  padding: 1rem 1.125rem;
  font-size: 0.9375rem;
  font-weight: 500;
  color: #1e293b;
  line-height: 1.65;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
  white-space: pre-wrap;
  word-break: break-word;
}

.ra-vth {
  padding: 0.55rem 0.75rem;
  text-align: left;
  font-size: 0.625rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #f8fafc;
  background: linear-gradient(180deg, var(--sv-brand-800, #1d5691) 0%, var(--sv-brand-900, #0e3359) 100%);
  border-bottom: 2px solid #163a61;
}

.ra-vth-num {
  text-align: center;
  width: 4.5rem;
}

.ra-vtd {
  padding: 0.75rem;
  border-bottom: 1px solid #f1f5f9;
  vertical-align: middle;
}

.ra-vtd-label {
  font-weight: 600;
  color: #475569;
}

.ra-vtd-num {
  text-align: center;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: #334155;
}

.ra-vtd-em {
  color: var(--sv-brand-800, #1d5691);
  font-size: 1rem;
}

.ra-vfoot {
  padding: 0.625rem 0.75rem;
  font-size: 0.75rem;
  color: #64748b;
  background: var(--sv-brand-50, #f3f8fc);
  border-top: 1px solid var(--sv-brand-100, #cbdeec);
}

.ra-view-footer {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  align-items: center;
  gap: 0.625rem;
  padding-top: 0.5rem;
}

.ra-view-locked-note {
  margin: 0;
  font-size: 0.75rem;
  font-weight: 600;
  color: #92400e;
}

.ra-view-btn-secondary,
.ra-view-btn-primary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.375rem;
  padding: 0.625rem 1.25rem;
  font-size: 0.8125rem;
  font-weight: 700;
  border-radius: 0.5rem;
  min-height: 2.625rem;
}

.ra-view-btn-secondary {
  color: #475569;
  background: #fff;
  border: 1px solid #cbd5e1;
}

.ra-view-btn-secondary:hover {
  background: #f8fafc;
}

.ra-view-btn-primary {
  color: #fff;
  background: var(--sv-brand-800, #1d5691);
  border: 1px solid var(--sv-brand-900, #164a7a);
}

.ra-view-btn-primary:hover {
  background: var(--sv-brand-900, #164a7a);
}

</style>
