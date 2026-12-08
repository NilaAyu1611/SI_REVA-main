const STYLE_ID = 'laporan-triwulan-print-styles'
const BODY_CLASS = 'laporan-triwulan-print-job'
const DOC_ID = 'laporan-triwulan-document'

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

  body.${BODY_CLASS} #${DOC_ID},
  body.${BODY_CLASS} #${DOC_ID} * {
    visibility: visible;
  }

  body.${BODY_CLASS} #${DOC_ID} {
    position: absolute;
    left: 0;
    top: 0;
    width: 100%;
    margin: 0;
    padding: 0;
    box-shadow: none !important;
    background: #fff !important;
  }

  body.${BODY_CLASS} #${DOC_ID} .laporan-doc-root {
    max-width: none;
    margin: 0;
    box-shadow: none;
  }

  body.${BODY_CLASS} #${DOC_ID} .doc-page {
    padding: 0;
  }

  body.${BODY_CLASS} #${DOC_ID} .doc-table thead th {
    background: #f1f5f9 !important;
  }

  body.${BODY_CLASS} #${DOC_ID} .doc-capaian-detail article {
    break-inside: avoid-page;
    page-break-inside: avoid;
    border-radius: 0 !important;
    box-shadow: none !important;
  }
}
`

function ensurePrintStyles(): void {
  if (typeof document === 'undefined') return
  if (document.getElementById(STYLE_ID)) return
  const el = document.createElement('style')
  el.id = STYLE_ID
  el.textContent = PRINT_CSS
  document.head.appendChild(el)
}

export function printLaporanTriwulanDocument(): void {
  if (typeof window === 'undefined') return
  const root = document.getElementById(DOC_ID)
  if (!root) throw new Error('Dokumen laporan triwulan tidak ditemukan.')

  ensurePrintStyles()
  document.body.classList.add(BODY_CLASS)

  const cleanup = () => {
    document.body.classList.remove(BODY_CLASS)
    window.removeEventListener('afterprint', cleanup)
  }
  window.addEventListener('afterprint', cleanup)
  window.setTimeout(() => window.print(), 50)
}

export async function downloadLaporanTriwulanPdf(
  _root: HTMLElement,
  _filename: string,
): Promise<void> {
  printLaporanTriwulanDocument()
}