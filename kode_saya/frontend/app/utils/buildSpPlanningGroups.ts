export type SpPlanningCard = {
  rowKey: string
  recordId: number | string
  indikatorProgramId: number | null
  spId: number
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

export type SpPlanningGroup = {
  groupKey: string
  spId: number
  kodeSp: string
  sasaranTitle: string
  indicators: SpPlanningCard[]
}

export function buildSpPlanningGroups(cards: SpPlanningCard[]): SpPlanningGroup[] {
  const bySp = new Map<number, SpPlanningCard[]>()
  for (const card of cards) {
    const spId = card.spId > 0 ? card.spId : 0
    const key = spId || card.rowKey.charCodeAt(0)
    const list = bySp.get(key) ?? []
    list.push(card)
    bySp.set(key, list)
  }

  const groups: SpPlanningGroup[] = []
  for (const [spId, indicators] of bySp) {
    const first = indicators[0]
    const sorted = [...indicators].sort((a, b) =>
      a.kodeIk.localeCompare(b.kodeIk, 'id', { numeric: true }),
    )
    groups.push({
      groupKey: `sp-${spId}`,
      spId,
      kodeSp: first?.kode ?? '—',
      sasaranTitle: first?.sasaranTitle ?? '—',
      indicators: sorted,
    })
  }

  return groups.sort((a, b) => a.kodeSp.localeCompare(b.kodeSp, 'id', { numeric: true }))
}
