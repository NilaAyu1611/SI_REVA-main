import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import vue from '@vitejs/plugin-vue'
import { createRenderer, h, ssrContextKey } from 'vue'

let server
let Chart
let Modal
let capaianOverallRadialValue

before(async () => {
  server = await createServer({
    configFile: false,
    optimizeDeps: { noDiscovery: true, include: [] },
    plugins: [vue()],
    css: { postcss: { plugins: [] } },
    resolve: { alias: { '@': fileURLToPath(new URL('../app', import.meta.url)) } },
    server: { middlewareMode: true, hmr: false, ws: false },
  })
  ;({ default: Chart } = await server.ssrLoadModule('/app/components/UI/DashboardKinerjaCharts.vue'))
  ;({ default: Modal } = await server.ssrLoadModule('/app/components/UI/DashboardUnitCapaianLineModal.vue'))
  ;({ capaianOverallRadialValue } = await server.ssrLoadModule('/app/utils/dashboardCapaianTransparency.ts'))
})

after(async () => {
  await server?.close()
})

function mountComponent(component, props) {
  const renderer = createRenderer({
    createComment: () => ({}), createText: () => ({}), createElement: () => ({}),
    insert: () => {}, remove: () => {}, setText: () => {}, setElementText: () => {},
    parentNode: () => null, nextSibling: () => null, patchProp: () => {},
  })
  const app = renderer.createApp(
    { ...component, render: () => h('div') },
    { tahun: 2026, ...props },
  )
  app.provide(ssrContextKey, {})
  app.mount({})
  return app
}

function mountChart(props) {
  return mountComponent(Chart, props)
}

test('chart limits the preview to five without removing units from the full dataset', () => {
  const units = Array.from({ length: 8 }, (_, i) => ({ name: `Unit ${i}`, value: i }))
  const app = mountChart({ stats: { capaianUnit: units }, unitPreviewLimit: 5 })
  try {
    assert.deepEqual(app._instance.setupState.unitPreview.map((unit) => unit.name),
      ['Unit 7', 'Unit 6', 'Unit 5', 'Unit 4', 'Unit 3'])
    assert.equal(app._instance.setupState.unitOptions.xaxis.max, 100)
    assert.equal(units.length, 8)
  } finally {
    app.unmount()
  }
})

test('leader chart follows the selected sort order while retaining the complete group', () => {
  const units = Array.from({ length: 6 }, (_, i) => ({ name: `Unit ${i}`, value: i }))
  const app = mountChart({
    stats: { capaianUnit: units, kelompokUnitKerjaNama: 'Unit 0' },
    unitPreviewLimit: 3,
  })

  try {
    assert.deepEqual(app._instance.setupState.unitPreview.map((unit) => unit.name),
      ['Unit 5', 'Unit 4', 'Unit 3'])
    assert.equal(units.length, 6)
  } finally {
    app.unmount()
  }
})

test('unit chart and mobile bars scale beyond 100 without truncating values', () => {
  const app = mountChart({
    stats: { capaianUnit: [{ name: 'A', value: 150 }, { name: 'B', value: 80 }] },
  })
  try {
    const state = app._instance.setupState
    assert.deepEqual(state.unitSeries[0].data, [150, 80])
    assert.equal(state.unitOptions.xaxis.max, 160)
    assert.equal(state.unitBarWidth(150), '93.75%')
    assert.equal(state.unitBarWidth(80), '50%')
    assert.match(state.unitOptions.tooltip.custom({ dataPointIndex: 0 }), /150%/)
  } finally {
    app.unmount()
  }
})

test('summary shows reported average independently of reporting completeness', () => {
  assert.equal(capaianOverallRadialValue({
    capaian: 101.27,
    capaianReportedTotal: 1,
    ikuPkAktifTotal: 3,
  }), 101.27)
})

test('indicator detail displays monitoring percentages to one decimal', () => {
  const app = mountComponent(Modal, { open: false, unitName: 'Biro Umum' })
  try {
    const { fmtPct } = app._instance.setupState
    assert.equal(fmtPct(80 / 79 * 100), '101.3%')
    assert.equal(fmtPct(80 / 78.4 * 100), '102%')
    assert.equal(fmtPct(100.049), '100%')
  } finally {
    app.unmount()
  }
})
