/** Normalisasi baris laporan pemantauan (SP / SK / RA) untuk tampilan & capaian. */

export type PemantauanVariant = 'strategis' | 'program' | 'kegiatan' | 'rencana-aksi'

export function parsePemantauanApiList(raw: unknown): Record<string, unknown>[] {
  if (Array.isArray(raw)) return raw as Record<string, unknown>[]
  if (raw && typeof raw === 'object' && Array.isArray((raw as { data?: unknown }).data)) {
    return (raw as { data: Record<string, unknown>[] }).data
  }
  return []
}

/**
 * Ubah teks isian pengguna menjadi angka.
 * Menerima titik atau koma desimal (mis. 99,5 · 99.5 · 1.234,56 · 1,234.56).
 */
export function parsePemantauanOptionalInput(raw: string): number | null {
  let s = String(raw ?? '').trim().replace(/\s/g, '')
  if (!s) return null
  const hasComma = s.includes(',')
  const hasDot = s.includes('.')
  if (hasComma && hasDot) {
    const lastComma = s.lastIndexOf(',')
    const lastDot = s.lastIndexOf('.')
    if (lastComma > lastDot) {
      s = s.replace(/\./g, '').replace(',', '.')
    } else {
      s = s.replace(/,/g, '')
    }
  } else if (hasComma) {
    s = s.replace(',', '.')
  }
  const n = Number(s)
  return Number.isFinite(n) ? n : null
}

export const PEMANTAUAN_CAPAIAN_ISI_HINT_LINES = [
  'Isi angka capaian apa adanya sesuai satuan indikator.',
  'Contoh: 99% ditulis 99, bukan 0,99.',
  'Jangan dibagi dengan target apa pun, karena sistem yang menghitung persentase terhadap target PK dan target Renstra.',
  'Desimal boleh memakai titik atau koma (mis. 96,5 atau 96.5).',
] as const

/** Petunjuk isi capaian (multi-baris; pakai `white-space: pre-line` di UI). */
export const PEMANTAUAN_CAPAIAN_ISI_HINT = PEMANTAUAN_CAPAIAN_ISI_HINT_LINES.join('\n')

export const PEMANTAUAN_ANGKA_DESIMAL_HINT =
  'Desimal boleh memakai titik atau koma (mis. 96,5 atau 96.5).'

export function pemantauanCapaianInputGuidance(options: {
  satuan?: string
  targetPk?: string | number | null
}): string {
  const header: string[] = []
  const satuan = String(options.satuan ?? '').trim()
  if (satuan) header.push(`Satuan: ${satuan}.`)
  const tp = options.targetPk
  if (tp != null && String(tp).trim() !== '' && String(tp) !== '—') {
    header.push(`Target PK ${String(tp)}`)
  }
  const head = header.join(' ')
  if (head) return `${head}\n\n${PEMANTAUAN_CAPAIAN_ISI_HINT}`
  return PEMANTAUAN_CAPAIAN_ISI_HINT
}

export function pemantauanNum(v: unknown): number {
  if (v == null || v === '') return 0
  const parsed = parsePemantauanOptionalInput(String(v))
  return parsed ?? 0
}

export function capaianPercent(realisasi: unknown, target: unknown): number {
  const t = pemantauanNum(target)
  const r = pemantauanNum(realisasi)
  if (t <= 0) return r > 0 ? 100 : 0
  return Math.min(999, Math.round((r / t) * 100))
}

export function formatPemantauanNum(v: unknown): string {
  const n = pemantauanNum(v)
  if (n === 0 && (v == null || v === '')) return '—'
  return Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/\.?0+$/, '')
}

export function capaianTone(pct: number): 'success' | 'good' | 'warn' | 'danger' | 'muted' {
  if (pct <= 0) return 'muted'
  if (pct >= 100) return 'success'
  if (pct >= 80) return 'good'
  if (pct >= 50) return 'warn'
  return 'danger'
}

export function normalizePemantauanRow(row: Record<string, unknown>) {
  const target = pemantauanNum(row.targetValue ?? row.target_value ?? row.target)
  const realisasi = pemantauanNum(
    row.realisasi ?? row.capaian ?? row.realisasiKik ?? row.realisasi_kik,
  )
  const capaianPct = capaianPercent(realisasi, target)
  return {
    ...row,
    _target: target,
    _realisasi: realisasi,
    _capaianPct: capaianPct,
    _capaianTone: capaianTone(capaianPct),
  }
}

export function pemantauanSearchBlob(row: Record<string, unknown>, variant: PemantauanVariant): string {
  const parts: string[] = [String(row.id ?? '')]
  if (variant === 'rencana-aksi') {
    parts.push(
      String(row.rencanaAksiNama ?? row.rencana_aksi_nama ?? ''),
      String(row.indikatorNama ?? row.indikator_nama ?? ''),
      String(row.unitKerja ?? row.unit_kerja ?? row.unitKerjaNama ?? ''),
      String(row.keterangan ?? row.keteranganRencanaAksi ?? ''),
      String(row.sasaranText ?? row.sasaran_text ?? ''),
    )
  } else {
    parts.push(
      String(row.sasaranText ?? row.sasaran_text ?? ''),
      String(row.indikatorNama ?? row.indikator_nama ?? ''),
      String(row.kode ?? row.kode_sk ?? ''),
      String(row.unitKerjaNama ?? row.unit_kerja ?? ''),
    )
  }
  return parts.filter(Boolean).join(' ').toLowerCase()
}
