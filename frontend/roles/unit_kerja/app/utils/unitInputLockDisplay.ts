/** Tampilan status kunci input (verifikator) untuk pengguna unit. */

export type UnitInputLockLevel = 'open' | 'global' | 'unit' | 'indikator'

export type UnitInputLockContext = 'rencana-aksi' | 'pk-usulan' | 'generic'

export function resolveUnitInputLockLevel(options: {
  globalOpen: boolean
  unitOpen: boolean
  indikatorOpen: boolean
}): UnitInputLockLevel {
  if (!options.globalOpen) return 'global'
  if (!options.unitOpen) return 'unit'
  if (!options.indikatorOpen) return 'indikator'
  return 'open'
}

/** Tooltip singkat untuk ikon kunci (tampilan unit). */
export function unitInputLockSimpleTooltip(level: UnitInputLockLevel): string {
  return level === 'open' ? 'Input dibuka' : 'Input ditutup'
}

export function unitInputLockChipLabel(level: UnitInputLockLevel): string {
  switch (level) {
    case 'global':
      return 'Pengisian ditutup'
    case 'unit':
      return 'Unit dikunci'
    case 'indikator':
      return 'Indikator dikunci'
    default:
      return 'Input dibuka'
  }
}

/** Label ringkas untuk kolom tabel unit. */
export function unitInputLockTableLabel(level: UnitInputLockLevel): string {
  switch (level) {
    case 'global':
      return 'Tutup (semua unit)'
    case 'unit':
      return 'Unit dikunci'
    case 'indikator':
      return 'Dikunci'
    default:
      return 'Dibuka'
  }
}

/** Ringkasan satu sasaran/accordion dari level tiap indikator. */
export function resolveGroupInputLockLevel(levels: UnitInputLockLevel[]): UnitInputLockLevel {
  if (!levels.length) return 'open'
  if (levels.every((l) => l === 'open')) return 'open'
  if (levels.some((l) => l === 'global')) return 'global'
  if (levels.some((l) => l === 'unit')) return 'unit'
  return 'indikator'
}

export function skGroupInputLockSummary(levels: UnitInputLockLevel[]): string | null {
  if (!levels.length) return null
  if (levels.every((l) => l === 'open')) return 'Input dibuka'
  if (levels.every((l) => l === 'global')) return 'Semua unit dikunci'
  if (levels.every((l) => l === 'unit' || l === 'global')) return 'Unit dikunci'
  const locked = levels.filter((l) => l !== 'open')
  if (locked.length === levels.length) return 'Semua indikator dikunci'
  return 'Sebagian dikunci'
}

export function unitInputLockBannerMessage(
  level: Exclude<UnitInputLockLevel, 'open'>,
  context: UnitInputLockContext = 'generic',
): string {
  const subject =
    context === 'rencana-aksi'
      ? 'rencana aksi'
      : context === 'pk-usulan'
        ? 'usulan target PK'
        : 'pengisian data'

  switch (level) {
    case 'global':
      return `Pengisian ${subject} ditutup untuk seluruh unit (perintah verifikator atau batas waktu pengisian). Hubungi verifikator.`
    case 'unit':
      return `Pengisian ${subject} ditutup untuk unit Anda. Hubungi verifikator untuk membuka.`
    case 'indikator':
      return `Input ditutup untuk indikator ini. Aktivitas tidak dapat diubah sampai verifikator membuka.`
    default:
      return ''
  }
}

export function unitInputLockIndikatorHint(
  level: UnitInputLockLevel,
  context: UnitInputLockContext = 'rencana-aksi',
): string {
  if (level === 'open') return ''
  if (level === 'global') {
    return unitInputLockBannerMessage('global', context)
  }
  if (level === 'unit') {
    return unitInputLockBannerMessage('unit', context)
  }
  return unitInputLockBannerMessage('indikator', context)
}