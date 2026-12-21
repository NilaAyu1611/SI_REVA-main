/**
 * Rumus capaian terhadap target — satu sumber untuk pemantauan, verifikator, dan dashboard.
 * Selaras backend {@code CapaianPct} & {@code computeCapaianPct} di kinerjaIntegrationStore.
 */
export function computeCapaianPctIntegrated(
  target: number | null | undefined,
  realisasi: number | null | undefined,
): number | null {
  const t = Number(target)
  const r = Number(realisasi)
  if (!Number.isFinite(t) || t <= 0 || !Number.isFinite(r)) return null
  return Math.round((r / t) * 1000) / 10
}

/** Status distribusi dashboard: PK TW IV · ≥100% tercapai · boleh &gt;100%. */
export function isCapaianPkTercapai(capaianPkPct: number): boolean {
  return Number.isFinite(capaianPkPct) && capaianPkPct >= 100
}