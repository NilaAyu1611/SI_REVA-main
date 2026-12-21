<template>
  <div
    ref="wrapRef"
    class="cascade-tree-wrap custom-scroll"
    :class="{
      'cascade-tree-wrap--fitted': isFitted,
      'cascade-tree-wrap--zoom-pan': props.allowZoomPan,
      'cascade-tree-wrap--panning': isPanning,
    }"
    :style="wrapStyle"
    @pointerdown="onWrapPointerDown"
    @pointermove="onWrapPointerMove"
    @pointerup="onWrapPointerUp"
    @pointercancel="onWrapPointerUp"
    @pointerleave="onWrapPointerUp"
  >
    <div class="cascade-tree" :class="{ 'cascade-tree--readable': props.readable }" :style="treeStyle">
      <div class="lan-card">
        <p class="lan-card__kicker">Institusi</p>
        <p class="lan-card__title">Lembaga Administrasi Negara</p>
        <p class="lan-card__sub">Cascading kinerja · Tahun {{ year }}</p>
      </div>

      <p v-if="loadError" class="cascade-load-error" role="alert">
        {{ loadError }}
      </p>
      <p v-else-if="!sasaranStrategis.length" class="cascade-empty">
        Belum ada data sasaran strategis untuk ditampilkan.
      </p>

      <template v-else>
        <div class="cascade-trunk cascade-trunk--root" aria-hidden="true" />
        <ul class="ss-level" role="list">
        <li
          v-for="ss in sasaranStrategis"
          :key="ss.id"
          class="ss-item"
        >
          <article class="ss-card cascade-card--clickable" @click="emitDetail('indikator', 'strategis', ss)">
            <div class="cascade-card__chips" @click.stop>
              <button
                type="button"
                class="cascade-chip cascade-chip--is"
                title="Indikator strategis"
                @click="emitDetail('indikator', 'strategis', ss)"
              >
                IS
              </button>
              <button
                type="button"
                class="cascade-chip cascade-chip--ra"
                title="Rencana aksi"
                @click="emitDetail('ra', 'strategis', ss)"
              >
                RA
              </button>
              <button
                type="button"
                class="cascade-chip cascade-chip--pk"
                title="Capaian pemantauan"
                @click="emitDetail('capaian', 'strategis', ss)"
              >
                Capaian
              </button>
            </div>
            <span class="badge ss-badge">Sasaran Strategis</span>
            <h3 class="ss-card__title">{{ ss.sasaranText }}</h3>
            <p v-if="ss.unitKerja" class="ss-card__sub">Pengampu: {{ ss.unitKerja }}</p>
            <div v-if="indikatorForSs(ss.id).length" class="ss-card__is">
              <p class="ss-card__is-label">Indikator strategis</p>
              <ul class="ss-card__is-list">
                <li
                  v-for="is in indikatorForSs(ss.id)"
                  :key="is.id"
                  class="ss-card__is-item"
                  :title="is.nama"
                >
                  <p class="ss-card__is-line">
                    <span v-if="is.kode" class="is-kode">{{ is.kode }}</span>
                    {{ is.nama }}
                  </p>
                    <p
                      v-if="showCrossCutting && instansiParts(is.instansiTerkait).length"
                      class="cascade-instansi-line cascade-instansi-line--on-ss"
                    >
                      <span class="cascade-instansi-line__label">Inst.</span>
                      <span class="cascade-instansi-chips">
                        <component
                          :is="crossCuttingChipTag(tag)"
                          v-for="(tag, tIdx) in instansiChipsFor(is.instansiTerkait).shown"
                          :key="`${is.id}-t-${tIdx}`"
                          :type="isCrossCuttingInstansi(tag) ? 'button' : undefined"
                          class="cascade-instansi-chip cascade-instansi-chip--on-ss"
                          :class="{ 'cascade-instansi-chip--cross': isCrossCuttingInstansi(tag) }"
                          :title="tag"
                          @click.stop="onInstansiChipClick(tag)"
                        >{{ tag }}</component>
                        <button
                          v-if="instansiChipsFor(is.instansiTerkait).more > 0"
                          type="button"
                          class="cascade-instansi-chip cascade-instansi-chip--on-ss cascade-instansi-chip--more"
                          :title="instansiDisplay(is.instansiTerkait)"
                          @click.stop="onInstansiMoreClick(is.instansiTerkait)"
                        >+{{ instansiChipsFor(is.instansiTerkait).more }}</button>
                      </span>
                    </p>
                </li>
              </ul>
            </div>
            <div class="ss-card__stats">
              <span>SP: <b>{{ programsForSs(ss.id).length }}</b></span>
              <span>SK: <b>{{ kegiatanCountForSs(ss.id) }}</b></span>
            </div>
          </article>

          <ul v-if="programsForSs(ss.id).length" class="sp-level" role="list">
            <li
              v-for="sp in programsForSs(ss.id)"
              :key="sp.id"
              class="sp-item"
            >
              <article class="sp-card cascade-card--clickable" @click="emitDetail('indikator', 'program', sp, ss)">
                <div class="cascade-card__chips" @click.stop>
                  <button
                    type="button"
                    class="cascade-chip cascade-chip--is"
                    title="Indikator program"
                    @click="emitDetail('indikator', 'program', sp, ss)"
                  >
                    IP
                  </button>
                  <button
                    type="button"
                    class="cascade-chip cascade-chip--ra"
                    title="Rencana aksi"
                    @click="emitDetail('ra', 'program', sp, ss)"
                  >
                    RA
                  </button>
                  <button
                    type="button"
                    class="cascade-chip cascade-chip--pk"
                    title="Capaian pemantauan"
                    @click="emitDetail('capaian', 'program', sp, ss)"
                  >
                    Capaian
                  </button>
                </div>
                <span class="badge sp-badge">Sasaran Program</span>
                <h4 class="sp-card__text">{{ sp.sasaranText }}</h4>
                <div v-if="indikatorProgramForSp(sp.id).length" class="sp-card__ikp">
                  <div
                    v-for="ip in indikatorProgramForSp(sp.id)"
                    :key="ip.id"
                    class="iku-row iku-row--ip"
                  >
                    <div class="iku-row__head">
                      <span class="iku-label iku-label--ip">IKP</span>
                      <p class="iku-text iku-text--ip">{{ ip.nama }}</p>
                    </div>
                    <p class="target-badge target-badge--ip">
                      Target {{ year }}: {{ formatTarget(ip.target) }}
                    </p>
                    <p
                      v-if="showCrossCutting && instansiParts(ip.instansiTerkait).length"
                      class="cascade-instansi-line cascade-instansi-line--on-sp"
                    >
                      <span class="cascade-instansi-line__label">Inst.</span>
                      <span class="cascade-instansi-chips">
                        <component
                          :is="crossCuttingChipTag(tag)"
                          v-for="(tag, tIdx) in instansiChipsFor(ip.instansiTerkait).shown"
                          :key="`${ip.id}-t-${tIdx}`"
                          :type="isCrossCuttingInstansi(tag) ? 'button' : undefined"
                          class="cascade-instansi-chip cascade-instansi-chip--on-sp"
                          :class="{ 'cascade-instansi-chip--cross': isCrossCuttingInstansi(tag) }"
                          :title="tag"
                          @click.stop="onInstansiChipClick(tag)"
                        >{{ tag }}</component>
                        <button
                          v-if="instansiChipsFor(ip.instansiTerkait).more > 0"
                          type="button"
                          class="cascade-instansi-chip cascade-instansi-chip--on-sp cascade-instansi-chip--more"
                          :title="instansiDisplay(ip.instansiTerkait)"
                          @click.stop="onInstansiMoreClick(ip.instansiTerkait)"
                        >+{{ instansiChipsFor(ip.instansiTerkait).more }}</button>
                      </span>
                    </p>
                  </div>
                </div>
                <p class="sp-card__stat">
                  SK: <b>{{ kegiatanForSp(sp.id).length }}</b>
                </p>
                <p class="sp-card__unit sp-card__footer">
                  <span class="card-footer__label">Pengampu:</span> {{ sp.unitKerja || '—' }}
                </p>
              </article>

              <ul v-if="kegiatanForSp(sp.id).length" class="sk-level" role="list">
                <li
                  v-for="sk in kegiatanForSp(sp.id)"
                  :key="sk.id"
                  class="sk-item"
                >
                  <article class="sk-card cascade-card--clickable" @click="emitDetail('indikator', 'kegiatan', sk, ss, sp)">
                    <div class="cascade-card__chips" @click.stop>
                      <button
                        type="button"
                        class="cascade-chip cascade-chip--is"
                        title="Indikator kinerja (IKU)"
                        @click="emitDetail('indikator', 'kegiatan', sk, ss, sp)"
                      >
                        IKU
                      </button>
                      <button
                        type="button"
                        class="cascade-chip cascade-chip--ra"
                        title="Rencana aksi"
                        @click="emitDetail('ra', 'kegiatan', sk, ss, sp)"
                      >
                        RA
                      </button>
                      <button
                        type="button"
                        class="cascade-chip cascade-chip--pk"
                        title="Capaian pemantauan"
                        @click="emitDetail('capaian', 'kegiatan', sk, ss, sp)"
                      >
                        Capaian
                      </button>
                    </div>
                    <span class="badge sk-badge">Sasaran Kegiatan</span>
                    <h5 class="sk-card__text">{{ sk.sasaranText }}</h5>
                    <div v-if="sk.indicators?.length" class="sk-card__iku">
                      <div
                        v-for="ind in sk.indicators"
                        :key="ind.id"
                        class="iku-row"
                      >
                        <p class="iku-label">IKU</p>
                        <p class="iku-text">{{ ind.nama }}</p>
                        <p class="target-badge">Target {{ year }}: {{ formatTarget(ind.target) }}</p>
                      </div>
                    </div>
                    <p v-else class="iku-empty">Belum ada indikator kinerja</p>
                    <p class="sk-card__unit sk-card__footer">
                      <span class="card-footer__label">Pengampu:</span> {{ sk.unitKerja || '—' }}
                    </p>
                  </article>
                </li>
              </ul>
              <p v-else class="level-empty">Belum ada sasaran kegiatan</p>
            </li>
          </ul>
          <p v-else class="level-empty level-empty--ss">Belum ada sasaran program</p>
        </li>
        </ul>
      </template>
    </div>

  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { parseInstansiTerkaitParts } from '@/utils/instansiTerkait'

export type CascadingSsNode = {
  id: number
  sasaranText: string
  unitKerja?: string
  instansiTerkait?: string
}

export type CascadingSpNode = {
  id: number
  ssId: number
  sasaranText: string
  unitKerja?: string
  instansiTerkait?: string
}

export type CascadingSkIndicator = {
  id: number
  nama: string
  target?: string | number | null
}

export type CascadingSkNode = {
  id: number
  spId: number
  sasaranText: string
  unitKerja?: string
  indicators?: CascadingSkIndicator[]
}

export type CascadingIsNode = {
  id: number
  ssId?: number
  nama: string
  kode?: string
  satuan?: string
  instansiTerkait?: string
}

export type CascadingIpNode = {
  id: number
  spId: number
  nama: string
  kode?: string
  satuan?: string
  instansiTerkait?: string
  target?: string | number | null
}

export type CascadingDetailEmit = {
  kind: 'indikator' | 'ra' | 'capaian'
  level: 'strategis' | 'program' | 'kegiatan'
  ssId?: number
  spId?: number
  skId?: number
  title: string
  sasaranLabel: string
  indikatorIds: number[]
  unitHint?: string
}

const props = defineProps<{
  year: string
  sasaranStrategis: CascadingSsNode[]
  programs: CascadingSpNode[]
  kegiatan: CascadingSkNode[]
  indikatorStrategis?: CascadingIsNode[]
  indikatorProgram?: CascadingIpNode[]
  /** Gagal memanggil API (mis. backend belum mengizinkan baca tanpa login). */
  loadError?: string | null
  /** Skala muat layar (null = gulir horizontal, gaya awal). */
  fitScale?: number | null
  fittedHeightPx?: number | null
  allowZoomPan?: boolean
  readable?: boolean
  /** Mode cross-cutting: tampilkan instansi terkait & chip lintas indikator dapat diklik. */
  showCrossCutting?: boolean
  crossCuttingNorms?: string[]
}>()

const emit = defineEmits<{
  detail: [CascadingDetailEmit]
  crossInstansi: [label: string]
}>()

const showCrossCutting = computed(() => props.showCrossCutting === true)

const crossCuttingNormSet = computed(
  () => new Set((props.crossCuttingNorms ?? []).map((n) => n.toLowerCase())),
)

function isCrossCuttingInstansi(tag: string) {
  return crossCuttingNormSet.value.has(tag.trim().toLowerCase())
}

function crossCuttingChipTag(tag: string) {
  return showCrossCutting.value && isCrossCuttingInstansi(tag) ? 'button' : 'span'
}

function onInstansiChipClick(tag: string) {
  if (!showCrossCutting.value || !isCrossCuttingInstansi(tag)) return
  emit('crossInstansi', tag.trim())
}

function onInstansiMoreClick(text?: string) {
  if (!showCrossCutting.value || !text) return
  const parts = parseInstansiTerkaitParts(text)
  const cross = parts.find((p) => isCrossCuttingInstansi(p))
  if (cross) emit('crossInstansi', cross)
  else if (parts[0]) emit('crossInstansi', parts[0])
}

function instansiParts(text?: string) {
  return parseInstansiTerkaitParts(text)
}

function instansiDisplay(text?: string) {
  return parseInstansiTerkaitParts(text).join(', ')
}

function instansiChipsFor(text?: string, max = 2) {
  const parts = parseInstansiTerkaitParts(text)
  if (parts.length <= max) return { shown: parts, more: 0 }
  return { shown: parts.slice(0, max), more: parts.length - max }
}

const wrapRef = ref<HTMLElement | null>(null)
const isPanning = ref(false)
let panStartX = 0
let panStartY = 0
let panScrollLeft = 0
let panScrollTop = 0

function onWrapPointerDown(e: PointerEvent) {
  if (!props.allowZoomPan) return
  if (e.button !== 0) return
  const t = e.target as HTMLElement
  if (t.closest('button, a, input, .cascade-chip')) return
  const el = wrapRef.value
  if (!el) return
  isPanning.value = true
  panStartX = e.clientX
  panStartY = e.clientY
  panScrollLeft = el.scrollLeft
  panScrollTop = el.scrollTop
  el.setPointerCapture(e.pointerId)
}

function onWrapPointerMove(e: PointerEvent) {
  if (!isPanning.value || !wrapRef.value) return
  const dx = e.clientX - panStartX
  const dy = e.clientY - panStartY
  wrapRef.value.scrollLeft = panScrollLeft - dx
  wrapRef.value.scrollTop = panScrollTop - dy
}

function onWrapPointerUp(e: PointerEvent) {
  if (!isPanning.value) return
  isPanning.value = false
  wrapRef.value?.releasePointerCapture(e.pointerId)
}

const isFitted = computed(
  () => props.fitScale != null && props.fitScale > 0 && props.fitScale < 0.999,
)

const treeStyle = computed(() => {
  const s = props.fitScale
  if (s == null || Math.abs(s - 1) < 0.008) return undefined
  return {
    zoom: s,
  } as const
})

const wrapStyle = computed(() => {
  if (!isFitted.value || props.fittedHeightPx == null) return undefined
  return { height: `${props.fittedHeightPx}px` } as const
})

function programsForSs(ssId: number) {
  return props.programs.filter((p) => p.ssId === Number(ssId))
}

function kegiatanForSp(spId: number) {
  return props.kegiatan.filter((k) => k.spId === Number(spId))
}

function kegiatanCountForSs(ssId: number) {
  const spIds = programsForSs(ssId).map((p) => p.id)
  return props.kegiatan.filter((k) => spIds.includes(k.spId)).length
}

function indikatorForSs(ssId: number) {
  const list = props.indikatorStrategis ?? []
  return list.filter((is) => Number(is.ssId) === Number(ssId))
}

function formatTarget(v: string | number | null | undefined) {
  if (v === null || v === undefined || v === '') return '—'
  return v
}

function indikatorProgramForSp(spId: number) {
  const list = props.indikatorProgram ?? []
  return list.filter((p) => p.spId === Number(spId))
}

function emitDetail(
  kind: 'indikator' | 'ra' | 'capaian',
  level: 'strategis' | 'program' | 'kegiatan',
  node: CascadingSsNode | CascadingSpNode | CascadingSkNode,
  ss?: CascadingSsNode,
  sp?: CascadingSpNode,
) {
  let indikatorIds: number[] = []
  let title = ''
  let sasaranLabel = ''
  let ssId: number | undefined
  let spId: number | undefined
  let skId: number | undefined
  let unitHint = ''

  if (level === 'strategis' && 'sasaranText' in node && !('ssId' in node)) {
    const ssNode = node as CascadingSsNode
    ssId = ssNode.id
    title = ssNode.sasaranText
    sasaranLabel = 'Sasaran strategis'
    unitHint = ssNode.unitKerja
    indikatorIds = indikatorForSs(ssId).map((i) => i.id)
  } else if (level === 'program' && 'ssId' in node) {
    const spNode = node as CascadingSpNode
    spId = spNode.id
    ssId = spNode.ssId
    title = spNode.sasaranText
    sasaranLabel = ss?.sasaranText ?? `SS #${ssId}`
    unitHint = spNode.unitKerja
    indikatorIds = indikatorProgramForSp(spId).map((i) => i.id)
  } else if (level === 'kegiatan' && 'spId' in node) {
    const skNode = node as CascadingSkNode
    skId = skNode.id
    spId = skNode.spId
    title = skNode.sasaranText
    sasaranLabel = sp?.sasaranText ?? `SP #${spId}`
    unitHint = skNode.unitKerja
    indikatorIds = (skNode.indicators ?? []).map((i) => i.id).filter((id) => id > 0)
  }

  emit('detail', {
    kind,
    level,
    ssId,
    spId,
    skId,
    title,
    sasaranLabel,
    indikatorIds,
    unitHint,
  })
}

/** Pohon tampil ukuran penuh; area digulir horizontal bila lebar. */
</script>

<style scoped>
/* Model pohon cascading — selaras cetak PDF / referensi display publik (Japati-style). */
.cascade-tree-wrap {
  width: 100%;
  overflow-x: auto;
  overflow-y: auto;
  padding: 0.75rem 0.5rem 1rem;
  min-height: 10rem;
  background: #fff;
}

.cascade-tree-wrap--fitted {
  overflow: hidden;
  display: flex;
  justify-content: center;
  align-items: flex-start;
}

.cascade-tree-wrap--fitted.cascade-tree-wrap--zoom-pan {
  overflow: auto;
  justify-content: flex-start;
}

.cascade-tree-wrap--zoom-pan {
  cursor: grab;
  touch-action: none;
}

.cascade-tree-wrap--zoom-pan.cascade-tree-wrap--panning {
  cursor: grabbing;
  user-select: none;
}

.sp-card__ikp {
  margin-top: 0.5rem;
  padding-top: 0.4rem;
  border-top: 1px dashed #ddd6fe;
  max-height: 14rem;
  overflow-y: auto;
  padding-right: 0.1rem;
  scrollbar-width: thin;
  scrollbar-color: #fdba74 transparent;
}

.iku-label--ip {
  color: #c2410c;
}

.target-badge--ip {
  background: #ffedd5;
  color: #9a3412;
  margin-top: 0;
}

.cascade-tree-wrap:fullscreen {
  width: 100vw;
  height: 100vh;
  max-height: 100vh;
  overflow: auto;
  background: #fff;
  padding: 1rem;
  box-sizing: border-box;
}

.cascade-tree-wrap:fullscreen .cascade-tree {
  margin-inline: auto;
}

.cascade-tree--readable .ss-card {
  max-width: 22rem;
}

.cascade-tree--readable .sp-card {
  max-width: 20rem;
  min-width: 14rem;
  padding: 0.75rem 0.85rem;
}

.cascade-tree--readable .sk-card {
  max-width: 21rem;
  min-width: 14rem;
  padding: 0.75rem 0.85rem;
}

.cascade-tree--readable .badge {
  margin-bottom: 0.4rem;
}

.cascade-tree--readable .sk-card__iku {
  margin-top: 0.5rem;
  padding-top: 0.45rem;
}

.cascade-tree--readable .cascade-card__chips {
  margin: 0 0 0.4rem;
  justify-content: flex-end;
}

.cascade-tree--readable .cascade-chip {
  font-size: 0.5625rem;
  padding: 0.2rem 0.45rem;
}

.cascade-tree--readable .ss-card__title,
.cascade-tree--readable .sk-card__text,
.cascade-tree--readable .sp-card__text {
  font-size: 0.8125rem;
  line-height: 1.45;
  overflow-wrap: anywhere;
  word-break: break-word;
}

.cascade-tree--readable .iku-text {
  font-size: 0.625rem;
  line-height: 1.4;
}

.cascade-tree--readable .target-badge {
  font-size: 0.5625rem;
  margin-top: 0.15rem;
}

.cascade-tree--readable .sk-card__footer,
.cascade-tree--readable .sp-card__footer {
  font-size: 0.625rem;
  line-height: 1.35;
}

.cascade-tree--readable .cascade-instansi-line {
  margin-top: 0.2rem;
}

.cascade-tree--readable .cascade-instansi-chip {
  max-width: 5.5rem;
}

.custom-scroll {
  scrollbar-width: thin;
  scrollbar-color: #cbd5e1 transparent;
}

.cascade-tree {
  --cascade-line-w: 2px;
  --cascade-rail: 1.25rem;
  --cascade-trunk-root: 0.85rem;
  --cascade-line-ss: var(--cascade-ss);
  --cascade-line-sp: var(--cascade-sp);
  --cascade-line-sk: var(--cascade-sk);
  min-width: max-content;
  width: max-content;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.cascade-trunk {
  width: var(--cascade-line-w);
  flex-shrink: 0;
  border-radius: 1px;
  pointer-events: none;
}

.cascade-trunk--root {
  height: var(--cascade-trunk-root);
  background: var(--cascade-line-ss);
}

.cascade-load-error {
  margin-top: 1rem;
  max-width: 36rem;
  font-size: 0.8125rem;
  line-height: 1.5;
  color: #b45309;
  font-weight: 600;
  text-align: center;
  padding: 0.75rem 1rem;
  border-radius: 0.75rem;
  border: 1px solid #fcd34d;
  background: #fffbeb;
}

.cascade-empty,
.level-empty {
  margin-top: 1rem;
  font-size: 0.8125rem;
  color: #94a3b8;
  font-weight: 600;
  text-align: center;
}

.level-empty--ss {
  margin-top: 1.5rem;
}

.lan-card {
  background: linear-gradient(135deg, #1e293b, #0f172a);
  color: #fff;
  border-radius: 0.65rem;
  padding: 1rem 1.5rem;
  min-width: 260px;
  text-align: center;
  border: 1px solid #334155;
  box-shadow: 0 4px 14px rgba(15, 23, 42, 0.2);
  position: relative;
  z-index: 2;
}

.lan-card__kicker {
  font-size: 0.5625rem;
  font-weight: 800;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: #93c5fd;
}

.lan-card__title {
  font-size: 1.05rem;
  font-weight: 900;
  margin-top: 0.15rem;
}

.lan-card__sub {
  font-size: 0.6875rem;
  color: #cbd5e1;
  margin-top: 0.25rem;
}

.badge {
  display: inline-block;
  font-size: 0.5625rem;
  font-weight: 900;
  padding: 0.1rem 0.35rem;
  border-radius: 0.25rem;
  margin-bottom: 0.35rem;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.ss-badge {
  background: #fef3c7;
  color: #92400e;
  border: 1px solid #fcd34d;
}

.sp-badge {
  background: #ffedd5;
  color: #9a3412;
  border: 1px solid #fdba74;
}

.sk-badge {
  background: #d1fae5;
  color: #065f46;
  border: 1px solid #6ee7b7;
}

.cascade-card--clickable {
  cursor: pointer;
  transition: box-shadow 0.2s ease, transform 0.15s ease;
}

.cascade-card--clickable:hover {
  box-shadow: 0 8px 24px rgba(30, 64, 175, 0.12);
}

.cascade-card__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem;
  justify-content: flex-end;
  margin: -0.35rem 0 0.35rem;
}

.cascade-chip {
  font-size: 0.625rem;
  font-weight: 900;
  padding: 0.25rem 0.5rem;
  border-radius: 999px;
  border: 1px solid transparent;
  cursor: pointer;
  line-height: 1.2;
  letter-spacing: 0.02em;
}

.cascade-chip--is {
  background: #eff6ff;
  color: #1d4ed8;
  border-color: #93c5fd;
}

.cascade-chip--ra {
  background: #ecfdf5;
  color: #047857;
  border-color: #6ee7b7;
}

.cascade-chip--pk {
  background: #fff7ed;
  color: #c2410c;
  border-color: #fdba74;
}

.cascade-chip:hover {
  filter: brightness(0.96);
  transform: translateY(-1px);
}

.ss-level {
  display: flex;
  list-style: none;
  padding: var(--cascade-rail) 0 0;
  margin: 0;
  position: relative;
  gap: 0;
}

.ss-level::before {
  content: '';
  position: absolute;
  top: 0;
  left: 50%;
  width: var(--cascade-line-w);
  margin-left: calc(var(--cascade-line-w) / -2);
  height: var(--cascade-rail);
  background: var(--cascade-line-ss);
  border-radius: 1px;
  z-index: 2;
}

.ss-item {
  --cascade-conn-pad: 0.75rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  position: relative;
  padding: 0 var(--cascade-conn-pad);
  background-image: linear-gradient(to bottom, var(--cascade-line-ss), var(--cascade-line-ss));
  background-size: var(--cascade-line-w) var(--cascade-rail);
  background-position: center 0;
  background-repeat: no-repeat;
}

/* Rel hanya antar pusat anak (bukan nembus lebar penuh) */
.ss-item::before,
.ss-item::after {
  content: '';
  position: absolute;
  top: 0;
  height: var(--cascade-line-w);
  background: var(--cascade-line-ss);
  z-index: 1;
  pointer-events: none;
  box-sizing: border-box;
}

.ss-item::before {
  right: 50%;
  width: calc(50% + var(--cascade-conn-pad));
}

.ss-item::after {
  left: 50%;
  width: calc(50% + var(--cascade-conn-pad));
}

.ss-item:only-child::before,
.ss-item:only-child::after {
  display: none;
}

.ss-item:first-child::before {
  display: none;
}

.ss-item:last-child::after {
  display: none;
}

.ss-card {
  margin-top: 1.5rem;
  position: relative;
  background: linear-gradient(135deg, #1e3a8a, #1d4ed8);
  color: #fff;
  border-radius: 0.5rem;
  padding: 0.85rem 1rem;
  min-width: 18rem;
  max-width: 26rem;
  box-sizing: border-box;
  overflow: hidden;
  border-left: 4px solid #fbbf24;
  box-shadow: 0 3px 12px rgba(30, 58, 138, 0.28);
}

.ss-card__title {
  font-size: 0.9375rem;
  font-weight: 800;
  line-height: 1.4;
  overflow-wrap: anywhere;
  word-break: break-word;
}

.cascade-instansi-line {
  margin: 0.22rem 0 0;
  display: flex;
  align-items: flex-start;
  gap: 0.28rem;
  line-height: 1.25;
  min-width: 0;
}

.cascade-instansi-line__label {
  flex-shrink: 0;
  font-size: 0.45rem;
  font-weight: 800;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  opacity: 0.85;
  padding-top: 0.05rem;
}

.cascade-instansi-line--on-ss .cascade-instansi-line__label {
  color: #fde68a;
}

.cascade-instansi-line--on-sp .cascade-instansi-line__label {
  color: #94a3b8;
}

.cascade-instansi-chips {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.15rem;
  min-width: 0;
}

.cascade-instansi-chip {
  display: inline-block;
  max-width: 5.75rem;
  font-size: 0.45rem;
  font-weight: 600;
  line-height: 1.15;
  padding: 0.04rem 0.22rem;
  border-radius: 0.2rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  vertical-align: middle;
}

.cascade-instansi-chip--on-ss {
  color: #eff6ff;
  background: rgba(15, 23, 42, 0.35);
  border: 1px solid rgba(255, 255, 255, 0.2);
}

.cascade-instansi-chip--on-sp {
  color: #334155;
  background: #fff;
  border: 1px solid #e2e8f0;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
}

.cascade-instansi-chip--cross {
  cursor: pointer;
  border: 1px solid #d8b4fe !important;
  background: #faf5ff !important;
  color: #7c3aed !important;
  font-weight: 700;
  max-width: 5.75rem;
}

.cascade-instansi-chip--cross:hover {
  filter: brightness(0.97);
}

button.cascade-instansi-chip {
  margin: 0;
  font-family: inherit;
  font-size: 0.45rem;
  font-weight: 600;
  line-height: 1.15;
  cursor: pointer;
}

.cascade-instansi-chip--more {
  font-weight: 800;
  cursor: help;
}

.ss-card__is-item {
  padding: 0.4rem 0.45rem;
  border-radius: 0.35rem;
  background: rgba(15, 23, 42, 0.2);
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.ss-card__is-item + .ss-card__is-item {
  margin-top: 0.4rem;
}

.ss-card__is-line {
  margin: 0;
  line-height: 1.35;
}

.ss-card__sub {
  font-size: 0.625rem;
  color: #bfdbfe;
  margin-top: 0.25rem;
}

.ss-card__is {
  margin-top: 0.5rem;
  padding-top: 0.45rem;
  border-top: 1px solid rgba(255, 255, 255, 0.2);
}

.ss-card__is-label {
  font-size: 0.5625rem;
  font-weight: 800;
  text-transform: uppercase;
  color: #fde68a;
  margin-bottom: 0.25rem;
}

.ss-card__is-list {
  margin: 0;
  padding: 0;
  list-style: none;
  max-height: 11rem;
  overflow-y: auto;
  font-size: 0.6875rem;
  line-height: 1.4;
  color: #e0e7ff;
  padding-right: 0.15rem;
  scrollbar-width: thin;
  scrollbar-color: rgba(255, 255, 255, 0.35) transparent;
}

.ss-card__is-list::-webkit-scrollbar {
  width: 4px;
}

.ss-card__is-list::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.35);
  border-radius: 4px;
}

.ss-card__is-list li {
  margin: 0;
  list-style: none;
}

.is-kode {
  font-weight: 900;
  margin-right: 0.2rem;
  color: #fef08a;
}

.ss-card__stats {
  display: flex;
  gap: 0.65rem;
  margin-top: 0.45rem;
  font-size: 0.625rem;
  color: #dbeafe;
}

.sp-level {
  display: flex;
  list-style: none;
  padding: var(--cascade-rail) 0 0;
  margin: 0;
  position: relative;
}

.sp-level::before {
  content: '';
  position: absolute;
  top: 0;
  left: 50%;
  width: var(--cascade-line-w);
  margin-left: calc(var(--cascade-line-w) / -2);
  height: var(--cascade-rail);
  background: var(--cascade-line-sp);
  border-radius: 1px;
  z-index: 2;
}

.sp-item {
  --cascade-conn-pad: 0.5rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  position: relative;
  padding: 0 var(--cascade-conn-pad);
  background-image: linear-gradient(to bottom, var(--cascade-line-sp), var(--cascade-line-sp));
  background-size: var(--cascade-line-w) var(--cascade-rail);
  background-position: center 0;
  background-repeat: no-repeat;
}

.sp-item::before,
.sp-item::after {
  content: '';
  position: absolute;
  top: 0;
  height: var(--cascade-line-w);
  background: var(--cascade-line-sp);
  z-index: 1;
  pointer-events: none;
  box-sizing: border-box;
}

.sp-item::before {
  right: 50%;
  width: calc(50% + var(--cascade-conn-pad));
}

.sp-item::after {
  left: 50%;
  width: calc(50% + var(--cascade-conn-pad));
}

.sp-item:only-child::before,
.sp-item:only-child::after {
  display: none;
}

.sp-item:first-child::before {
  display: none;
}

.sp-item:last-child::after {
  display: none;
}

.sp-card {
  margin-top: 1.5rem;
  position: relative;
  background: #fff;
  border: 2px solid var(--cascade-sp);
  border-radius: 0.45rem;
  padding: 0.65rem 0.75rem;
  min-width: 13rem;
  max-width: 19rem;
  box-sizing: border-box;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(217, 119, 6, 0.14);
}

.sp-card__text {
  font-size: 0.8125rem;
  font-weight: 700;
  line-height: 1.4;
  color: #1e293b;
  overflow-wrap: anywhere;
  word-break: break-word;
}

.sp-card__unit {
  font-size: 0.5625rem;
  color: #64748b;
}

.card-footer__label {
  font-weight: 700;
  color: #475569;
}

.sp-card__footer {
  margin-top: 0.45rem;
  padding-top: 0.4rem;
  border-top: 1px solid #e2e8f0;
  overflow-wrap: anywhere;
  word-break: break-word;
  line-height: 1.35;
}

.sp-card__stat {
  font-size: 0.5625rem;
  color: #475569;
  margin-top: 0.35rem;
  padding-top: 0.35rem;
  border-top: 1px solid #e2e8f0;
}

.sk-level {
  --cascade-rail: 1rem;
  display: flex;
  list-style: none;
  padding: var(--cascade-rail) 0 0;
  margin: 0;
  position: relative;
}

.sk-level::before {
  content: '';
  position: absolute;
  top: 0;
  left: 50%;
  width: var(--cascade-line-w);
  margin-left: calc(var(--cascade-line-w) / -2);
  height: var(--cascade-rail);
  background: var(--cascade-line-sk);
  border-radius: 1px;
  z-index: 2;
}

.sk-item {
  --cascade-conn-pad: 0.35rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  position: relative;
  padding: 0 var(--cascade-conn-pad);
  background-image: linear-gradient(to bottom, var(--cascade-line-sk), var(--cascade-line-sk));
  background-size: var(--cascade-line-w) var(--cascade-rail);
  background-position: center 0;
  background-repeat: no-repeat;
}

.sk-item::before,
.sk-item::after {
  content: '';
  position: absolute;
  top: 0;
  height: var(--cascade-line-w);
  background: var(--cascade-line-sk);
  z-index: 1;
  pointer-events: none;
  box-sizing: border-box;
}

.sk-item::before {
  right: 50%;
  width: calc(50% + var(--cascade-conn-pad));
}

.sk-item::after {
  left: 50%;
  width: calc(50% + var(--cascade-conn-pad));
}

.sk-item:only-child::before,
.sk-item:only-child::after {
  display: none;
}

.sk-item:first-child::before {
  display: none;
}

.sk-item:last-child::after {
  display: none;
}

.sk-card {
  margin-top: 1.1rem;
  position: relative;
  background: #fff;
  border: 2px solid var(--cascade-sk);
  border-radius: 0.4rem;
  padding: 0.6rem 0.7rem;
  min-width: 11rem;
  max-width: 14rem;
  box-sizing: border-box;
  overflow: hidden;
  box-shadow: 0 1px 6px rgba(5, 150, 105, 0.1);
}

.sk-card__text {
  font-size: 0.75rem;
  font-weight: 700;
  line-height: 1.4;
  color: #1e293b;
  overflow-wrap: anywhere;
  word-break: break-word;
}

.sk-card__unit {
  font-size: 0.5625rem;
  color: #64748b;
}

.sk-card__footer {
  margin-top: 0.45rem;
  padding-top: 0.4rem;
  border-top: 1px solid #e2e8f0;
  overflow-wrap: anywhere;
  word-break: break-word;
  line-height: 1.35;
}

.sk-card__iku {
  margin-top: 0.35rem;
  padding-top: 0.35rem;
  border-top: 1px dashed #a7f3d0;
}

.iku-row {
  margin: 0;
  padding: 0.35rem 0;
  border-bottom: 1px dashed #d1fae5;
}

.iku-row--ip {
  padding: 0.5rem 0;
  border-bottom: 1px solid #ede9fe;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.iku-row--ip:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

.iku-row__head {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
}

.iku-row:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

.iku-label {
  margin: 0;
  font-size: 0.5rem;
  font-weight: 900;
  color: #065f46;
  letter-spacing: 0.02em;
}

.iku-text {
  margin: 0.12rem 0 0;
  font-size: 0.5rem;
  color: #374151;
  line-height: 1.35;
  overflow-wrap: anywhere;
  word-break: break-word;
}

.iku-text--ip {
  margin: 0;
  font-size: 0.5625rem;
  font-weight: 600;
  color: #1e293b;
  line-height: 1.4;
}

.target-badge {
  display: block;
  width: fit-content;
  max-width: 100%;
  margin: 0.2rem 0 0;
  font-size: 0.5rem;
  font-weight: 700;
  color: #065f46;
  background: #d1fae5;
  border-radius: 0.2rem;
  padding: 0.12rem 0.35rem;
  line-height: 1.3;
  overflow-wrap: anywhere;
  word-break: break-word;
}

.iku-empty {
  font-size: 0.5rem;
  color: #94a3b8;
  font-style: italic;
  margin-top: 0.35rem;
}

@media (max-width: 900px) {
  .ss-level,
  .sp-level,
  .sk-level {
    flex-direction: column;
    align-items: center;
    gap: 1rem;
    padding-top: 1rem;
  }

  .ss-item::before,
  .ss-item::after,
  .sp-item::before,
  .sp-item::after,
  .sk-item::before,
  .sk-item::after,
  .ss-level::before,
  .sp-level::before,
  .sk-level::before,
  .cascade-trunk--root {
    display: none;
  }

  .ss-item,
  .sp-item,
  .sk-item {
    background-image: none;
  }

  .ss-card,
  .sp-card,
  .sk-card {
    margin-top: 0;
    width: min(100%, 20rem);
    max-width: none;
  }
}
</style>