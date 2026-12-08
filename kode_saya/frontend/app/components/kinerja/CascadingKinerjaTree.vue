<template>
  <div class="cascade-tree-wrap custom-scroll">
    <div class="cascade-tree">
      <div class="lan-card">
        <p class="lan-card__kicker">Institusi</p>
        <p class="lan-card__title">Lembaga Administrasi Negara</p>
        <p class="lan-card__sub">Cascading kinerja · Tahun {{ year }}</p>
      </div>

      <p v-if="!sasaranStrategis.length" class="cascade-empty">
        Belum ada data sasaran strategis untuk ditampilkan.
      </p>

      <ul v-else class="ss-level" role="list">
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
                  :title="is.nama"
                >
                  <span v-if="is.kode" class="is-kode">{{ is.kode }}</span>
                  {{ is.nama }}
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
                <p class="sp-card__unit">{{ sp.unitKerja || '—' }}</p>
                <p class="sp-card__stat">
                  SK: <b>{{ kegiatanForSp(sp.id).length }}</b>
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
                    <p class="sk-card__unit">{{ sk.unitKerja || '—' }}</p>
                    <div v-if="sk.indicators?.length" class="sk-card__iku">
                      <div
                        v-for="ind in sk.indicators"
                        :key="ind.id"
                        class="iku-row"
                      >
                        <span class="iku-label">IKU</span>
                        <span class="iku-text">{{ ind.nama }}</span>
                        <span class="target-badge">Target {{ year }}: {{ formatTarget(ind.target) }}</span>
                      </div>
                    </div>
                    <p v-else class="iku-empty">Belum ada indikator kinerja</p>
                  </article>
                </li>
              </ul>
              <p v-else class="level-empty">Belum ada sasaran kegiatan</p>
            </li>
          </ul>
          <p v-else class="level-empty level-empty--ss">Belum ada sasaran program</p>
        </li>
      </ul>
    </div>
  </div>
</template>

<script setup lang="ts">
export type CascadingSsNode = {
  id: number
  sasaranText: string
  unitKerja?: string
}

export type CascadingSpNode = {
  id: number
  ssId: number
  sasaranText: string
  unitKerja?: string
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
}

export type CascadingIpNode = {
  id: number
  spId: number
  nama: string
  kode?: string
  satuan?: string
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
}>()

const emit = defineEmits<{ detail: [CascadingDetailEmit] }>()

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
  overflow-y: visible;
  padding: 1.25rem 1rem 2rem;
  min-height: 22rem;
  background: linear-gradient(180deg, #f8fafc 0%, #fff 40%);
  border-radius: 1rem;
  border: 1px solid #e2e8f0;
}

.custom-scroll {
  scrollbar-width: thin;
  scrollbar-color: #cbd5e1 transparent;
}

.cascade-tree {
  min-width: max-content;
  width: max-content;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  transform: none !important;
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
  border-bottom: 4px solid #3b82f6;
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
  background: #ede9fe;
  color: #4c1d95;
  border: 1px solid #a78bfa;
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
  padding: 1.5rem 0 0;
  margin: 0;
  position: relative;
  gap: 0;
}

.ss-level::before {
  content: '';
  position: absolute;
  top: 0;
  left: 50%;
  transform: translateX(-50%);
  height: 1.5rem;
  border-left: 2px solid #1e3a8a;
}

.ss-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  position: relative;
  padding: 0 0.75rem;
}

.ss-item::before,
.ss-item::after {
  content: '';
  position: absolute;
  top: 0;
  width: 50%;
  height: 0;
  border-top: 2px solid #1e3a8a;
}

.ss-item::before {
  right: 50%;
}

.ss-item::after {
  left: 50%;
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
  max-width: 24rem;
  border-left: 4px solid #fbbf24;
  box-shadow: 0 3px 12px rgba(30, 58, 138, 0.28);
}

.ss-card::before {
  content: '';
  position: absolute;
  top: -1.5rem;
  left: 50%;
  transform: translateX(-50%);
  height: 1.5rem;
  border-left: 2px solid #1e3a8a;
}

.ss-card__title {
  font-size: 0.9375rem;
  font-weight: 800;
  line-height: 1.4;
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
  max-height: 6rem;
  overflow-y: auto;
  font-size: 0.6875rem;
  line-height: 1.4;
  color: #e0e7ff;
}

.ss-card__is-list li {
  margin-bottom: 0.2rem;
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
  padding: 1.5rem 0 0;
  margin: 0;
  position: relative;
}

.sp-level::before {
  content: '';
  position: absolute;
  top: 0;
  left: 50%;
  transform: translateX(-50%);
  height: 1.5rem;
  border-left: 2px solid #7c3aed;
}

.sp-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  position: relative;
  padding: 0 0.5rem;
}

.sp-item::before,
.sp-item::after {
  content: '';
  position: absolute;
  top: 0;
  width: 50%;
  border-top: 2px solid #7c3aed;
}

.sp-item::before {
  right: 50%;
}

.sp-item::after {
  left: 50%;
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
  border: 2px solid #7c3aed;
  border-radius: 0.45rem;
  padding: 0.65rem 0.75rem;
  min-width: 12rem;
  max-width: 16rem;
  box-shadow: 0 2px 8px rgba(124, 58, 237, 0.12);
}

.sp-card::before {
  content: '';
  position: absolute;
  top: -1.5rem;
  left: 50%;
  transform: translateX(-50%);
  height: 1.5rem;
  border-left: 2px solid #7c3aed;
}

.sp-card__text {
  font-size: 0.8125rem;
  font-weight: 700;
  line-height: 1.4;
  color: #1e293b;
}

.sp-card__unit {
  font-size: 0.5625rem;
  color: #64748b;
  margin-top: 0.25rem;
}

.sp-card__stat {
  font-size: 0.5625rem;
  color: #475569;
  margin-top: 0.35rem;
  padding-top: 0.35rem;
  border-top: 1px solid #e2e8f0;
}

.sk-level {
  display: flex;
  list-style: none;
  padding: 1.1rem 0 0;
  margin: 0;
  position: relative;
}

.sk-level::before {
  content: '';
  position: absolute;
  top: 0;
  left: 50%;
  transform: translateX(-50%);
  height: 1.1rem;
  border-left: 2px solid #059669;
}

.sk-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  position: relative;
  padding: 0 0.35rem;
}

.sk-item::before,
.sk-item::after {
  content: '';
  position: absolute;
  top: 0;
  width: 50%;
  border-top: 2px solid #059669;
}

.sk-item::before {
  right: 50%;
}

.sk-item::after {
  left: 50%;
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
  border: 2px solid #059669;
  border-radius: 0.4rem;
  padding: 0.6rem 0.7rem;
  min-width: 11rem;
  max-width: 14rem;
  box-shadow: 0 1px 6px rgba(5, 150, 105, 0.1);
}

.sk-card::before {
  content: '';
  position: absolute;
  top: -1.1rem;
  left: 50%;
  transform: translateX(-50%);
  height: 1.1rem;
  border-left: 2px solid #059669;
}

.sk-card__text {
  font-size: 0.75rem;
  font-weight: 700;
  line-height: 1.4;
  color: #1e293b;
}

.sk-card__unit {
  font-size: 0.5625rem;
  color: #64748b;
  margin-top: 0.2rem;
}

.sk-card__iku {
  margin-top: 0.35rem;
  padding-top: 0.35rem;
  border-top: 1px dashed #a7f3d0;
}

.iku-row {
  margin-bottom: 0.35rem;
}

.iku-row:last-child {
  margin-bottom: 0;
}

.iku-label {
  font-size: 0.5rem;
  font-weight: 900;
  color: #065f46;
}

.iku-text {
  display: block;
  font-size: 0.5rem;
  color: #374151;
  line-height: 1.3;
  margin: 0.1rem 0;
}

.target-badge {
  display: inline-block;
  font-size: 0.5rem;
  font-weight: 700;
  color: #065f46;
  background: #d1fae5;
  border-radius: 0.2rem;
  padding: 0.05rem 0.25rem;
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
  .ss-card::before,
  .sp-card::before,
  .sk-card::before,
  .ss-level::before,
  .sp-level::before,
  .sk-level::before {
    display: none;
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