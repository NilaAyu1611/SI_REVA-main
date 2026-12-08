export type SsPlanningCard = {
  rowKey: string
  recordId: number | string
  indikatorStrategisId: number | null
  ssId: number
  unitKerjaId: number | null
  kode: string
  kodeIk: string
  sasaranTitle: string
  indikatorLabel: string
  kinerjaUtama: boolean
  baselineDisplay: string
  targetRenstra: string
  targetPkDisplay: string
  targetPkHint: string
  tableStatusLabel: string
  statusLabel: string
  statusTone: string
  canEdit: boolean
  canSubmit: boolean
  inputOpen: boolean
}

export type SsPlanningGroup = {
  groupKey: string
  ssId: number
  kodeSs: string
  sasaranTitle: string
  indicators: SsPlanningCard[]
}

export function buildSsPlanningGroups(cards: SsPlanningCard[]): SsPlanningGroup[] {
  const bySs = new Map<number, SsPlanningCard[]>()
  for (const card of cards) {
    const ssId = card.ssId > 0 ? card.ssId : 0
    const key = ssId || card.rowKey.charCodeAt(0)
    const list = bySs.get(key) ?? []
    list.push(card)
    bySs.set(key, list)
  }

  const groups: SsPlanningGroup[] = []
  for (const [ssId, indicators] of bySs) {
    const first = indicators[0]
    const sorted = [...indicators].sort((a, b) =>
      a.kodeIk.localeCompare(b.kodeIk, 'id', { numeric: true }),
    )
    groups.push({
      groupKey: `ss-${ssId}`,
      ssId,
      kodeSs: first?.kode ?? '—',
      sasaranTitle: first?.sasaranTitle ?? '—',
      indicators: sorted,
    })
  }

  return groups.sort((a, b) => a.kodeSs.localeCompare(b.kodeSs, 'id', { numeric: true }))
}
