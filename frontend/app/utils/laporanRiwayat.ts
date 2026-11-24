import type { PkUsulanStatus } from '@/utils/kinerjaTargetDisplay'

export type LaporanRiwayatActor = 'unit' | 'verifikator' | 'sistem'

export type LevelLaporanRiwayatEntry = {
  at: string
  status: PkUsulanStatus
  actor: LaporanRiwayatActor
  label: string
  catatan?: string
}

export function riwayatLabelForStatus(status: PkUsulanStatus, actor: LaporanRiwayatActor): string {
  if (actor === 'verifikator') {
    if (status === 'approved') return 'Disetujui verifikator'
    if (status === 'rejected') return 'Dikembalikan untuk revisi'
    return 'Diperbarui verifikator'
  }
  if (status === 'proposed') return 'Diajukan ke verifikator'
  if (status === 'draft') return 'Disimpan sebagai draft'
  if (status === 'approved') return 'Disetujui'
  if (status === 'rejected') return 'Perlu revisi'
  return 'Diperbarui'
}

export function formatRiwayatWaktu(iso: string): string {
  if (!iso) return '—'
  try {
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return iso
    return d.toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return iso
  }
}

export function appendLaporanRiwayat(
  prev: { status?: PkUsulanStatus; catatanVerifikator?: string; riwayat?: LevelLaporanRiwayatEntry[] } | null,
  next: { status: PkUsulanStatus; catatanVerifikator?: string; updatedAt: string },
  actor: LaporanRiwayatActor,
): LevelLaporanRiwayatEntry[] {
  const riwayat = [...(prev?.riwayat ?? [])]
  const statusChanged = !prev?.status || prev.status !== next.status
  const catatanBaru =
  next.status === 'rejected'
    && Boolean(next.catatanVerifikator?.trim())
    && next.catatanVerifikator?.trim() !== (prev?.catatanVerifikator ?? '').trim()

  if (!statusChanged && !catatanBaru) return riwayat

  riwayat.push({
    at: next.updatedAt,
    status: next.status,
    actor,
    label: riwayatLabelForStatus(next.status, actor),
    catatan: next.catatanVerifikator?.trim() || undefined,
  })
  return riwayat
}

/** Untuk laporan lama tanpa riwayat — satu entri dari status terakhir. */
export function synthesizeRiwayatFromLaporan(lap: {
  status: PkUsulanStatus
  updatedAt: string
  catatanVerifikator?: string
}): LevelLaporanRiwayatEntry[] {
  const actor: LaporanRiwayatActor =
    lap.status === 'approved' || lap.status === 'rejected' ? 'verifikator' : 'unit'
  return [
    {
      at: lap.updatedAt,
      status: lap.status,
      actor,
      label: riwayatLabelForStatus(lap.status, actor),
      catatan: lap.catatanVerifikator?.trim() || undefined,
    },
  ]
}