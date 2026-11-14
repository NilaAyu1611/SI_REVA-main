import type { LaporanTriwulan } from '@/utils/kinerjaIntegrationStore'
import { PEMANTAUAN_TW_ORDER } from '@/utils/unitPemantauanTriwulan'
import type { VerifikatorLaporanRow } from '@/utils/verifikatorLaporanRows'

export type VerifikatorPemantauanTwCell = {
  tw: LaporanTriwulan
  row: VerifikatorLaporanRow | null
}

export type VerifikatorPemantauanIndicatorLine = {
  lineKey: string
  recordId: number | string
  kodeIk: string
  indikatorLabel: string
  targetRenstraDisplay: string
  targetPkDisplay: string
  twCells: VerifikatorPemantauanTwCell[]
  menungguCount: number
}

export type VerifikatorPemantauanSasaranSection = {
  sectionKey: string
  sasaranKode: string
  sasaranTitle: string
  indicators: VerifikatorPemantauanIndicatorLine[]
}

/** Satu baris per indikator (TW 1–4 sebagai sel status), seperti rekapan unit. */
export function buildPemantauanKegiatanRekapSections(
  rows: VerifikatorLaporanRow[],
): VerifikatorPemantauanSasaranSection[] {
  const bySasaran = new Map<string, VerifikatorPemantauanSasaranSection>()

  for (const row of rows) {
    const sKey = `${row.sasaranKode}::${row.sasaranTitle}`
    let section = bySasaran.get(sKey)
    if (!section) {
      section = {
        sectionKey: sKey,
        sasaranKode: row.sasaranKode,
        sasaranTitle: row.sasaranTitle,
        indicators: [],
      }
      bySasaran.set(sKey, section)
    }

    const lineKey = String(row.recordId)
    let line = section.indicators.find((i) => i.lineKey === lineKey)
    if (!line) {
      line = {
        lineKey,
        recordId: row.recordId,
        kodeIk: row.kodeIk,
        indikatorLabel: row.indikatorLabel,
        targetRenstraDisplay: row.targetRenstraDisplay ?? '—',
        targetPkDisplay: row.targetDisplay,
        twCells: PEMANTAUAN_TW_ORDER.map((tw) => ({ tw, row: null })),
        menungguCount: 0,
      }
      section.indicators.push(line)
    }

    const idx = PEMANTAUAN_TW_ORDER.indexOf(row.triwulan)
    if (idx >= 0) {
      line.twCells[idx] = { tw: row.triwulan, row }
      if (row.status === 'menunggu') line.menungguCount++
    }
  }

  const sections = [...bySasaran.values()]
  for (const s of sections) {
    s.indicators.sort((a, b) => a.kodeIk.localeCompare(b.kodeIk, 'id'))
  }
  return sections.sort((a, b) => a.sasaranKode.localeCompare(b.sasaranKode, 'id'))
}