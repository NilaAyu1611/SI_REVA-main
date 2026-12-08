/** Badge baseline perencanaan — gunakan === null, bukan falsy (0 adalah nilai sah). */
export type PlanningBaselineBadge =
  | 'belum_diisi'
  | 'terisi_berdokumen'
  | 'terisi_tanpa_dokumen'

export function planningBaselineBadge(
  nilai: number | null | undefined,
  referensiUrl: string | null | undefined,
): PlanningBaselineBadge {
  if (nilai === null || nilai === undefined) return 'belum_diisi'
  const url = String(referensiUrl ?? '').trim()
  if (!url) return 'terisi_tanpa_dokumen'
  return /^https:\/\//i.test(url) ? 'terisi_berdokumen' : 'terisi_tanpa_dokumen'
}

export function planningBaselineBadgeLabel(badge: PlanningBaselineBadge): string {
  switch (badge) {
    case 'belum_diisi':
      return 'Belum diisi'
    case 'terisi_berdokumen':
      return 'Terisi · berdokumen'
    case 'terisi_tanpa_dokumen':
      return 'Terisi · tanpa dokumen'
  }
}

export function planningCalcBlockedText(nilai: number | null | undefined): string | null {
  if (nilai === null || nilai === undefined) return 'belum dapat dihitung'
  return null
}