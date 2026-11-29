#!/usr/bin/env node
/**
 * Commit satu file, urutan: migration SQL → schema DB → backend → frontend → lainnya.
 * Tanpa trailer; pesan bahasa Indonesia, kata kerja di awal, unik.
 */
import { execSync, spawnSync } from 'node:child_process'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const usedMessages = new Set()

const EXCLUDE = [
  /^\.vscode\//i,
  /^agent-tools-stats\.json$/i,
  /^data-migration\//i,
  /^database\/seeds-dev\//i,
  /^database\/import-indikator-excel\//i,
  /^database\/.*\.mjs$/i,
  /^database\/_ss\.json$/i,
  /(^|\/)README\.md$/i,
  /^\.env/i,
]

function excluded(rel) {
  const n = rel.replace(/\\/g, '/')
  return EXCLUDE.some((re) => re.test(n))
}

function gitStatus() {
  const out = execSync('git status --porcelain -uall', { cwd: root, encoding: 'utf8' })
  return out
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => {
      const xy = line.slice(0, 2)
      let file = line.slice(3).trim()
      if (file.startsWith('"') && file.endsWith('"')) file = file.slice(1, -1)
      const isDelete = xy.includes('D')
      const isNew = xy === '??' || xy === 'A ' || xy === '??'
      return { file: file.replace(/\\/g, '/'), isDelete, isNew, xy }
    })
    .filter(({ file }) => !excluded(file))
}

function sortKey(file) {
  if (file.includes('database/migrations/') && file.endsWith('.sql')) return `00:${file}`
  if (file.startsWith('database/db/schema/')) return `01:${file}`
  if (file.startsWith('backend/')) return `02:${file}`
  if (file.startsWith('frontend/')) return `03:${file}`
  if (file === 'package.json' || file === 'package-lock.json') return `09:${file}`
  return `08:${file}`
}

function baseLabel(file) {
  return path.basename(file, path.extname(file)).replace(/[-_]/g, ' ')
}

function messageFor({ file, isDelete, isNew }) {
  const base = path.basename(file)
  const label = baseLabel(file)
  let msg

  if (isDelete) {
    if (file.includes('(team-')) {
      msg = `menghapus halaman lama ${label} setelah pindah route group`
    } else if (file.includes('pemantauan/')) {
      msg = `menghapus komponen pemantauan lama ${label}`
    } else {
      msg = `menghapus berkas ${label}`
    }
  } else if (file.includes('database/migrations/') && base.endsWith('.sql')) {
    const slug = base.replace(/^\d+_/, '').replace(/\.sql$/, '').replace(/_/g, ' ')
    msg = isNew ? `menambah migrasi sql ${slug}` : `memperbarui migrasi sql ${slug}`
  } else if (file.startsWith('database/db/schema/')) {
    msg = isNew ? `menambah skema drizzle ${label}` : `memperbarui skema drizzle ${label}`
  } else if (base.endsWith('Controller.java')) {
    msg = isNew ? `menambah controller ${label}` : `memperbarui controller ${label}`
  } else if (base.endsWith('Service.java')) {
    msg = isNew ? `menambah service ${label}` : `memperbarui service ${label}`
  } else if (base.endsWith('Repository.java')) {
    msg = isNew ? `menambah repository ${label}` : `memperbarui repository ${label}`
  } else if (base.endsWith('Test.java')) {
    msg = isNew ? `menambah tes ${label}` : `memperbarui tes ${label}`
  } else if (file.includes('backend/src/main/java/')) {
    msg = isNew ? `menambah kelas backend ${label}` : `memperbarui kelas backend ${label}`
  } else if (file.endsWith('.vue')) {
    msg = isNew ? `menambah komponen atau halaman ${label}` : `memperbarui ${label}`
  } else if (file.includes('composables/')) {
    msg = isNew ? `menambah composable ${label}` : `memperbarui composable ${label}`
  } else if (file.includes('/utils/')) {
    msg = isNew ? `menambah util ${label}` : `memperbarui util ${label}`
  } else if (file.includes('middleware/')) {
    msg = `memperbarui middleware ${label}`
  } else if (base === 'package.json') {
    msg = 'memperbarui skrip dan dependensi di package json root'
  } else {
    msg = isNew ? `menambah berkas ${base}` : `memperbarui berkas ${base}`
  }

  let unique = msg
  let n = 2
  while (usedMessages.has(unique)) {
    unique = `${msg} (${path.dirname(file).split('/').pop() || 'root'})`
    if (usedMessages.has(unique)) unique = `${msg} ${n++}`
  }
  usedMessages.add(unique)
  return unique
}

function commitFile(file, msg) {
  if (file.includes('(team-') && !file.includes('(')) {
    // paths with brackets need quoting
  }
  execSync(`git add -- ${JSON.stringify(file)}`, { cwd: root, stdio: 'pipe' })
  const r = spawnSync('git', ['commit', '-m', msg], {
    cwd: root,
    encoding: 'utf8',
    env: { ...process.env },
  })
  if (r.status !== 0) {
    throw new Error(r.stderr || r.stdout || 'commit failed')
  }
  const body = (r.stdout || '') + (r.stderr || '')
  if (/Co-authored-by:\s*Cursor/i.test(body)) {
    console.warn('PERINGATAN: trailer Cursor terdeteksi pada output commit')
  }
}

function main() {
  const entries = gitStatus().sort((a, b) => sortKey(a.file).localeCompare(sortKey(b.file)))
  console.log(`Akan commit ${entries.length} file`)
  let n = 0
  for (const e of entries) {
    const msg = messageFor(e)
    try {
      commitFile(e.file, msg)
      n++
      console.log(`[${n}] ${e.file}`)
      if (n % 30 === 0) {
        console.log('\n--- git log --oneline (15 terakhir) ---')
        console.log(execSync('git log --oneline -15', { cwd: root, encoding: 'utf8' }))
      }
    } catch (err) {
      console.error(`GAGAL ${e.file}: ${err.message}`)
      process.exit(1)
    }
  }
  console.log(`\nSelesai: ${n} commit`)
  console.log(execSync('git status -sb', { cwd: root, encoding: 'utf8' }))
}

main()