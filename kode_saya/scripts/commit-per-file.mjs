#!/usr/bin/env node
/**
 * Commit satu file per commit, pesan bahasa Indonesia.
 * Usage: node scripts/commit-per-file.mjs [--dry-run]
 */
import { execSync } from 'node:child_process'
import path from 'node:path'

const dryRun = process.argv.includes('--dry-run')
const root = path.resolve(import.meta.dirname, '..')

const EXCLUDE_PATTERNS = [
  /^\.env$/i,
  /^\.env\./i,
  /(^|\/)README\.md$/i,
  /(^|\/)database\/_ss\.json$/i,
  /(^|\/)database\/seeds-dev\//i,
  /(^|\/)database\/import-indikator-excel\//i,
  /\.pem$/i,
  /(^|\/)credentials/i,
]

function shouldExclude(rel) {
  const norm = rel.replace(/\\/g, '/')
  return EXCLUDE_PATTERNS.some((re) => re.test(norm))
}

function gitLines() {
  const out = execSync('git status --porcelain -uall', { cwd: root, encoding: 'utf8' })
  return out
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => {
      const status = line.slice(0, 2).trim()
      const file = line.slice(3).trim().replace(/^"(.*)"$/, '$1')
      return { status, file }
    })
    .filter(({ file }) => !shouldExclude(file))
}

function humanName(file) {
  const base = path.basename(file, path.extname(file))
  return base.replace(/[-_]/g, ' ').replace(/\s+/g, ' ').trim()
}

function subjectFor(file, status) {
  const rel = file.replace(/\\/g, '/')
  const base = path.basename(file)
  const name = humanName(file)
  const isDelete = status === 'D' || status.startsWith('D')
  const isNew = status === '??' || status === 'A' || status.includes('?')

  if (isDelete) {
    if (rel.includes('frontend/app/pages/')) {
      return `Hapus halaman lama ${name} (dipindah ke struktur baru)`
    }
    return `Hapus ${base}`
  }

  if (rel.includes('database/migrations/') && base.endsWith('.sql')) {
    const slug = base.replace(/^\d+_/, '').replace(/\.sql$/, '').replace(/_/g, ' ')
    return isNew ? `Tambah migration: ${slug}` : `Update migration: ${slug}`
  }
  if (rel.includes('database/db/schema/')) {
    return isNew ? `Tambah skema Drizzle ${name}` : `Update skema Drizzle ${name}`
  }
  if (base.endsWith('Repository.java')) {
    return isNew ? `Tambah repository ${name}` : `Update repository ${name}`
  }
  if (base.endsWith('Controller.java')) {
    return isNew ? `Tambah controller ${name}` : `Update controller ${name}`
  }
  if (base.endsWith('Service.java')) {
    return isNew ? `Tambah service ${name}` : `Update service ${name}`
  }
  if (rel.includes('middleware')) {
    return isNew ? `Tambah middleware ${name}` : `Perbaiki middleware ${name}`
  }
  if (rel.includes('composables/')) {
    if (rel.includes('roles/') && isNew) return `Tambah composable ${name}`
    if (rel.includes('app/composables/') && rel.includes('export'))
      return `Jembatan composable ${name} ke layer role`
    return isNew ? `Tambah composable ${name}` : `Update composable ${name}`
  }
  if (rel.includes('CODEOWNERS')) return 'Atur CODEOWNERS per folder role'
  if (base === 'nuxt.config.ts') return 'Atur Nuxt layer roles verifikator & unit_kerja'
  if (rel.includes('auth.global.ts')) return 'Perbaiki middleware auth & hak akses path'
  if (base === 'unitKinerjaScope.ts') return 'Atur scope menu unit kerja per eselon'
  if (rel.includes('roles/verifikator/')) {
    if (base.endsWith('.vue')) return `Tambah/atur UI verifikator: ${name}`
    if (rel.includes('/pages/')) return `Tambah halaman verifikator ${name}`
    return isNew ? `Tambah modul verifikator ${name}` : `Update modul verifikator ${name}`
  }
  if (rel.includes('roles/unit_kerja/')) {
    if (base.endsWith('.vue')) return `Tambah/atur UI unit kerja: ${name}`
    if (rel.includes('/pages/')) return `Tambah halaman unit kerja ${name}`
    return isNew ? `Tambah modul unit kerja ${name}` : `Update modul unit kerja ${name}`
  }
  if (rel.includes('components/kinerja/')) {
    return isNew ? `Tambah komponen kinerja ${name}` : `Update komponen kinerja ${name}`
  }
  if (rel.includes('(team-')) {
    return isNew ? `Tambah halaman ${name} di route group role` : `Update halaman ${name}`
  }
  if (base.endsWith('.vue')) {
    return isNew ? `Tambah komponen/halaman ${name}` : `Update ${name}`
  }
  if (base.endsWith('.ps1')) {
    return isNew ? `Tambah skrip PowerShell ${name}` : `Update skrip ${name}`
  }
  if (base.endsWith('.py')) return `Tambah skrip Python ${name}`
  if (rel.includes('.cursor/rules/')) return `Tambah aturan Cursor ${name}`
  if (rel.includes('docs/')) return `Tambah dokumentasi ${name}`
  if (base === 'package.json' || base === 'package-lock.json') {
    return `Update dependensi ${path.dirname(rel).split('/').pop() || 'root'}`
  }

  const verb = isNew ? 'Tambah' : 'Update'
  return `${verb} ${base}`
}

function main() {
  const entries = gitLines()
  console.log(`File akan di-commit: ${entries.length}`)
  if (dryRun) {
    for (const { file, status } of entries.slice(0, 30)) {
      console.log(`${status} ${file} -> ${subjectFor(file, status)}`)
    }
    if (entries.length > 30) console.log(`... dan ${entries.length - 30} lainnya`)
    return
  }

  let ok = 0
  let fail = 0
  for (const { file, status } of entries) {
    const msg = subjectFor(file, status)
    try {
      execSync(`git add -- ${JSON.stringify(file)}`, { cwd: root, stdio: 'pipe' })
      execSync(`git commit -m ${JSON.stringify(msg)}`, { cwd: root, stdio: 'pipe' })
      ok++
      if (ok % 50 === 0) console.log(`... ${ok} commit`)
    } catch (e) {
      fail++
      console.error(`Gagal: ${file}: ${e.stderr?.toString() || e.message}`)
    }
  }
  console.log(`Selesai. Berhasil: ${ok}, gagal: ${fail}`)
}

main()