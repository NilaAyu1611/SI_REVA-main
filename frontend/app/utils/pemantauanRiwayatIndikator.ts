import type { LevelLaporanRiwayatEntry } from '@/utils/laporanRiwayat'
import type { PemantauanRiwayatRow } from '@/utils/pemantauanLaporanVersiApi'

export type RiwayatIndikatorItem = {
  key: string
  at: string
  status: string
  label: string
  actor: string
  catatan?: string | null
  versiId?: number | null
  versiNo?: number | null
  recordId?: string
  localOnly?: boolean
}

function matchesRecord(record: string, selected: string, unitId: number): boolean {
  if (record === selected) return true
  const scoped = (value: string) => value.match(/^(\d+)@(\d+)$/)
  const a = scoped(record)
  const b = scoped(selected)
  if (a && b) return false
  if (a) return a[1] === selected && Number(a[2]) === unitId
  if (b) return b[1] === record && Number(b[2]) === unitId
  return false
}

export function riwayatIndikator(
  rows: PemantauanRiwayatRow[],
  local: LevelLaporanRiwayatEntry[],
  level: string,
  recordId: number | string,
  unitId: number,
): RiwayatIndikatorItem[] {
  const selected = String(recordId).trim()
  const items: RiwayatIndikatorItem[] = rows
    .filter((row) =>
      row.level?.trim().toLowerCase() === level.trim().toLowerCase()
      && row.recordId != null
      && matchesRecord(row.recordId.trim(), selected, unitId)
      && ['submitted', 'resubmitted', 'rejected', 'approved'].includes(row.eventType.toLowerCase()),
    )
    .map((row) => ({
      key: `server-${row.id}`,
      at: row.createdAt,
      status: row.eventType === 'submitted' || row.eventType === 'resubmitted' ? 'proposed' : row.eventType,
      label: row.label || row.eventType,
      actor: row.actorRole,
      catatan: row.eventType === 'rejected' ? row.catatan : null,
      versiId: row.versiNo ? row.versiId : null,
      versiNo: row.versiNo,
      recordId: row.recordId,
    }))
    .sort((a, b) => a.at.localeCompare(b.at))

  const deduplicated: RiwayatIndikatorItem[] = []
  for (const item of items) {
    const previous = deduplicated[deduplicated.length - 1]
    if (previous && previous.status === item.status && !previous.versiId && !item.versiId
        && previous.actor === item.actor && previous.catatan === item.catatan) continue
    deduplicated.push(item)
  }

  const matched = new Set<string>()
  for (const [index, entry] of local.entries()) {
    if (!['proposed', 'rejected', 'approved'].includes(entry.status)) continue
    const entryTime = Date.parse(entry.at)
    const match = deduplicated.find((item) => {
      const itemTime = Date.parse(item.at)
      const sameActor = item.actor === entry.actor
        || (item.status === 'proposed' && item.actor === 'unit' && entry.actor === 'sistem')
      return !matched.has(item.key) && item.status === entry.status && sameActor
        && Number.isFinite(entryTime) && Number.isFinite(itemTime)
        && Math.abs(entryTime - itemTime) <= 120_000
    })
    if (match) {
      matched.add(match.key)
      continue
    }
    deduplicated.push({
      key: `local-${index}`,
      at: entry.at,
      status: entry.status,
      label: entry.label,
      actor: entry.actor,
      catatan: entry.status === 'rejected' ? entry.catatan : null,
      localOnly: true,
    })
  }
  return deduplicated.sort((a, b) => a.at.localeCompare(b.at))
}
