import assert from 'node:assert/strict'
import { after, before, beforeEach, test } from 'node:test'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import vue from '@vitejs/plugin-vue'
import { createSSRApp, h, ref } from 'vue'
import { renderToString } from '@vue/server-renderer'

const frontendRoot = fileURLToPath(new URL('..', import.meta.url))
let server
let buildGroups
let buildStrategicGroups
let savePk
let saveLaporan
let buildMonitoringGroups
let activityLines
let paketStats
let paketStatusLabel
let matchPaket
let reviewPanel
let monitoringReviewPanel
let overlayKegiatan
let overlayPaket
let hydratePaket
let getPaket
let storeId
let paketUi
let submitPaket
let appendHistory
let listHistory
let useInputAccess
let buildRaPreview
let mergeRaRows
let capaianAksiFromPerencanaan
let createRaSasaranLookup
let enrichRaList
let adminRaActivityMatchesScope
let adminRaPackageEditable
let requireRaScopedApi
let fetchRaActivityLines
let kinerjaModuleNavItems
let useAuthUser
const storage = new Map()

before(async () => {
  globalThis.localStorage = {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
  }
  server = await createServer({
    configFile: false,
    root: frontendRoot,
    plugins: [
      vue(),
      {
        name: 'test-nuxt-imports',
        resolveId: (id) => id === '#imports' ? '\0test-nuxt-imports' : null,
        load: (id) => id === '\0test-nuxt-imports'
          ? `export function useToast() {
              const unexpected = () => { throw new Error('Unexpected toast in this test') }
              return { success: unexpected, error: unexpected }
            }`
          : null,
      },
    ],
    css: { postcss: { plugins: [] } },
    resolve: { alias: [
      { find: '@/components/pemantauan', replacement: path.join(frontendRoot, 'roles/unit_kerja/app/components/pemantauan') },
      { find: '@', replacement: path.join(frontendRoot, 'app') },
      { find: '~', replacement: path.join(frontendRoot, 'app') },
    ] },
    define: { 'import.meta.server': 'false', 'import.meta.client': 'true' },
    server: { middlewareMode: true, hmr: false, ws: false },
  })
  ;({ buildRencanaAksiPlanningGroups: buildGroups } =
    await server.ssrLoadModule('/app/utils/rencanaAksiPlanningGroups.ts'))
  ;({ buildRencanaAksiPlanningGroupsFromStrategis: buildStrategicGroups } =
    await server.ssrLoadModule('/app/utils/rencanaAksiPlanningGroups.ts'))
  ;({ saveLevelPkUsulan: savePk, saveLevelLaporan: saveLaporan } =
    await server.ssrLoadModule('/app/utils/kinerjaIntegrationStore.ts'))
  ;({ buildKegiatanLaporanVerifikatorGroups: buildMonitoringGroups } =
    await server.ssrLoadModule('/roles/verifikator/app/utils/buildVerifikatorLaporanGroups.ts'))
  ;({
    rencanaAksiLinesForIndikator: activityLines,
    computeRaPaketStats: paketStats,
    raPreviewStatusLabel: paketStatusLabel,
    raPaketApiMatchesPreviewRow: matchPaket,
    overlayRaPaketApiOnPreviewRow: overlayPaket,
    raPaketStatusUiForIndikator: paketUi,
    submitRaPaketForIndikator: submitPaket,
    buildRencanaAksiIndikatorPreviewByUnit: buildRaPreview,
    mergeRaPaketIntoRows: mergeRaRows,
    fetchRaActivityLinesForPreviewRow: fetchRaActivityLines,
  } =
    await server.ssrLoadModule('/app/utils/rencanaAksiPaketIntegration.ts'))
  ;({ overlayKegiatanPkFromApi: overlayKegiatan } =
    await server.ssrLoadModule('/roles/verifikator/app/utils/verifikatorKegiatanPkOverlay.ts'))
  ;({ hydrateRaPaketFromApi: hydratePaket } =
    await server.ssrLoadModule('/app/utils/raPaketUsulanApi.ts'))
  ;({ getRaPaketUsulanFromStore: getPaket, raPaketStoreRecordId: storeId } =
    await server.ssrLoadModule('/app/utils/raPaketRecordId.ts'))
  ;({ appendRaPaketHistory: appendHistory, listRaPaketHistory: listHistory } =
    await server.ssrLoadModule('/app/utils/raPaketUsulanHistory.ts'))
  ;({ useVerifikatorLevelInputAccess: useInputAccess } =
    await server.ssrLoadModule('/roles/verifikator/app/composables/useVerifikatorLevelInputAccess.ts'))
  ;({ capaianAksiFromPerencanaan } =
    await server.ssrLoadModule('/roles/unit_kerja/app/utils/unitPemantauanTriwulan.ts'))
  ;({ createRaSasaranLookup, enrichRencanaAksiListFromSkMaster: enrichRaList } =
    await server.ssrLoadModule('/app/utils/masterRencanaAksiRows.ts'))
  ;({ adminRaActivityMatchesScope, adminRaPackageEditable } =
    await server.ssrLoadModule('/app/utils/superAdminRaActivity.ts'))
  ;({ requireRaScopedApi } = await server.ssrLoadModule('/app/utils/raScopedApiCapability.ts'))
  ;({ kinerjaModuleNavItems } = await server.ssrLoadModule('/app/constants/kinerjaModuleNav.ts'))
  ;({ useAuthUser } = await server.ssrLoadModule('/app/composables/useAuthUser.ts'))
  reviewPanel = (await server.ssrLoadModule(
    '/roles/verifikator/app/components/VerifikatorRencanaAksiReviewPanel.vue',
  )).default
  monitoringReviewPanel = (await server.ssrLoadModule(
    '/roles/verifikator/app/components/VerifikatorPemantauanReviewPanel.vue',
  )).default
})

beforeEach(() => storage.clear())
after(async () => {
  if (server) await server.close()
  delete globalThis.localStorage
  delete globalThis.window
  delete globalThis.CustomEvent
  delete globalThis.$fetch
})

test('monitoring navigation provides working strategic, program and activity links', () => {
  const items = kinerjaModuleNavItems('pemantauan', 'super_admin')
  assert.deepEqual(items.map((item) => item.key), ['strategis', 'program', 'kegiatan'])
  assert.deepEqual(items.map((item) => item.href), [
    '/super_admin/pemantauan-kinerja/sasaran-strategis',
    '/super_admin/pemantauan-kinerja/sasaran-program',
    '/super_admin/pemantauan-kinerja/sasaran-kegiatan',
  ])
})

test('session refresh uses server identity and logout keeps the UI session when the server is unreachable', async () => {
  const cookie = ref({ id: 1, role_kode: 'unit_kerja' })
  const calls = []
  let alertText = ''
  let navigated = false
  const originalError = console.error
  globalThis.useCookie = () => cookie
  globalThis.window = { alert: (message) => { alertText = message } }
  globalThis.navigateTo = () => { navigated = true }
  globalThis.$fetch = async (url, options) => {
    calls.push({ url, options })
    if (url === '/api/auth/me') return { success: true, user: { id: 2, role_kode: 'unit_kerja' } }
    throw new Error('network unavailable')
  }
  console.error = () => {}
  try {
    const auth = useAuthUser()
    await auth.refreshAuthProfile()
    assert.equal(cookie.value.id, 2)
    assert.equal(calls[0].options, undefined)
    await auth.logout()
    assert.equal(cookie.value.id, 2)
    assert.equal(navigated, false)
    assert.match(alertText, /Gagal keluar/)
    assert.equal(calls[1].options.headers['X-Requested-With'], 'XMLHttpRequest')
  } finally {
    console.error = originalError
    delete globalThis.useCookie
    delete globalThis.navigateTo
    delete globalThis.window
    delete globalThis.$fetch
  }
})

test('super admin can view a monitoring report without verifier decision controls', async () => {
  storage.set('sireva_demo_level_laporan_v1', JSON.stringify([{
    level: 'kegiatan', recordId: '1@3', tahun: 2026, triwulan: 'IV',
    status: 'proposed', capaianAksi: [], updatedAt: '2026-01-01T00:00:00Z',
  }]))
  const row = {
    recordId: '1@3', integrationLevel: 'kegiatan', triwulan: 'IV', triwulanLabel: 'TW 4',
    unitLabel: 'Unit', sasaranKode: 'SK.01', kodeIk: 'SK.01.01',
    sasaranTitle: 'Sasaran', indikatorLabel: 'Indikator', status: 'menunggu',
    statusLabel: 'Menunggu verifikasi', realisasiDisplay: '1', targetDisplay: '2', capaianPct: 50,
  }
  const render = (readOnly) => renderToString(createSSRApp({
    render: () => h(monitoringReviewPanel, { row, tahun: 2026, catatan: '', readOnly }),
  }))
  const verifier = await render(false)
  const admin = await render(true)
  assert.match(verifier, />\s*Setujui\s*<\/button>/)
  assert.doesNotMatch(admin, />\s*Setujui\s*<\/button>/)
  assert.match(admin, /Realisasi rencana aksi/)
})

test('kegiatan PK overlay cannot overwrite program or strategic rows with the same indicator', () => {
  const rows = ['strategis', 'program', 'kegiatan'].map((level, index) => ({
    planningLevel: level, recordId: 1, rowKey: `${level}-1`, unitKerjaId: [62, 2, 3][index],
    indikatorKinerjaId: 1, indikatorKode: level,
  }))
  const groups = [{ unitLabel: 'Unit', rows }]
  const result = overlayKegiatan(groups, [{
    tahun: 2026, indikatorKinerjaId: 1, unitKerjaId: 3, status: 'rejected',
  }], '2026')
  assert.deepEqual(result[0].rows.slice(0, 2), rows.slice(0, 2))
  assert.equal(result[0].rows[2].pkStatus, 'rejected')
  assert.equal(overlayKegiatan([{ unitLabel: 'Unit', rows: [{ ...rows[2], unitKerjaId: 4 }] }], [{
    tahun: 2026, indikatorKinerjaId: 1, unitKerjaId: 3, status: 'rejected',
  }], '2026')[0].rows[0].pkStatus, undefined)
})

test('server package status and count override a stale empty preview', () => {
  const row = { planningLevel: 'program', recordId: 1, unitKerjaId: 2, raCount: 0 }
  const api = { planningLevel: 'program', indikatorProgramId: 1, unitKerjaId: 2,
    tahun: 2026, aktivitasCount: 1, status: 'proposed' }
  const result = overlayPaket(row, [api], '2026')
  assert.equal(result.pkStatus, 'proposed')
  assert.equal(result.raCount, 1)
  assert.equal(matchPaket({ ...row, unitKerjaId: null }, api, '2026'), false)
})

test('strategic package cache is isolated by unit and does not use ambiguous legacy records', () => {
  saveRecord('rencana-aksi', 'ss:1', 'approved')
  saveRecord('rencana-aksi', 'ss:1@62', 'proposed')
  assert.equal(storeId('strategis', 1, 62), 'ss:1@62')
  assert.equal(getPaket('strategis', 1, 2026, 62).status, 'proposed')
  assert.equal(getPaket('strategis', 1, 2026, 3), null)
})

test('unit and status filtered refreshes do not invalidate other cached packages', async () => {
  globalThis.window = { dispatchEvent() {} }
  globalThis.CustomEvent = class { constructor(type, options) { this.type = type; this.detail = options.detail } }
  saveRecord('rencana-aksi', 'ss:1@62', 'proposed')
  saveRecord('rencana-aksi', 'sp:1@2', 'proposed')
  saveRecord('rencana-aksi', 'sk:1@3', 'approved')
  globalThis.$fetch = async () => []
  await hydratePaket({ tahun: 2026, unitKerjaId: 3, status: 'proposed' })
  assert.equal(getPaket('kegiatan', 1, 2026, 3).status, 'approved')
  await hydratePaket({ tahun: 2026, unitKerjaId: 3 })
  assert.equal(getPaket('kegiatan', 1, 2026, 3).status, 'draft')
  assert.equal(getPaket('program', 1, 2026, 2).status, 'proposed')
  assert.equal(getPaket('strategis', 1, 2026, 62).status, 'proposed')
})

test('history is isolated by planning level and unit, excluding ambiguous old history', () => {
  storage.set('sireva-ra-paket-riwayat-v1', JSON.stringify({
    '1:2026': [{ eventType: 'approved', actorRole: 'verifikator', createdAt: '2026-01-01' }],
  }))
  const biro = { planningLevel: 'kegiatan', unitKerjaId: 3 }
  const setama = { planningLevel: 'program', unitKerjaId: 2 }
  appendHistory(1, 2026, { eventType: 'rejected', actorRole: 'verifikator' }, biro)
  assert.equal(listHistory(1, 2026, biro)[0].eventType, 'rejected')
  assert.deepEqual(listHistory(1, 2026, setama), [])
  assert.deepEqual(listHistory(1, 2026, { ...biro, unitKerjaId: 4 }), [])
})

test('a submitted package stays locked if its activity list is temporarily empty', () => {
  saveRecord('rencana-aksi', 'sp:1@2', 'proposed')
  const ui = paketUi({ indikatorKinerjaId: 1, tahun: 2026, activityCount: 0,
    planningLevel: 'program', unitKerjaId: 2 })
  assert.equal(ui.pkgStatus, 'proposed')
  assert.equal(ui.canEditActivities, false)
})

test('approval in another planning level cannot authorize submission', async () => {
  saveRecord('strategis', 1, 'approved')
  saveRecord('program', '1@2', 'rejected')
  const result = await submitPaket({ recordId: 1, tahun: 2026, unitKerja: 'Unit',
    unitKerjaId: 2, planningLevel: 'program', skId: 1, raRaw: [] })
  assert.equal(result.ok, false)
  assert.match(result.message, /belum disetujui/)
})

test('rencana aksi indicator access is saved remotely and reports failures', async () => {
  globalThis.window = { dispatchEvent() {} }
  globalThis.CustomEvent = class { constructor(type, options) { this.type = type; this.detail = options.detail } }
  let saved
  let fail = false
  globalThis.$fetch = async (_url, options) => {
    if (options.method === 'PUT') {
      if (fail) throw new Error('server unavailable')
      saved = options.body
      return
    }
    return { globalOpen: true, rowOpen: '{}' }
  }
  let access
  await renderToString(createSSRApp({
    setup() {
      access = useInputAccess(ref('rencana-aksi-2026'))
      return () => h('div')
    },
  }))
  await access.persistIndikatorAccess('ss:1@62', '', false, { confirm: false })
  assert.equal(saved.scopeKey, 'rencana-aksi-2026')
  assert.equal(saved.rowOpen['ik:ss:1@62'], false)
  assert.equal(access.isIndikatorInputOpen(62, 'LAN', 'ss:1@62', ''), false)
  assert.equal(access.isIndikatorInputOpen(3, 'Biro', 'sk:1@3', ''), true)
  fail = true
  await assert.rejects(access.persistIndikatorAccess('sk:1@3', '', false, { confirm: false }), /server unavailable/)
  assert.equal(access.isIndikatorInputOpen(3, 'Biro', 'sk:1@3', ''), true)
})

function saveRecord(level, recordId, status, target = 100, tahun = 2026) {
  savePk({
    level,
    recordId,
    rowKey: String(recordId),
    tahun,
    unitKerja: 'Unit A',
    targetUsulan: target,
    targetDisetujui: target,
    linkReferensi: '',
    rencanaAksi: [],
    status,
    updatedAt: '',
  }, { notify: false })
}

test('monitoring review does not substitute legacy realization for a quarterly report', () => {
  const master = [{ id: 1, indikatorId: 7, unitKerjaId: 3, unitKerja: 'Unit A', sasaranText: 'Sasaran' }]
  const legacy = [{ indikatorKinerjaId: 7, target: 100, realisasi: 75 }]
  saveRecord('kegiatan', '7@3', 'approved')
  assert.deepEqual(buildMonitoringGroups(master, '2026', 'III', legacy), [])
  const report = {
    level: 'kegiatan', recordId: '7@3', rowKey: 'sk-7', tahun: 2026,
    triwulan: 'III', unitKerja: 'Unit A', targetPkDisetujui: 100,
    realisasi: null, linkReferensi: '', analisa: '', capaianAksi: [], status: 'proposed',
  }
  saveLaporan(report, { notify: false, sync: false })
  const rows = buildMonitoringGroups(master, '2026', 'III', legacy).flatMap((group) => group.rows)
  assert.equal(rows.length, 1)
  assert.equal(rows[0].realisasiDisplay, '—')

  saveLaporan({ ...report, realisasi: 42 }, { notify: false, sync: false })
  const updated = buildMonitoringGroups(master, '2026', 'III', legacy).flatMap((group) => group.rows)
  assert.equal(updated[0].realisasiDisplay, '42')
})

test('master RA sasaran labels use the matching planning level rather than a colliding SK ID', () => {
  const ss = [{ id: '1-1', ssId: 1, indikatorId: 1, kodeSs: 'SS.01', sasaranText: 'Sasaran strategis' },
    { id: '1-2', ssId: 1, indikatorId: 2, kodeSs: 'SS.01', sasaranText: 'Sasaran strategis' }]
  const sp = [{ id: 1, indikatorId: 1, kode: 'SP.01', sasaran_program_text: 'Sasaran program' }]
  const sk = [{ id: 1, indikatorId: 1, kode: 'SK.01', sasaranText: 'Sasaran kegiatan', unitKerjaId: 3 }]
  const rows = [
    { id: 34, skId: 1, indikatorStrategisId: 1, unitKerjaId: 62 },
    { id: 35, skId: 1, indikatorStrategisId: 2, unitKerjaId: 62 },
    { id: 36, skId: 1, indikatorProgramId: 1, unitKerjaId: 2 },
    { id: 32, skId: 1, indikatorKinerjaId: 1, unitKerjaId: 3 },
    { id: 40, skId: 1, indikatorStrategisId: 99, unitKerjaId: 62 },
  ]
  const enriched = enrichRaList(rows, sk)
  assert.equal(enriched[0].sasaranNama, undefined)
  assert.equal(enriched[2].sasaranNama, undefined)
  assert.equal(enriched[3].sasaranNama, 'Sasaran kegiatan')
  const lookup = createRaSasaranLookup(ss, sp, sk)
  assert.deepEqual(enriched.map((row) => {
    const result = lookup(row)
    return [result.level, result.sasaranId, result.kode, result.title]
  }), [
    ['strategis', 1, 'SS.01', 'Sasaran strategis'],
    ['strategis', 1, 'SS.01', 'Sasaran strategis'],
    ['program', 1, 'SP.01', 'Sasaran program'],
    ['kegiatan', 1, 'SK.01', 'Sasaran kegiatan'],
    ['strategis', 0, '—', '—'],
  ])
})

test('super admin can edit only an activity with the exact level, indicator, unit and known year', () => {
  const scope = { level: 'strategis', indicatorId: 1, unitId: 62, year: 2026 }
  const activity = { id: 34, indikatorStrategisId: 1, unitKerjaId: 62, tahun: 2026 }
  assert.equal(adminRaActivityMatchesScope(activity, scope), true)
  assert.equal(adminRaActivityMatchesScope({ ...activity, unitKerjaId: 3 }, scope), false)
  assert.equal(adminRaActivityMatchesScope({ ...activity, tahun: null }, scope), false)
  assert.equal(adminRaActivityMatchesScope({ ...activity, tahun: 2025 }, scope), false)
  assert.equal(adminRaActivityMatchesScope({ ...activity, indikatorStrategisId: null, indikatorProgramId: 1 }, scope), false)
  assert.equal(adminRaPackageEditable('draft'), true)
  assert.equal(adminRaPackageEditable('rejected'), true)
  assert.equal(adminRaPackageEditable('proposed'), false)
  assert.equal(adminRaPackageEditable('approved'), false)
})

test('monitoring uses approved activities for the exact level, indicator, unit and year', () => {
  const rows = [
    { id: 32, indikatorKinerjaId: 1, unitKerjaId: 3, tahun: 2026, namaRencanaAksi: 'Renaku' },
    { id: 34, indikatorStrategisId: 1, unitKerjaId: 62, tahun: 2026, namaRencanaAksi: 'Kepala' },
    { id: 35, indikatorStrategisId: 1, unitKerjaId: 63, tahun: 2026, namaRencanaAksi: 'Unit lain' },
    { id: 36, indikatorStrategisId: 1, unitKerjaId: 62, tahun: 2027, namaRencanaAksi: 'Tahun lain' },
    { id: 37, indikatorProgramId: 1, unitKerjaId: 2, tahun: 2026, namaRencanaAksi: 'Setama' },
    { id: 38, indikatorProgramId: 1, unitKerjaId: 2, namaRencanaAksi: 'Tahun tidak diketahui' },
    { id: 34, indikatorStrategisId: 1, unitKerjaId: 62, tahun: 2026, namaRencanaAksi: 'Kepala' },
  ]
  const scope = { level: 'strategis', indikatorId: 1, unitKerjaId: 62, tahun: 2026, approved: true }
  assert.deepEqual(capaianAksiFromPerencanaan(rows, { ...scope, saved: [
    { id: 'ra-34', uraian: 'Kepala', capaian: 'Tercapai' },
    { id: 'ra-32', uraian: 'Kepala', capaian: 'Laporan unit lain' },
  ] }), [{ id: 'ra-34', uraian: 'Kepala', capaian: 'Tercapai' }])
  assert.deepEqual(capaianAksiFromPerencanaan(rows, { ...scope, approved: false }), [])
  assert.deepEqual(capaianAksiFromPerencanaan(rows, { ...scope, unitKerjaId: 0 }), [])
  assert.deepEqual(capaianAksiFromPerencanaan(rows, {
    ...scope, level: 'kegiatan', unitKerjaId: 3,
  }), [{ id: 'ra-32', uraian: 'Renaku', capaian: '' }])
  assert.deepEqual(capaianAksiFromPerencanaan(rows, {
    ...scope, level: 'program', unitKerjaId: 2,
  }), [{ id: 'ra-37', uraian: 'Setama', capaian: '' }])
  assert.deepEqual(capaianAksiFromPerencanaan(rows, {
    ...scope, level: 'program', unitKerjaId: 2, tahun: 2027,
  }), [])
})

test('all levels exclude activities from another unit, another year and unknown year', () => {
  for (const [level, field] of [['strategis', 'indikatorStrategisId'], ['program', 'indikatorProgramId'], ['kegiatan', 'indikatorKinerjaId']]) {
    const rows = [
      { id: 1, [field]: 1, unitKerjaId: 3, tahun: 2026, namaRencanaAksi: 'Benar' },
      { id: 2, [field]: 1, unitKerjaId: 4, tahun: 2026, namaRencanaAksi: 'Unit lain' },
      { id: 3, [field]: 1, unitKerjaId: 3, tahun: 2027, namaRencanaAksi: 'Tahun lain' },
      { id: 4, [field]: 1, unitKerjaId: 3, namaRencanaAksi: 'Tahun tidak diketahui' },
    ]
    assert.deepEqual(activityLines(rows, 1, { planningLevel: level, unitKerjaId: 3, tahun: 2026 }),
      [{ id: '1', uraian: 'Benar' }])
  }
})

test('saving requires a backend that supports scoped activity years', async () => {
  globalThis.$fetch = async () => ({})
  await assert.rejects(requireRaScopedApi(), /Backend belum mendukung/)
  globalThis.$fetch = async () => ({ scopedActivityYear: true })
  await assert.doesNotReject(requireRaScopedApi())
})

test('activity details use the server response and surface fetch failures', async () => {
  const row = { planningLevel: 'program', recordId: 1, unitKerjaId: 2 }
  globalThis.$fetch = async () => []
  assert.deepEqual(await fetchRaActivityLines(row, '2026'), [])
  globalThis.$fetch = async () => { throw new Error('Backend tidak tersedia') }
  await assert.rejects(fetchRaActivityLines(row, '2026'), /Backend tidak tersedia/)
})

test('RA preview keeps master Renstra targets separate from approved PK across levels and years', () => {
  saveRecord('strategis', 1, 'approved', 39)
  saveRecord('program', '1@2', 'approved', 91)
  saveRecord('kegiatan', '1@3', 'approved', 100)
  saveRecord('kegiatan', 1, 'approved', 777)
  const ss = [{ ssId: 1, indikatorId: 1, unitKerjaId: 62, pengampu: 'LAN',
    indikatorNama: 'SS', targets: [{ tahun: 2026, target: 40 }, { tahun: 2027, target: 60 }] }]
  const sp = [{ id: 1, indikatorId: 1, unitKerjaId: 2, unit_kerja: 'Setama',
    indikatorNama: 'SP', target_2: '91.3', target_3: '91.7' }]
  const sk = [{ id: 1, indikatorId: 1, unitKerjaId: 3, unit_kerja: 'Biro',
    indikatorNama: 'SK', target_2: '100', target_3: '101' }]
  const pkProgram = [{ indikatorProgramId: 1, unitKerjaId: 2, tahun: 2026,
    status: 'approved', targetDisetujui: 91 }]
  const pkKegiatan = [{ indikatorKinerjaId: 1, unitKerjaId: 3, tahun: 2026,
    status: 'approved', targetDisetujui: 100 }]
  const groups = buildRaPreview(sk, [], '2026', {
    ssRaw: ss, spRaw: sp, programPkApiRows: pkProgram, kegiatanPkApiRows: pkKegiatan,
  })
  const rows = groups.flatMap((group) => group.rows)
  const strat = rows.find((row) => row.planningLevel === 'strategis')
  const program = rows.find((row) => row.planningLevel === 'program')
  const kegiatan = rows.find((row) => row.planningLevel === 'kegiatan')
  assert.deepEqual([strat.targetDisplay, strat.usulanDisplay], ['40', '39'])
  assert.deepEqual([program.targetDisplay, program.usulanDisplay], ['91.3', '91'])
  const mergedKegiatan = mergeRaRows(overlayKegiatan(
    [{ unitLabel: 'Biro', rows: [kegiatan] }], pkKegiatan, '2026',
  )[0].rows, [], '2026')[0]
  assert.deepEqual([mergedKegiatan.targetDisplay, mergedKegiatan.usulanDisplay], ['100', '100'])

  saveRecord('strategis', 1, 'approved', 55, 2027)
  saveRecord('program', '1@2', 'approved', 90, 2027)
  saveRecord('kegiatan', '1@3', 'approved', 99, 2027)
  const future = buildRaPreview(sk, [], '2027', {
    ssRaw: ss, spRaw: sp,
    programPkApiRows: [{ ...pkProgram[0], tahun: 2027, targetDisetujui: 90 }],
    kegiatanPkApiRows: [{ ...pkKegiatan[0], tahun: 2027, targetDisetujui: 99 }],
  }).flatMap((group) => group.rows)
  assert.equal(future.find((row) => row.planningLevel === 'strategis').targetDisplay, '60')
  assert.equal(future.find((row) => row.planningLevel === 'program').targetDisplay, '91.7')
  assert.equal(future.find((row) => row.planningLevel === 'kegiatan').targetDisplay, '101')
})

test('a missing PK target does not fall back to the Renstra target', () => {
  saveRecord('program', 99, 'approved', 666)
  const row = { planningLevel: 'program', recordId: 99, unitKerjaId: 2,
    targetDisplay: '80', usulanDisplay: '—', pkApproved: true }
  assert.equal(mergeRaRows([row], [], '2026')[0].usulanDisplay, '—')
})

test('PK for another unit cannot approve or supply a program target', () => {
  const sp = [{ id: 1, indikatorId: 1, unitKerjaId: 2, unit_kerja: 'Setama',
    indikatorNama: 'SP', target_2: '91.3' }]
  const otherUnit = { indikatorProgramId: 1, unitKerjaId: 3, tahun: 2026,
    status: 'approved', targetDisetujui: 777 }
  saveRecord('program', 1, 'approved', 666)
  assert.equal(buildRaPreview([], [], '2026', {
    spRaw: sp, programPkApiRows: [otherUnit],
  }).flatMap((group) => group.rows).length, 0)
  saveRecord('program', '1@2', 'approved', 555)
  const rows = buildRaPreview([], [], '2026', {
    spRaw: sp, programPkApiRows: [otherUnit, { ...otherUnit, unitKerjaId: 2,
      targetDisetujui: null, targetUsulan: null }],
  }).flatMap((group) => group.rows)
  assert.deepEqual([rows[0].targetDisplay, rows[0].usulanDisplay], ['91.3', '—'])
  storage.clear()
  saveRecord('program', 1, 'approved', 666)
  assert.equal(buildRaPreview([], [], '2026', {
    spRaw: sp,
  }).flatMap((group) => group.rows).length, 0)
})

test('a missing kegiatan API target does not reuse an old scoped PK target', () => {
  saveRecord('kegiatan', '1@3', 'approved', 555)
  const sk = [{ id: 1, indikatorId: 1, unitKerjaId: 3, unit_kerja: 'Biro',
    indikatorNama: 'SK', target_2: '100' }]
  const pk = [{ indikatorKinerjaId: 1, unitKerjaId: 3, tahun: 2026,
    status: 'approved', targetDisetujui: null, targetUsulan: null }]
  const groups = buildRaPreview(sk, [], '2026', { kegiatanPkApiRows: pk })
  const rows = mergeRaRows(overlayKegiatan(groups, pk, '2026')[0].rows, [], '2026')
  assert.deepEqual([rows[0].targetDisplay, rows[0].usulanDisplay], ['100', '—'])
})

test('review detail uses the same PK target as the row, not a stale package snapshot', async () => {
  saveRecord('rencana-aksi', 'sp:1@2', 'approved', 777)
  const row = {
    recordId: 1, unitKerjaId: 2, planningLevel: 'program',
    unitLabel: 'Setama', sasaranKode: 'SP.01', sasaranTitle: 'Sasaran',
    indikatorKode: 'SP.01.01', indikatorLabel: 'Indikator',
    baselineDisplay: '0', targetDisplay: '91.3', usulanDisplay: '91',
    pkApproved: true, pkStatus: 'proposed', raCount: 1,
  }
  const app = createSSRApp({ render: () => h(reviewPanel, {
    row, tahun: '2026', activities: [], catatan: '', acting: false,
    approveDisabled: false, rejectDisabled: false, actionHint: '',
  }) })
  app.component('NuxtLink', { render: () => null })
  const html = await renderToString(app)
  assert.match(html, /Target Renstra 2026<\/span><span class="ra-strip-val"[^>]*>91\.3<\/span>/)
  assert.match(html, /Target PK<\/span><span class="ra-strip-val[^"]*"[^>]*>91<\/span>/)
})

test('approved PK indicators and the unit-scoped activity status are displayed', () => {
  saveRecord('kegiatan', '1@3', 'approved')
  saveRecord('kegiatan', '2@3', 'approved')
  saveRecord('rencana-aksi', 'sk:1@3', 'approved')
  const master = [1, 2].map((id) => ({
    id: 1,
    spId: 1,
    unitKerjaId: 3,
    unit_kerja: 'Unit A',
    kode: 'SK.01',
    sasaranText: 'Sasaran',
    indikatorId: id,
    kodeIku: `SK.01.0${id}`,
    indikatorNama: `Indikator ${id}`,
  }))
  const groups = buildGroups({
    skRaw: master,
    raRows: [{ id: 10, skId: 1, indikatorKinerjaId: 1, unitKerjaId: 3, tahun: 2026, namaRencanaAksi: 'Aktivitas' }],
    tahun: 2026,
    unitKerjaId: 3,
    unitFilter: 'Unit A',
  })

  assert.equal(groups.length, 1)
  assert.deepEqual(groups[0].indicators.map((item) => item.indikatorKinerjaId), [1, 2])
  assert.equal(groups[0].indicators[0].activities.length, 1)
  assert.equal(groups[0].indicators[0].paketStatus, 'approved')
})

test('does not show indicators belonging to another unit', () => {
  saveRecord('kegiatan', '1@3', 'approved')
  const groups = buildGroups({
    skRaw: [{ id: 1, unitKerjaId: 4, indikatorId: 1 }],
    raRows: [],
    tahun: 2026,
    unitKerjaId: 3,
  })

  assert.deepEqual(groups, [])
})

test('strategic activity previews include only the selected unit and year', () => {
  const rows = [
    { id: 1, indikatorStrategisId: 7, unitKerjaId: 3, tahun: 2026, namaRencanaAksi: 'Benar' },
    { id: 2, indikatorStrategisId: 7, unitKerjaId: 4, tahun: 2026, namaRencanaAksi: 'Unit lain' },
    { id: 3, indikatorStrategisId: 7, unitKerjaId: 3, tahun: 2027, namaRencanaAksi: 'Tahun lain' },
    { id: 4, indikatorStrategisId: 7, namaRencanaAksi: 'Belum terikat' },
  ]
  assert.deepEqual(activityLines(rows, 7, {
    planningLevel: 'strategis', unitKerjaId: 3, tahun: 2026,
  }), [{ id: '1', uraian: 'Benar' }])
  assert.deepEqual(activityLines(rows, 7, { planningLevel: 'strategis', tahun: 2026 }), [])
})

test('strategic planning groups do not mix unit or year when given unscoped rows', () => {
  saveRecord('strategis', 7, 'approved')
  const groups = buildStrategicGroups({
    ssRaw: [{ ssId: 1, indikatorId: 7, nama: 'Indikator', kodeSs: 'SS.01' }],
    raRows: [
      { id: 1, indikatorStrategisId: 7, unitKerjaId: 3, tahun: 2026, namaRencanaAksi: 'Benar' },
      { id: 2, indikatorStrategisId: 7, unitKerjaId: 4, tahun: 2026, namaRencanaAksi: 'Unit lain' },
      { id: 3, indikatorStrategisId: 7, unitKerjaId: 3, tahun: 2027, namaRencanaAksi: 'Tahun lain' },
    ],
    tahun: 2026,
    unitKerjaId: 3,
  })
  assert.deepEqual(groups[0].indicators[0].activities.map((row) => row.title), ['Benar'])
})

test('verification summary uses the displayed server status instead of a stale cached approval', () => {
  saveRecord('rencana-aksi', 'sk:1@3', 'approved')
  const row = {
    recordId: 1, unitKerjaId: 3, planningLevel: 'kegiatan',
    pkApproved: true, pkStatus: 'proposed', raCount: 2,
  }
  assert.deepEqual(paketStats([row], '2026'), {
    denganRa: 1, menunggu: 1, disetujui: 0, ditolak: 0, draft: 0,
  })
  assert.equal(paketStatusLabel(row), 'Menunggu verifikasi')
  assert.equal(paketStatusLabel({ ...row, pkStatus: 'approved' }), 'Disetujui')
})

test('strategic packages with the same indicator do not match a different unit', () => {
  const row = { planningLevel: 'strategis', recordId: 1, unitKerjaId: 62 }
  assert.equal(matchPaket(row, {
    planningLevel: 'strategis', indikatorStrategisId: 1, unitKerjaId: 3, tahun: 2026,
  }, '2026'), false)
  assert.equal(matchPaket(row, {
    planningLevel: 'strategis', indikatorStrategisId: 1, unitKerjaId: 62, tahun: 2026,
  }, '2026'), true)
})

test('review detail displays the selected row status rather than stale cached status', async () => {
  saveRecord('rencana-aksi', 'sk:1@3', 'approved')
  const row = {
    recordId: 1, unitKerjaId: 3, planningLevel: 'kegiatan',
    unitLabel: 'Unit A', sasaranKode: 'SK.01', sasaranTitle: 'Sasaran',
    indikatorKode: 'SK.01.01', indikatorLabel: 'Indikator',
    baselineDisplay: '0', targetDisplay: '100', usulanDisplay: '100',
    pkApproved: true, pkStatus: 'proposed', raCount: 2,
  }
  const app = createSSRApp({
    render: () => h(reviewPanel, {
      row, tahun: '2026', activities: [], catatan: '', acting: false,
      approveDisabled: false, rejectDisabled: false, actionHint: '',
    }),
  })
  app.component('NuxtLink', { render: () => null })
  const html = await renderToString(app)
  assert.match(html, /ra-mini-pill--warn[^>]*>Menunggu verifikasi</)
})
