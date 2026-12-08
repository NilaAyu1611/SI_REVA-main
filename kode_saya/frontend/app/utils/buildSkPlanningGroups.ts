export type SkPlanningCard = {
  rowKey: string
  recordId: number | string
  indikatorKinerjaId: number | null
  skId: number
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

export type SkPlanningGroup = {
  groupKey: string
  skId: number
  kodeSk: string
  sasaranTitle: string
  indicators: SkPlanningCard[]
}

export function buildSkPlanningGroups(cards: SkPlanningCard[]): SkPlanningGroup[] {
  const bySk = new Map<number, SkPlanningCard[]>()
  for (const card of cards) {
    const skId = card.skId > 0 ? card.skId : 0
    const key = skId || card.rowKey.charCodeAt(0)
    const list = bySk.get(key) ?? []
    list.push(card)
    bySk.set(key, list)
  }

  const groups: SkPlanningGroup[] = []
  for (const [skId, indicators] of bySk) {
    const first = indicators[0]
    const sorted = [...indicators].sort((a, b) =>
      a.kodeIk.localeCompare(b.kodeIk, 'id', { numeric: true }),
    )
    groups.push({
      groupKey: `sk-${skId}`,
      skId,
      kodeSk: first?.kode ?? '—',
      sasaranTitle: first?.sasaranTitle ?? '—',
      indicators: sorted,
    })
  }

  return groups.sort((a, b) => a.kodeSk.localeCompare(b.kodeSk, 'id', { numeric: true }))
}
