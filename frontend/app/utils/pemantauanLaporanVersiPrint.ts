const STYLE_ID = 'pemantauan-versi-print-styles'
const BODY_CLASS = 'pemantauan-versi-print-job'
const DOC_ID = 'pemantauan-versi-document'
const PRINT_ROOT_ID = 'pemantauan-versi-print-root'

const PRINT_CSS = `
#${PRINT_ROOT_ID} { display: none; }
@media print {
  @page { size: A4 portrait; margin: 14mm 12mm; }
  html, body {
    height: auto !important; overflow: visible !important; background: #fff !important;
    -webkit-print-color-adjust: exact; print-color-adjust: exact;
  }
  body.${BODY_CLASS} > :not(#${PRINT_ROOT_ID}) { display: none !important; }
  body.${BODY_CLASS} > #${PRINT_ROOT_ID} {
    display: block !important; position: static !important; width: 100%;
  }
  #${PRINT_ROOT_ID} .pv-doc { margin: 0; padding: 0; }
  #${PRINT_ROOT_ID} .pv-doc__block {
    break-inside: auto !important; page-break-inside: auto !important;
  }
}
`

export function printPemantauanVersiDocument(): void {
  if (!import.meta.client) return
  const source = document.getElementById(DOC_ID)
  if (!source) throw new Error('Dokumen pengajuan tidak ditemukan.')
  if (document.getElementById(PRINT_ROOT_ID)) throw new Error('Proses cetak masih berlangsung.')
  let el = document.getElementById(STYLE_ID)
  if (!el) {
    el = document.createElement('style')
    el.id = STYLE_ID
    document.head.appendChild(el)
  }
  el.textContent = PRINT_CSS
  const printRoot = document.createElement('div')
  printRoot.id = PRINT_ROOT_ID
  const clone = source.cloneNode(true) as HTMLElement
  clone.removeAttribute('id')
  printRoot.appendChild(clone)
  document.body.appendChild(printRoot)
  document.body.classList.add(BODY_CLASS)
  const cleanup = () => {
    document.body.classList.remove(BODY_CLASS)
    printRoot.remove()
    window.removeEventListener('afterprint', cleanup)
  }
  window.addEventListener('afterprint', cleanup)
  try {
    window.print()
  } catch (error) {
    cleanup()
    throw error
  }
}

export const PEMANTAUAN_VERSI_DOC_ID = DOC_ID