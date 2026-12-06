import { PEMANTAUAN_ANALISIS_TW4_COUNT } from '@/utils/pemantauanAnalisisTw4'
import type { LaporanTriwulanCapaianRow, LaporanTriwulanPkRow } from '@/utils/laporanTriwulanCompile'

export type LaporanTahunanManualFields = {
  ringkasanEksekutif: string
  kataPengantar: string
  latarBelakang: string
  tugasFungsiStruktur: string
  kesimpulan: string
  langkahStrategis: string
}

export type LaporanDocIssue = {
  severity: 'error' | 'warning'
  section: string
  message: string
}

const MIN_MANUAL = 10

function isPlaceholderLabel(v: string): boolean {
  const t = v.trim()
  return !t || t === '—' || t === '-' || t.includes('[Perlu verifikasi]')
}

export function validateLaporanTahunanDocument(opts: {
  manual: LaporanTahunanManualFields
  pkRows: LaporanTriwulanPkRow[]
  capaianTw4Rows: LaporanTriwulanCapaianRow[]
}): LaporanDocIssue[] {
  const issues: LaporanDocIssue[] = []
  const labels: { key: keyof LaporanTahunanManualFields; label: string }[] = [
    { key: 'ringkasanEksekutif', label: 'Ringkasan eksekutif' },
    { key: 'kataPengantar', label: 'Kata pengantar' },
    { key: 'latarBelakang', label: 'Latar belakang (BAB I A)' },
    { key: 'tugasFungsiStruktur', label: 'Tugas, fungsi, dan struktur (BAB I B)' },
    { key: 'kesimpulan', label: 'Kesimpulan (BAB IV A)' },
    { key: 'langkahStrategis', label: 'Langkah strategis ke depan (BAB IV B)' },
  ]
  for (const { key, label } of labels) {
    if (opts.manual[key].trim().length < MIN_MANUAL) {
      issues.push({
        severity: 'error',
        section: label,
        message: `${label} belum memenuhi minimal ${MIN_MANUAL} karakter.`,
      })
    }
  }

  if (!opts.pkRows.length) {
    issues.push({
      severity: 'error',
      section: 'BAB II',
      message: 'Tidak ada target PK disetujui untuk tahun ini.',
    })
  }

  if (!opts.capaianTw4Rows.length) {
    issues.push({
      severity: 'error',
      section: 'BAB III',
      message:
        'Tidak ada pemantauan Triwulan IV yang disetujui. Laporan tahunan memakai data TW IV resmi sebagai sumber capaian.',
    })
  }

  for (const row of opts.pkRows) {
    if (isPlaceholderLabel(row.sasaranKinerja) || isPlaceholderLabel(row.indikatorName)) {
      issues.push({
        severity: 'warning',
        section: 'BAB II',
        message: `PK: pemetaan sasaran/indikator belum lengkap (${row.indikatorName || row.id}).`,
      })
    }
  }

  for (const row of opts.capaianTw4Rows) {
    if (isPlaceholderLabel(row.sasaranKinerja) || isPlaceholderLabel(row.indikatorName)) {
      issues.push({
        severity: 'warning',
        section: 'BAB III',
        message: `TW IV: pemetaan sasaran/indikator belum lengkap (${row.indikatorName || row.id}).`,
      })
    }
    if (row.analisisCapaianKinerja?.length) {
      for (let i = 0; i < PEMANTAUAN_ANALISIS_TW4_COUNT; i++) {
        const text = String(row.analisisCapaianKinerja[i] ?? '').trim()
        if (!text) {
          issues.push({
            severity: 'warning',
            section: 'BAB III',
            message: `${row.indikatorName}: poin analisis tahunan ke-${i + 1} belum diisi di pemantauan TW IV.`,
          })
        }
      }
    }
  }

  return issues
}

export function documentCanSubmit(issues: LaporanDocIssue[]): boolean {
  return !issues.some((i) => i.severity === 'error')
}