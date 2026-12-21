import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import vue from '@vitejs/plugin-vue'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'

let server
let CapaianReadonly

before(async () => {
  server = await createServer({
    configFile: false,
    optimizeDeps: { noDiscovery: true, include: [] },
    plugins: [vue()],
    css: { postcss: { plugins: [] } },
    resolve: { alias: { '@': fileURLToPath(new URL('../app', import.meta.url)) } },
    server: { middlewareMode: true, hmr: false, ws: false },
  })
  ;({ default: CapaianReadonly } = await server.ssrLoadModule('/app/components/laporan/LaporanTriwulanCapaianReadonly.vue'))
})

after(async () => {
  await server?.close()
})

test('panel and document retain every activity and its full description', async () => {
  const capaianAksi = Array.from({ length: 25 }, (_, i) => ({
    uraian: `Aktivitas ${i + 1}`,
    capaian: `Keterangan ${i + 1}\nBaris lanjutan ${i + 1}`,
  }))
  const rows = [{
    id: 'kegiatan-1@3', sasaranKinerja: 'Sasaran', indikatorName: 'Indikator A',
    target: '100',
    targetRenstra: '100',
    realisasi: '90',
    capaianPct: '90%',
    capaianPctRenstra: '90%',
    linkReferensi: '—',
    capaianAksi, analisisCapaianKinerja: [], usulanTargetTahunDepan: '—',
    usulanTargetAlasan: '—',
  }]

  for (const presentation of ['panel', 'dokumen']) {
    const html = await renderToString(createSSRApp(CapaianReadonly, { rows, isTw4: true, presentation }))
    assert.equal((html.match(/<tbody/g) ?? []).length, 1)
    assert.equal((html.match(/<tr/g) ?? []).length, capaianAksi.length + 1)
    assert.match(html, /Aktivitas 25/)
    assert.match(html, /Keterangan 25\nBaris lanjutan 25/)
    assert.match(html, /<th[^>]*scope="col"[^>]*>No<\/th>/)
  }
})
