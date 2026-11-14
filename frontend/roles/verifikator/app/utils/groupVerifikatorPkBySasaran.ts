import type { VerifikatorPkQueueRow } from '@/utils/verifikatorPkQueue'
import { ssQueueSortKey } from '@/utils/verifikatorPkQueue'

export type VerifikatorPkSsGroup = {
  groupKey: string
  kodeSs: string
  sasaranText: string
  sasaranStrategisId: number
  rows: VerifikatorPkQueueRow[]
}

/** Kelompokkan antrian verifikator PK per sasaran strategis (selaras accordion perencanaan unit). */
export function groupVerifikatorPkBySasaran(rows: VerifikatorPkQueueRow[]): VerifikatorPkSsGroup[] {
  const map = new Map<string, VerifikatorPkSsGroup>()
  for (const row of rows) {
    const groupKey = `${row.sasaranStrategisId}:${row.kodeSs}`
    let g = map.get(groupKey)
    if (!g) {
      g = {
        groupKey,
        kodeSs: row.kodeSs,
        sasaranText: row.sasaranText,
        sasaranStrategisId: row.sasaranStrategisId,
        rows: [],
      }
      map.set(groupKey, g)
    }
    g.rows.push(row)
  }
  for (const g of map.values()) {
    g.rows.sort((a, b) => a.kodeIk.localeCompare(b.kodeIk, 'id', { numeric: true }))
  }
  return [...map.values()].sort((a, b) => {
    const d = ssQueueSortKey(a.kodeSs) - ssQueueSortKey(b.kodeSs)
    if (d !== 0) return d
    return a.sasaranText.localeCompare(b.sasaranText, 'id')
  })
}

/** Baris yang perlu perhatian verifikator (bukan belum diusulkan / sudah disetujui). */
export function isVerifikatorPkQueueItem(row: VerifikatorPkQueueRow): boolean {
  return row.status === 'proposed' || row.status === 'draft' || row.status === 'rejected'
}

/** Indikator yang sudah masuk alur usulan (draft → diajukan → putusan), bukan master kosong. */
export function isVerifikatorPkWorkflowItem(row: VerifikatorPkQueueRow): boolean {
  return row.status !== 'empty'
}
