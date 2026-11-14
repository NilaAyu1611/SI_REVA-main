/** Normalisasi baris laporan pemantauan (SP / SK / RA) untuk tampilan & capaian. */

export type PemantauanVariant = 'strategis' | 'program' | 'kegiatan' | 'rencana-aksi'

export function parsePemantauanApiList(raw: unknown): Record<string, unknown>[] {
  if (Array.isArray(raw)) return raw as Record<string, unknown>[]
  if (raw && typeof raw === 'object' && Array.isArray((raw as { data?: unknown }).data)) {
    return (raw as { data: Record<string, unknown>[] }).data
  }
  return []
}

/** Ubah teks isian (koma/titik) menjadi angka; kosong → null. */
export function parsePemantauanOptionalInput(raw: string): number | null {
  const s = String(raw ?? '').trim()
  if (!s) return null
  let normalized = s
  if (s.includes(',') && s.includes('.')) {
    normalized = s.replace(/\./g, '').replace(',', '.')
  } else if (s.includes(',')) {
    normalized = s.replace(',', '.')
  }
  const n = Number(normalized)
  return Number.isFinite(n) ? n : null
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
