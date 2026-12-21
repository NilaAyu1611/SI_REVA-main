const MAX_CANVAS_PX = 16_384

function safePixelRatio(width: number, height: number, desired: number): number {
  const longest = Math.max(width, height, 1)
  if (longest * desired <= MAX_CANVAS_PX) return desired
  return Math.max(0.2, MAX_CANVAS_PX / longest)
}

/** Resolusi export: pohon sempit (filter satker) = lebih tajam. */
export function chooseExportPixelRatio(width: number, height: number): number {
  const longest = Math.max(width, height, 1)
  if (longest <= 3_500) return 3
  if (longest <= 7_500) return 2.5
  if (longest <= 12_000) return 2
  return 1.75
}

function fontScaleForRaster(pixelRatio: number): number {
  if (pixelRatio >= 0.95) return 1
  return Math.min(4.5, 1 / pixelRatio)
}

/** Skala pohon cascading agar muat lebar (gaya Japati). */
export function computeCascadeTreeFitScale(
  tree: HTMLElement,
  viewport: HTMLElement,
  paddingPx = 24,
): { scale: number; naturalWidth: number; naturalHeight: number; fittedHeight: number } {
  const naturalWidth = tree.scrollWidth
  const naturalHeight = tree.scrollHeight
  const availW = Math.max(120, viewport.clientWidth - paddingPx)
  const availH = Math.max(160, viewport.clientHeight - paddingPx)
  if (!naturalWidth || !naturalHeight) {
    return { scale: 1, naturalWidth, naturalHeight, fittedHeight: naturalHeight }
  }
  const scaleW = availW / naturalWidth
  const scale = Math.min(scaleW, 1)
  const fittedHeight = Math.ceil(naturalHeight * scale)
  return { scale, naturalWidth, naturalHeight, fittedHeight }
}

function prepareExportClone(source: HTMLElement): HTMLElement {
  const clone = source.cloneNode(true) as HTMLElement
  clone.classList.add('cascade-tree--readable')
  clone.style.transform = 'none'
  clone.style.zoom = '1'
  clone.style.marginBottom = '0'
  clone.style.transformOrigin = 'top center'
  clone.querySelectorAll('.cascade-card__chips').forEach((el) => el.remove())
  return clone
}

async function rasterizeExportClone(
  clone: HTMLElement,
  fileName: string,
  desiredRatio?: number,
): Promise<void> {
  const host = document.createElement('div')
  host.setAttribute('data-cascade-export-host', '1')
  host.style.cssText =
    'position:fixed;left:-200000px;top:0;z-index:2147483646;overflow:visible;background:#fff;padding:24px;width:max-content;'
  host.appendChild(clone)
  document.body.appendChild(host)

  await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))

  const width = Math.ceil(clone.scrollWidth)
  const height = Math.ceil(clone.scrollHeight)
  if (width < 1 || height < 1) {
    host.remove()
    return
  }

  const baseRatio = desiredRatio ?? chooseExportPixelRatio(width, height)
  const pixelRatio = safePixelRatio(width, height, baseRatio)
  const fontMul = fontScaleForRaster(pixelRatio)
  if (fontMul > 1.02) {
    clone.style.fontSize = `${fontMul * 100}%`
  }

  host.style.width = `${width}px`

  const viewW = Math.max(width + 80, 2400)
  const viewH = Math.max(height + 80, 1200)

  try {
    const { default: html2canvas } = await import('html2canvas')
    const canvas = await html2canvas(clone, {
      scale: pixelRatio,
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
    const usePng = canvas.width * canvas.height < 120_000_000
    const ext = usePng ? 'png' : 'jpg'
    const mime = ext === 'jpg' ? 'image/jpeg' : 'image/png'
    const quality = ext === 'jpg' ? 0.94 : undefined
    link.download = fileName.replace(/\.(png|jpg)$/i, '') + `.${ext}`
    link.href = canvas.toDataURL(mime, quality)
    link.click()
  } finally {
    host.remove()
  }
}

/** Ekspor PNG dari klon pohon di layar (scoped CSS Vue tetap berlaku). */
export async function captureCascadeTreePng(
  tree: HTMLElement,
  options?: { fileName?: string; pixelRatio?: number },
): Promise<void> {
  const clone = prepareExportClone(tree)
  const name = options?.fileName ?? `cascading-kinerja-${Date.now()}.png`
  await rasterizeExportClone(clone, name, options?.pixelRatio)
}

/**
 * Pohon lebar (semua satker): unduh beberapa PNG per sasaran strategis — tiap file setajam tampilan layar.
 * Pohon sempit: satu file saja.
 */
export async function captureCascadeTreePngSmart(
  tree: HTMLElement,
  options: { fileName: string; splitWideTree?: boolean },
): Promise<'single' | 'multi'> {
  const ssLevel = tree.querySelector(':scope > .ss-level')
  const ssItems = ssLevel
    ? Array.from(ssLevel.querySelectorAll(':scope > .ss-item'))
    : []

  const shouldSplit =
    options.splitWideTree !== false && ssItems.length > 1 && tree.scrollWidth > 7_500

  if (!shouldSplit) {
    await captureCascadeTreePng(tree, { fileName: options.fileName })
    return 'single'
  }

  const lan = tree.querySelector(':scope > .lan-card')
  const base = options.fileName.replace(/\.(png|jpg)$/i, '')

  for (let i = 0; i < ssItems.length; i++) {
    const mini = document.createElement('div')
    mini.className = tree.className
    mini.classList.add('cascade-tree--readable')
    if (lan) {
      mini.appendChild(lan.cloneNode(true))
    }
    const ul = document.createElement('ul')
    ul.className = 'ss-level'
    ul.setAttribute('role', 'list')
    ul.appendChild(ssItems[i]!.cloneNode(true))
    mini.appendChild(ul)
    await rasterizeExportClone(mini, `${base}-ss-${i + 1}.png`, 3)
    await new Promise<void>((r) => setTimeout(r, 350))
  }

  return 'multi'
}