export type RemovePlanningConfirmCopy = {
  title: string
  message: string
  hint: string
}

type PlanningCardLike = {
  indikatorKinerjaId?: number | null
  indikatorProgramId?: number | null
  indikatorStrategisId?: number | null
  kodeIkIsPreview?: boolean
}

export function isRenstraLinkedPlanningCard(card: PlanningCardLike): boolean {
  if (card.kodeIkIsPreview) return false
  const ids = [card.indikatorKinerjaId, card.indikatorProgramId, card.indikatorStrategisId]
  return ids.some((id) => id != null && Number(id) > 0)
}

export function copyForRemoveFromPlanningList(opts: {
  indikatorLabel: string
  tahun: number
  fromRenstraMaster: boolean
}): RemovePlanningConfirmCopy {
  const label = opts.indikatorLabel.trim() || 'indikator ini'
  const y = opts.tahun
  if (opts.fromRenstraMaster) {
    return {
      title: 'Hapus dari daftar perencanaan?',
      message: `Usulan Target PK tahun ${y} untuk «${label}» akan dihapus dari daftar unit Anda.`,
      hint: 'Indikator di master Renstra tidak ikut terhapus. Anda bisa menambahkannya lagi dari menu Tambah indikator.',
    }
  }
  return {
    title: 'Hapus usulan dari daftar?',
    message: `Usulan indikator «${label}» tahun ${y} akan dihapus dari perencanaan unit.`,
    hint: 'Indikator ini belum ada di master (belum disetujui verifikator).',
  }
}