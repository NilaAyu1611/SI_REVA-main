// Utility: print cascading kinerja LAN
// Dipisahkan dari Vue SFC agar Vue macro parser tidak bingung
// dengan template literal HTML yang berisi <style>, </style>, dll.

function cascadeTreeDocumentHtml(ssItems, year) {
  const ssListHtml = ssItems
    ? '<ul class="ss-level">' + ssItems + '</ul>'
    : '<p class="empty-msg">Tidak ada data untuk ditampilkan.</p>'
  return `
<div class="tree-wrapper">
  <div id="cascade-tree">
    <div class="lan-card">
      <div class="badge" style="background:#475569; color:#fff; border:1px solid #64748b; margin-bottom:2px;">INSTANSI</div>
      <div class="lan-title">Lembaga Administrasi Negara (LAN)</div>
      <p style="margin-top:4px;font-size:6pt;color:#cbd5e1;">Tahun ${year}</p>
    </div>
    ${ssListHtml}
  </div>
</div>`
}

const MAX_EXPORT_PX = 16384

function safeExportScale(width, height, desired) {
  const longest = Math.max(width, height, 1)
  if (longest * desired <= MAX_EXPORT_PX) return desired
  return Math.max(1, MAX_EXPORT_PX / longest)
}

/** PNG dari layout cetak (sama dengan Cetak/PDF) — tidak terpotong filter. */
export async function exportCascadingPng(ssItems, year, fileName) {
  const host = document.createElement('div')
  host.setAttribute('data-cascade-png-export', '1')
  host.style.cssText =
    'position:fixed;left:-160000px;top:0;z-index:-1;background:#fff;padding:0;overflow:visible;width:max-content;'
  const styleEl = document.createElement('style')
  styleEl.textContent =
    cascadePrintCss() +
    `
[data-cascade-png-export] { font-size: 7.25pt; }
[data-cascade-png-export] .tree-wrapper { overflow: visible !important; width: max-content !important; padding: 20px !important; }
[data-cascade-png-export] #cascade-tree { width: max-content !important; min-width: max-content !important; }
[data-cascade-png-export] .ss-level,
[data-cascade-png-export] .sp-level,
[data-cascade-png-export] .sk-level {
  display: flex !important;
  flex-direction: row !important;
  flex-wrap: nowrap !important;
  align-items: flex-start !important;
  width: max-content !important;
  padding-top: 24px !important;
  gap: 0 !important;
}
[data-cascade-png-export] .ss-item,
[data-cascade-png-export] .sp-item,
[data-cascade-png-export] .sk-item {
  display: flex !important;
  flex-direction: column !important;
  align-items: center !important;
  width: auto !important;
  padding: 0 8px !important;
}
[data-cascade-png-export] .ss-level::before,
[data-cascade-png-export] .sp-level::before,
[data-cascade-png-export] .sk-level::before,
[data-cascade-png-export] .ss-item::before,
[data-cascade-png-export] .ss-item::after,
[data-cascade-png-export] .sp-item::before,
[data-cascade-png-export] .sp-item::after,
[data-cascade-png-export] .sk-item::before,
[data-cascade-png-export] .sk-item::after,
[data-cascade-png-export] .ss-card::before,
[data-cascade-png-export] .sp-card::before,
[data-cascade-png-export] .sk-card::before {
  display: none !important;
}
[data-cascade-png-export] .ss-card,
[data-cascade-png-export] .sp-card,
[data-cascade-png-export] .sk-card {
  width: auto !important;
  max-width: 320px !important;
  min-width: 210px !important;
  margin-top: 10px !important;
  box-sizing: border-box !important;
}
[data-cascade-png-export] .ss-title,
[data-cascade-png-export] .card-text {
  overflow-wrap: anywhere !important;
  word-break: break-word !important;
}
[data-cascade-png-export] .ss-card {
  min-width: 260px !important;
  max-width: 340px !important;
  padding: 10px 14px !important;
}
[data-cascade-png-export] .ss-title { font-size: 9pt !important; line-height: 1.4 !important; }
[data-cascade-png-export] .badge { font-size: 6pt !important; padding: 2px 6px !important; margin-bottom: 5px !important; }
[data-cascade-png-export] .sp-card { max-width: 300px !important; min-width: 200px !important; }
[data-cascade-png-export] .sk-card { max-width: 300px !important; min-width: 200px !important; }
[data-cascade-png-export] .card-text,
[data-cascade-png-export] .ik-text,
[data-cascade-png-export] .card-pengampu {
  overflow-wrap: anywhere !important;
  word-break: break-word !important;
  line-height: 1.4 !important;
}
[data-cascade-png-export] .ik-row { display: block !important; padding: 4px 0 !important; border-bottom: 1px dashed #d1fae5 !important; }
[data-cascade-png-export] .target-badge { display: block !important; width: fit-content !important; max-width: 100% !important; margin-top: 3px !important; padding: 2px 5px !important; }
[data-cascade-png-export] .card-pengampu { margin-top: 6px !important; padding-top: 5px !important; border-top: 1px solid #e2e8f0 !important; }
[data-cascade-png-export] .ik-label--ip { color: #5b21b6 !important; }
[data-cascade-png-export] .target-badge--ip { background: #ffedd5 !important; color: #9a3412 !important; }
[data-cascade-png-export] .ik-section--sp { border-top-color: #ddd6fe !important; }
`
  host.appendChild(styleEl)
  const body = document.createElement('div')
  body.innerHTML = cascadeTreeDocumentHtml(ssItems, year)
  host.appendChild(body)
  document.body.appendChild(host)

  if (document.fonts?.ready) {
    await document.fonts.ready
  }
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))

  const captureRoot = host.querySelector('.tree-wrapper')
  if (!captureRoot) {
    host.remove()
    return
  }

  const width = captureRoot.scrollWidth
  const height = captureRoot.scrollHeight
  host.style.width = `${width}px`
  const scale = safeExportScale(width, height, 2)
  const fontMul = scale < 0.99 ? Math.min(4.5, 1 / scale) : 1
  if (fontMul > 1.05) {
    host.style.fontSize = `${7.25 * fontMul}pt`
  }

  try {
    const { default: html2canvas } = await import('html2canvas')
    const viewW = Math.max(width + 64, 2400)
    const viewH = Math.max(height + 64, 1200)
    const canvas = await html2canvas(captureRoot, {
      scale,
      width,
      height,
      windowWidth: viewW,
      windowHeight: viewH,
      useCORS: true,
      logging: false,
      backgroundColor: '#ffffff',
      scrollX: 0,
      scrollY: 0,
    })
    const link = document.createElement('a')
    const base = fileName || `cascading-lan-${year}`
    link.download = base.replace(/\.(png|jpg)$/i, '') + '.png'
    link.href = canvas.toDataURL('image/png')
    link.click()
  } finally {
    host.remove()
  }
}

export function printCascading(ssItems, year) {
  const printDate = new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })

  const ssListHtml = ssItems
    ? '<ul class="ss-level">' + ssItems + '</ul>'
    : '<p style="text-align:center;color:#94a3b8;padding:40px;">Tidak ada data untuk ditampilkan.</p>'

  const adjustScriptCode = [
    'function adjustScale() {',
    "  var tree = document.getElementById('cascade-tree');",
    '  if (!tree) return;',
    "  tree.style.transform = 'none';",
    "  tree.style.transformOrigin = 'top center';",
    "  tree.style.marginBottom = '0px';",
    '  if (window.innerWidth <= 768) return;',
    '  var tw = tree.scrollWidth;',
    '  var pw = document.documentElement.clientWidth;',
    '  if (tw > pw) {',
    '    var scale = pw / tw;',
    "    tree.style.transform = 'scale(' + scale + ')';",
    "    tree.style.marginBottom = ((scale - 1) * tree.scrollHeight) + 'px';",
    '  }',
    '}',
    'adjustScale();',
    'setTimeout(adjustScale, 100);',
    "if (document.readyState === 'complete') {",
    '  adjustScale();',
    '} else {',
    "  window.addEventListener('DOMContentLoaded', adjustScale);",
    "  window.addEventListener('load', adjustScale);",
    '}',
    "window.addEventListener('resize', adjustScale);",
    "window.addEventListener('beforeprint', adjustScale);",
    "window.addEventListener('afterprint', adjustScale);",
  ].join('\n')

  const css = cascadePrintCss()

  const bodyHtml = `
<div class="hdr">
  <h1>&#127979; Peta Cascading Kinerja</h1>
  <p>Tahun ${year} &nbsp;&bull;&nbsp; Dicetak: ${printDate}</p>
</div>

<div class="legend">
  <div class="legend-item"><div class="dot ss"></div> Sasaran Strategis (SS)</div>
  <div class="legend-item"><div class="dot sp"></div> Sasaran Program (SP)</div>
  <div class="legend-item"><div class="dot sk"></div> Sasaran Kegiatan (SK)</div>
</div>

${cascadeTreeDocumentHtml(ssItems, year)}

<div class="btn-wrap">
  <button class="btn-print" onclick="window.print()">&#128424; Cetak / Simpan PDF</button>
</div>
  `

  const win = window.open('', '_blank', 'width=1400,height=900')
  if (!win) {
    alert('Popup diblokir browser. Mohon izinkan popup untuk halaman ini.')
    return
  }

  win.document.open()
  win.document.write('<!DOCTYPE html><html lang="id"><head>')
  win.document.write('<meta charset="UTF-8">')
  win.document.write('<title>Peta Cascading Kinerja \u2014 ' + year + '</title>')
  const styleEl = win.document.createElement('style')
  styleEl.textContent = css
  win.document.head.appendChild(styleEl)
  win.document.write('</head><body>')
  win.document.write(bodyHtml)
  win.document.write('</body></html>')
  win.document.close()

  const sc = win.document.createElement('script')
  sc.textContent = adjustScriptCode
  win.document.body.appendChild(sc)
}

function cascadePrintCss() {
  return `
  @page { size: A3 landscape; margin: 8mm; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: 'Segoe UI', Arial, sans-serif;
    background: #fff; color: #1e293b; font-size: 6.5pt;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  .hdr {
    background: linear-gradient(135deg,#1e3a8a,#2563eb);
    color:#fff; text-align:center; padding:8px 16px; border-radius:8px; margin-bottom:10px;
  }
  .hdr h1 { font-size:12pt; font-weight:900; letter-spacing:1px; text-transform:uppercase; }
  .hdr p  { font-size:7pt; color:#bfdbfe; margin-top:2px; }
  .legend { display:flex; gap:14px; justify-content:center; margin-bottom:10px; }
  .legend-item { display:flex; align-items:center; gap:4px; font-size:6pt; font-weight:700; }
  .dot { width:9px; height:9px; border-radius:2px; }
  .dot.ss { background:#1e3a8a; }
  .dot.sp { background:#d97706; }
  .dot.sk { background:#059669; }
  .badge {
    display:inline-block; font-size:5pt; font-weight:900; padding:1px 4px;
    border-radius:3px; margin-bottom:3px; letter-spacing:.3px; text-transform:uppercase;
  }
  .ss-badge { background:#fef3c7; color:#92400e; border:1px solid #fcd34d; }
  .sp-badge { background:#ffedd5; color:#9a3412; border:1px solid #fdba74; }
  .sk-badge { background:#d1fae5; color:#065f46; border:1px solid #6ee7b7; }
  .lan-card {
    background: linear-gradient(135deg, #1e293b, #0f172a);
    color: #fff; border-radius: 8px; padding: 10px 18px;
    min-width: 220px; text-align: center;
    border-bottom: 4px solid #3b82f6;
    box-shadow: 0 4px 10px rgba(15, 23, 42, 0.15);
    position: relative; z-index: 10;
  }
  .lan-title { font-size: 9pt; font-weight: 900; letter-spacing: 0.5px; }
  .ss-level {
    display: flex; list-style: none;
    padding-top: 24px; position: relative; gap: 0;
  }
  .ss-level::before {
    content: ''; position: absolute;
    top: 0; left: 50%; transform: translateX(-50%);
    width: 0; height: 24px; border-left: 1.5px solid #1e3a8a;
  }
  .ss-item {
    display: flex; flex-direction: column;
    align-items: center; position: relative; padding: 0 12px;
  }
  .ss-item::before {
    content: ''; position: absolute;
    top: 0; right: 50%; width: 50%; height: 0;
    border-top: 1.5px solid #1e3a8a;
  }
  .ss-item::after {
    content: ''; position: absolute;
    top: 0; left: 50%; width: 50%; height: 0;
    border-top: 1.5px solid #1e3a8a;
  }
  .ss-item:only-child::before, .ss-item:only-child::after { display: none; }
  .ss-item:first-child::before { display: none; }
  .ss-item:last-child::after { display: none; }
  .ss-card {
    margin-top: 24px; position: relative;
    background:linear-gradient(135deg,#1e3a8a,#1d4ed8);
    color:#fff; border-radius:8px; padding:10px 14px;
    min-width:260px; max-width:340px;
    box-sizing:border-box; overflow:hidden;
    border-left:4px solid #fbbf24;
    box-shadow:0 3px 10px rgba(30,58,138,.25);
  }
  .ss-card::before {
    content: ''; position: absolute;
    top: -24px; left: 50%; transform: translateX(-50%);
    width: 0; height: 24px; border-left: 1.5px solid #1e3a8a;
  }
  .ss-title { font-size:9pt; font-weight:800; line-height:1.4; margin-bottom:4px; overflow-wrap:anywhere; word-break:break-word; }
  .ss-sub   { font-size:6pt; color:#bfdbfe; }
  .ss-stats { display:flex; gap:8px; margin-top:5px; }
  .sp-card {
    background:#fff; border:1.5px solid #d97706; border-radius:7px;
    padding:8px 10px; min-width:180px; max-width:280px;
    box-sizing:border-box; overflow:hidden;
    box-shadow:0 2px 6px rgba(124,58,237,.1);
  }
  .card-text     { font-size:6.5pt; font-weight:700; line-height:1.45; color:#1e293b; margin-bottom:4px; overflow-wrap:anywhere; word-break:break-word; }
  .card-pengampu { font-size:5.25pt; color:#64748b; margin-top:6px; padding-top:5px; border-top:1px solid #e2e8f0; line-height:1.35; overflow-wrap:anywhere; word-break:break-word; }
  .card-stats    { display:flex; gap:5px; margin-top:5px; padding-top:4px; border-top:1px solid #e2e8f0; flex-wrap:wrap; }
  .stat          { font-size:5pt; color:#475569; }
  .stat.green    { color:#059669; font-weight:700; }
  .stat.light    { color:#bfdbfe; }
  .sk-card {
    background:#fff; border:1.5px solid #059669; border-radius:6px;
    padding:8px 10px; min-width:180px; max-width:280px;
    box-sizing:border-box; overflow:hidden;
    box-shadow:0 1px 4px rgba(5,150,105,.09);
  }
  .ik-section   { margin-top:5px; padding-top:4px; border-top:1px dashed #a7f3d0; }
  .ik-row       { display:block; padding:3px 0; border-bottom:1px dashed #d1fae5; }
  .ik-row:last-child { border-bottom:none; }
  .ik-label     { display:block; font-size:5pt; font-weight:900; color:#065f46; margin-bottom:1px; }
  .ik-label--ip { color:#5b21b6; }
  .target-badge--ip { background:#ffedd5; color:#9a3412; }
  .ik-section--sp { border-top-color:#ddd6fe; }
  .ik-text      { display:block; font-size:5.25pt; color:#374151; line-height:1.35; overflow-wrap:anywhere; word-break:break-word; }
  .target-row   { margin-top:2px; }
  .target-badge { display:inline-block; max-width:100%; font-size:5pt; font-weight:700; color:#065f46; background:#d1fae5; border-radius:3px; padding:2px 4px; line-height:1.3; overflow-wrap:anywhere; word-break:break-word; }
  .card-pengampu__label { font-weight:700; color:#475569; }
  .ik-hr        { border:none; border-top:1px dashed #d1fae5; margin:2px 0; }
  .ik-empty     { font-size:5pt; color:#94a3b8; font-style:italic; }
  .sp-level {
    display: flex; list-style: none;
    padding-top: 24px; position: relative; gap: 0;
  }
  .sp-level::before {
    content: ''; position: absolute;
    top: 0; left: 50%; transform: translateX(-50%);
    width: 0; height: 24px; border-left: 1.5px solid #d97706;
  }
  .sp-item {
    display: flex; flex-direction: column;
    align-items: center; position: relative; padding: 0 8px;
  }
  .sp-item::before {
    content: ''; position: absolute;
    top: 0; right: 50%; width: 50%; height: 0;
    border-top: 1.5px solid #d97706;
  }
  .sp-item::after {
    content: ''; position: absolute;
    top: 0; left: 50%; width: 50%; height: 0;
    border-top: 1.5px solid #d97706;
  }
  .sp-item:only-child::before, .sp-item:only-child::after { display: none; }
  .sp-item:first-child::before { display: none; }
  .sp-item:last-child::after { display: none; }
  .sp-card { margin-top: 24px; position: relative; }
  .sp-card::before {
    content: ''; position: absolute;
    top: -24px; left: 50%; transform: translateX(-50%);
    width: 0; height: 24px; border-left: 1.5px solid #d97706;
  }
  .sk-level {
    display: flex; list-style: none;
    padding-top: 18px; position: relative; gap: 0; margin-top: 0;
  }
  .sk-level::before {
    content: ''; position: absolute;
    top: 0; left: 50%; transform: translateX(-50%);
    width: 0; height: 18px; border-left: 1.5px solid #059669;
  }
  .sk-item {
    display: flex; flex-direction: column;
    align-items: center; position: relative; padding: 0 6px;
  }
  .sk-item::before {
    content: ''; position: absolute;
    top: 0; right: 50%; width: 50%; height: 0;
    border-top: 1.5px solid #059669;
  }
  .sk-item::after {
    content: ''; position: absolute;
    top: 0; left: 50%; width: 50%; height: 0;
    border-top: 1.5px solid #059669;
  }
  .sk-item:only-child::before, .sk-item:only-child::after { display: none; }
  .sk-item:first-child::before { display: none; }
  .sk-item:last-child::after { display: none; }
  .sk-card { margin-top: 18px; position: relative; }
  .sk-card::before {
    content: ''; position: absolute;
    top: -18px; left: 50%; transform: translateX(-50%);
    width: 0; height: 18px; border-left: 1.5px solid #059669;
  }
  .empty-msg { color:#94a3b8; font-style:italic; font-size:6pt; margin-top:8px; }
  .btn-wrap { text-align:center; margin-top:20px; padding-bottom:12px; }
  .btn-print {
    padding:8px 24px; background:#1e3a8a; color:#fff; border:none;
    border-radius:7px; font-weight:700; font-size:9pt; cursor:pointer;
  }
  .tree-wrapper { overflow-x: auto; padding: 20px; margin-bottom: 20px; }
  #cascade-tree {
    min-width: max-content; margin: 0 auto;
    display: flex; flex-direction: column; align-items: center;
  }
  @media print {
    .btn-wrap { display:none; }
    body { background:white; }
    .tree-wrapper { overflow-x: visible; padding: 0; }
    #cascade-tree { min-width: max-content; display: flex; flex-direction: column; align-items: center; }
  }
  @media screen and (max-width: 768px), print and (max-width: 768px) {
    body { font-size: 8pt !important; padding: 10px !important; }
    .tree-wrapper { padding: 10px 0 !important; overflow-x: visible !important; }
    #cascade-tree { min-width: 100% !important; width: 100% !important; transform: none !important; margin-bottom: 0 !important; }
    .ss-level, .sp-level, .sk-level {
      display: flex !important; flex-direction: column !important;
      align-items: center !important; padding-top: 20px !important;
      gap: 20px !important; width: 100% !important;
    }
    .ss-item, .sp-item, .sk-item {
      display: flex !important; flex-direction: column !important;
      align-items: center !important; width: 100% !important; padding: 0 !important;
    }
    .ss-item::before, .ss-item::after,
    .sp-item::before, .sp-item::after,
    .sk-item::before, .sk-item::after { display: none !important; }
    .lan-card, .ss-card, .sp-card, .sk-card {
      position: relative !important; z-index: 5 !important;
      margin-top: 0 !important; width: 95% !important;
      max-width: 340px !important; min-width: auto !important;
    }
    .ss-card::before, .sp-card::before, .sk-card::before { display: none !important; }
    .sp-level { margin-top: 10px !important; }
    .sk-level { margin-top: 10px !important; }
  }
  `
}
