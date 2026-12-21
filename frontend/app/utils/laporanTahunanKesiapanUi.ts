export type LaporanTahunanKesiapanUi = {
  headline: string
  lead: string
  rows: Array<{ label: string; value: string; ok: boolean }>
  statusTitle: string
  statusDetail: string
  tone: 'ok' | 'warn'
}

export function buildLaporanTahunanKesiapanUi(opts: {
  pkDisetujui: number
  pemantauanTw4Disetujui: number
  canSubmitTahunan: boolean
  tahun?: number
}): LaporanTahunanKesiapanUi {
  const pk = Math.max(0, opts.pkDisetujui)
  const cap = Math.max(0, opts.pemantauanTw4Disetujui)
  const tahunTeks =
    opts.tahun != null && opts.tahun > 0 ? String(opts.tahun) : 'berjalan'

  const rows = [
    {
      label: 'Target kinerja',
      value: pk > 0 ? `${pk} indikator diverifikasi` : 'Belum ada data',
      ok: pk > 0,
    },
    {
      label: 'Capaian triwulan IV',
      value: cap > 0 ? `${cap} indikator diverifikasi` : 'Belum ada data',
      ok: cap > 0,
    },
  ]

  const headline = 'Persyaratan penyusunan laporan'

  if (opts.canSubmitTahunan) {
    return {
      headline,
      lead: `Tahun ${tahunTeks}: kedua persyaratan data sudah terpenuhi.`,
      rows,
      statusTitle: 'Data lengkap',
      statusDetail:
        'Lengkapi isi laporan, lalu simpan laporan.',
      tone: 'ok',
    }
  }

  if (!pk && !cap) {
    return {
      headline,
      lead: `Tahun ${tahunTeks}: laporan belum dapat disusun karena data sumber belum lengkap.`,
      rows,
      statusTitle: 'Menunggu data sumber',
      statusDetail:
        'Verifikasi target kinerja (perencanaan) dan capaian triwulan IV (pemantauan) terlebih dahulu.',
      tone: 'warn',
    }
  }

  if (!pk) {
    return {
      headline,
      lead: `Tahun ${tahunTeks}: capaian triwulan IV sudah ada; target kinerja belum lengkap.`,
      rows,
      statusTitle: 'Menunggu target kinerja',
      statusDetail: 'Selesaikan verifikasi perencanaan kinerja untuk tahun ini.',
      tone: 'warn',
    }
  }

  return {
    headline,
    lead: `Tahun ${tahunTeks}: target kinerja sudah ada; capaian triwulan IV belum lengkap.`,
    rows,
    statusTitle: 'Menunggu capaian triwulan IV',
    statusDetail: 'Selesaikan verifikasi pemantauan kinerja triwulan IV.',
    tone: 'warn',
  }
}

/** Pesan ringkas (notifikasi / validasi). */
export function buildLaporanTahunanStatusMessage(opts: {
  pkDisetujui: number
  pemantauanTw4Disetujui: number
  canSubmitTahunan: boolean
  tahun?: number
}): string {
  const ui = buildLaporanTahunanKesiapanUi({
    pkDisetujui: opts.pkDisetujui,
    pemantauanTw4Disetujui: opts.pemantauanTw4Disetujui,
    canSubmitTahunan: opts.canSubmitTahunan,
    tahun: opts.tahun,
  })
  return `${ui.statusTitle}. ${ui.statusDetail}`
}