const STYLE_ID = 'laporan-tahunan-print-styles'
const BODY_CLASS = 'laporan-tahunan-print-job'

const PRINT_CSS = `
@media print {
  @page {
    size: A4 portrait;
    margin: 18mm 16mm 20mm 16mm;
  }

  html,
  body {
    height: auto !important;
    overflow: visible !important;
    background: #fff !important;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  body.${BODY_CLASS} * {
    visibility: hidden;
  }

  body.${BODY_CLASS} #laporan-tahunan-document,
  body.${BODY_CLASS} #laporan-tahunan-document * {
    visibility: visible;
  }

  body.${BODY_CLASS} #laporan-tahunan-document {
    position: absolute;
    left: 0;
    top: 0;
    width: 100%;
    margin: 0;
    padding: 0;
    box-shadow: none !important;
    background: #fff !important;
  }

  body.${BODY_CLASS} #laporan-tahunan-document .laporan-doc-root {
    max-width: none;
    margin: 0;
    box-shadow: none;
  }

  body.${BODY_CLASS} #laporan-tahunan-document .doc-page {
    padding: 0;
  }

  body.${BODY_CLASS} #laporan-tahunan-document .doc-caption,
  body.${BODY_CLASS} #laporan-tahunan-document .doc-caption strong {
    color: #334155 !important;
  }

  body.${BODY_CLASS} #laporan-tahunan-document .doc-table thead th {
    background: #f1f5f9 !important;
  }

  body.${BODY_CLASS} #laporan-tahunan-document .doc-capaian-detail .text-slate-400,
  body.${BODY_CLASS} #laporan-tahunan-document .doc-capaian-detail .text-slate-500 {
    color: #475569 !important;
  }

  body.${BODY_CLASS} #laporan-tahunan-document .doc-capaian-detail a {
    color: #1e40af !important;
    text-decoration: underline;
  }

  body.${BODY_CLASS} #laporan-tahunan-document .doc-capaian-detail article {
    break-inside: avoid-page;
    page-break-inside: avoid;
    border-radius: 0 !important;
    border-left: none !important;
    border-right: none !important;
    border-top: none !important;
    box-shadow: none !important;
  }

  body.${BODY_CLASS} #laporan-tahunan-document .doc-capaian-detail table {
    break-inside: auto;
    font-size: 9pt;
  }

  body.${BODY_CLASS} #laporan-tahunan-document .doc-capaian-detail tr {
    break-inside: avoid;
    page-break-inside: avoid;
  }

  body.${BODY_CLASS} #laporan-tahunan-document .doc-capaian-detail > p.text-xs {
    display: none !important;
  }
}
`

function ensurePrintStyles(): void {
  if (typeof document === 'undefined') return
  if (document.getElementById(STYLE_ID)) return
  const el = document.createElement('style')
  el.id = STYLE_ID
  el.setAttribute('type', 'text/css')
  el.textContent = PRINT_CSS
  document.head.appendChild(el)
}

/**
 * Cetak dokumen laporan tahunan lewat mesin cetak browser (teks & tabel asli, alur halaman CSS).
 * Untuk unduh PDF: di dialog cetak pilih "Simpan sebagai PDF" / Microsoft Print to PDF.
 */
export function printLaporanTahunanDocument(): void {
  if (typeof window === 'undefined') return
  const root = document.getElementById('laporan-tahunan-document')
  if (!root) {
    throw new Error('Dokumen laporan tidak ditemukan di halaman.')
  }

  ensurePrintStyles()
  document.body.classList.add(BODY_CLASS)

  const cleanup = () => {
    document.body.classList.remove(BODY_CLASS)
    window.removeEventListener('afterprint', cleanup)
  }
  window.addEventListener('afterprint', cleanup)

  window.setTimeout(() => {
    window.print()
  }, 50)
}

export function showLaporanTahunanPdfHint(): void {
  if (typeof window === 'undefined') return
  window.alert(
    'Dialog cetak akan terbuka.\n\n' +
      'Pilih printer "Simpan sebagai PDF" atau "Microsoft Print to PDF".\n\n' +
      'Isi laporan (ringkasan, BAB I–IV, tabel, narasi) dicetak sebagai dokumen asli—bukan tangkapan layar.',
  )
}

/** Alias unduh: memakai cetak vektor browser, bukan html2canvas. */
export async function downloadLaporanTahunanPdf(
  _root: HTMLElement,
  _filename: string,
  options?: { showHint?: boolean },
): Promise<void> {
  if (options?.showHint !== false) {
    showLaporanTahunanPdfHint()
  }
  printLaporanTahunanDocument()
}