import fs from 'fs'

const src =
  'c:/Users/acer/Downloads/SI_REVA-main/SI_REVA-main/frontend/app/components/unit/UnitPerencanaanProgramWorkbench.vue'
const dst =
  'c:/Users/acer/Downloads/SI_REVA-main/SI_REVA-main/frontend/app/components/unit/UnitPerencanaanStrategisWorkbench.vue'

const pairs = [
  ['PerencanaanSpTambahIndikatorPanel', 'PerencanaanSsTambahIndikatorPanel'],
  ['ProgramPkUsulanRiwayat', 'StrategisPkUsulanRiwayat'],
  ['buildSpPlanningGroups', 'buildSsPlanningGroups'],
  ['masterSasaranProgramApi', 'sasaranStrategisApi'],
  ['listSpOptionsForUnit', 'listSsOptionsForPlanning'],
  ['resolveSpDisplayKode', 'resolveSsDisplayKodeForPlanning'],
  ['findMasterSpById', 'findMasterSsById'],
  ['usePerencanaanSpBaseline', 'usePerencanaanSsPlanningBaseline'],
  ['resolveSpBaselineNilai', 'resolveSsPlanningBaselineNilai'],
  ['programIntegrationRowKey', 'strategisIntegrationRowKey'],
  ['resolveProgramRecordId', 'resolveStrategisRecordId'],
  ['programPkUsulanApi', 'strategisPkUsulanApi'],
  ['ProgramPkUsulanApiRow', 'StrategisPkUsulanApiRow'],
  ['apiListProgramPk', 'apiListStrategisPk'],
  ['apiSaveProgramPkDraft', 'apiSaveStrategisPkDraft'],
  ['apiSubmitProgramPk', 'apiSubmitStrategisPk'],
  ['hydrateProgramPkFromApi', 'hydrateStrategisPkFromApi'],
  ['isProgramPkApiError', 'isStrategisPkApiError'],
  ['programPkApiMessage', 'strategisPkApiMessage'],
  ['programPkApiStatus', 'strategisPkApiStatus'],
  ['resolveProgramIndikatorIdForApi', 'resolveStrategisIndikatorIdForApi'],
  ['appendLocalProgramPkHistory', 'appendLocalStrategisPkHistory'],
  ['programPkUsulanHistory', 'strategisPkUsulanHistory'],
  ['Sasaran Program', 'Sasaran Strategis'],
  ['sasaran program', 'sasaran strategis'],
  ['indikatorProgramId', 'indikatorStrategisId'],
  ['indikator_program', 'indikator_strategis'],
  ['spId', 'ssId'],
  ['spRaw', 'ssRaw'],
  ['loadSpMaster', 'loadSsMaster'],
  ['spFetchFailed', 'ssFetchFailed'],
  ['spLoadedViaUnitEndpoint', 'ssLoadedViaUnitEndpoint'],
  ['expandAllSp', 'expandAllSs'],
  ['collapseAllSp', 'collapseAllSs'],
  ['expandedSpKeys', 'expandedSsKeys'],
  ['spKodeForRow', 'ssKodeForRow'],
  ['kodeSp', 'kodeSs'],
  ['kode_sp', 'kode_ss'],
  ['sasaran_program_text', 'sasaranText'],
  ['/api/sasaran-program', '/api/sasaran-strategis'],
  ["getLevelPkUsulan('program'", "getLevelPkUsulan('strategis'"],
  ["stored.level !== 'program'", "stored.level !== 'strategis'"],
  ['scopeKey = computed(() => `program-', 'scopeKey = computed(() => `strategis-'],
  ['Cari kode SP,', 'Cari kode SS,'],
  ["resolveMasterIkuKode(row, 'SP')", 'resolveSsIndikatorKode(row)'],
  ['kinerjaProgramRecordId', 'kinerjaStrategisRecordId'],
  ['SpSasaranOption', 'SsSasaranOption'],
  ['SpPlanning', 'SsPlanning'],
]

let c = fs.readFileSync(src, 'utf8')
for (const [a, b] of pairs) c = c.split(a).join(b)

c = c.replace(
  /async function loadSsMaster\(\) \{[\s\S]*?finally \{\s*loading\.value = false\s*\}\s*\}/m,
  `async function loadSsMaster() {
  loading.value = true
  ssFetchFailed.value = false
  ssLoadedViaUnitEndpoint.value = false
  try {
    ssRaw.value = await $fetch<unknown>('/api/sasaran-strategis')
  } catch {
    ssRaw.value = []
    ssFetchFailed.value = true
  } finally {
    loading.value = false
  }
}`,
)

if (!c.includes('function resolveSsIndikatorKode')) {
  c = c.replace(
    "import { resolveSsIndikatorKode(row) } from '@/utils/masterSasaranDisplay'",
    `import { displaySsIndikatorKode } from '@/utils/renstraIndikatorKode'`,
  )
  const helper = `
function resolveSsIndikatorKode(row: Record<string, unknown>): string {
  const ssKode = String(row.kode_ss ?? row.kodeSs ?? row.kode ?? '').trim()
  const db = String(row.indikatorKodeDb ?? row.indikator_kode ?? row.kode ?? '').trim()
  return displaySsIndikatorKode(ssKode || 'SS.01', db, 0) || db || '—'
}
`
  c = c.replace('const toast = useToast()', `${helper}\nconst toast = useToast()`)
  c = c.replace(/resolveSsIndikatorKode\(row\)/g, 'resolveSsIndikatorKode(row)')
}

// Sasaran options need tahun arg
c = c.replace(
  'const fromUnit = unit ? listSsOptionsForPlanning(ssRaw.value, unit) : []',
  'const fromUnit = listSsOptionsForPlanning(ssRaw.value, tahun.value)',
)

fs.writeFileSync(dst, c)
console.log('written', dst, c.length)
