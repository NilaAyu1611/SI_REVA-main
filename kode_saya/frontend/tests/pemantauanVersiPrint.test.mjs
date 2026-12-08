import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createServer } from 'vite'

let server
let print

before(async () => {
  server = await createServer({
    configFile: false,
    define: { 'import.meta.client': 'true' },
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, hmr: false, ws: false },
  })
  ;({ printPemantauanVersiDocument: print } = await server.ssrLoadModule('/app/utils/pemantauanLaporanVersiPrint.ts'))
})

after(async () => {
  await server?.close()
  delete globalThis.document
  delete globalThis.window
})

function documentFixture(withSource = true) {
  const head = { children: [], appendChild(el) { this.children.push(el) } }
  const classes = new Set()
  const body = {
    children: [],
    classList: { add: (value) => classes.add(value), remove: (value) => classes.delete(value) },
    appendChild(el) { this.children.push(el) },
  }
  const source = { id: 'pemantauan-versi-document', cloneNode: () => element() }
  function element() {
    return {
      id: '',
      children: [],
      appendChild(child) { this.children.push(child) },
      removeAttribute(name) { if (name === 'id') this.id = '' },
      remove() { body.children = body.children.filter((child) => child !== this) },
    }
  }
  const listeners = new Map()
  globalThis.document = {
    head,
    body,
    createElement: element,
    getElementById(id) {
      if (withSource && id === source.id) return source
      return [...head.children, ...body.children].find((item) => item.id === id) ?? null
    },
  }
  globalThis.window = {
    addEventListener: (name, fn) => listeners.set(name, fn),
    removeEventListener: (name) => listeners.delete(name),
    print() {},
  }
  return { body, classes, listeners, source }
}

test('print uses a separate copy and cleans up after printing', () => {
  const { body, classes, listeners, source } = documentFixture()
  print()
  const root = body.children.find((el) => el.id === 'pemantauan-versi-print-root')
  assert.ok(root)
  assert.notEqual(root.children[0], source)
  assert.ok(classes.has('pemantauan-versi-print-job'))
  listeners.get('afterprint')()
  assert.equal(body.children.length, 0)
  assert.equal(classes.size, 0)
  assert.equal(listeners.size, 0)
})

test('missing report or failed print does not leave a print job behind', () => {
  documentFixture(false)
  assert.throws(() => print(), /Dokumen pengajuan tidak ditemukan/)
  const { body, classes, listeners } = documentFixture()
  window.print = () => { throw new Error('Print failed') }
  assert.throws(() => print(), /Print failed/)
  assert.equal(body.children.length, 0)
  assert.equal(classes.size, 0)
  assert.equal(listeners.size, 0)
})
