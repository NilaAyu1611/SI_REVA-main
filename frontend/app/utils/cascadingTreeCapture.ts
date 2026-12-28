const MAX_CANVAS_PX = 16_384
/** Lebar konten (px CSS) per tile — html2canvas sering memotong di luar ini. */
const TILE_SRC_MAX = 6_500

function safePixelRatio(width: number, height: number, desired: number): number {
  const longest = Math.max(width, height, 1)
  if (longest * desired <= MAX_CANVAS_PX) return desired
  return Math.max(0.25, MAX_CANVAS_PX / longest)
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
  clone.style.transformOrigin = 'top left'
  clone.style.width = 'max-content'
  clone.style.minWidth = 'max-content'
  clone.querySelectorAll('.cascade-card__chips').forEach((el) => el.remove())
  return clone
}

function measureExportBox(el: HTMLElement): { width: number; height: number } {
  const width = Math.ceil(
    Math.max(el.scrollWidth, el.offsetWidth, el.getBoundingClientRect().width),
  )
  const height = Math.ceil(
    Math.max(el.scrollHeight, el.offsetHeight, el.getBoundingClientRect().height),
  )
  return { width: Math.max(width, 1), height: Math.max(height, 1) }
}

function triggerDownload(canvas: HTMLCanvasElement, fileName: string): void {
  const link = document.createElement('a')
  const usePng = canvas.width * canvas.height < 120_000_000
  const ext = usePng ? 'png' : 'jpg'
  const mime = ext === 'jpg' ? 'image/jpeg' : 'image/png'
  const quality = ext === 'jpg' ? 0.94 : undefined
  link.download = fileName.replace(/\.(png|jpg)$/i, '') + `.${ext}`
  link.href = canvas.toDataURL(mime, quality)
  link.click()
}

async function html2canvasTiles(
  clone: HTMLElement,
  width: number,
  height: number,
  pixelRatio: number,
): Promise<HTMLCanvasElement> {
  const { default: html2canvas } = await import('html2canvas')

  if (width <= TILE_SRC_MAX) {
    return html2canvas(clone, {
      scale: pixelRatio,
      useCORS: true,
      logging: false,
      backgroundColor: '#ffffff',
      scrollX: 0,
      scrollY: 0,
      windowWidth: Math.max(width + 96, 2400),
      windowHeight: Math.max(height + 96, 1200),
    })
  }

  const tiles: HTMLCanvasElement[] = []
  for (let x0 = 0; x0 < width; x0 += TILE_SRC_MAX) {
    const tileW = Math.min(TILE_SRC_MAX, width - x0)
    const viewport = document.createElement('div')
    viewport.style.cssText = `position:relative;overflow:hidden;width:${tileW}px;height:${height}px;background:#fff;`
    const shifted = clone.cloneNode(true) as HTMLElement
    shifted.style.transform = `translateX(-${x0}px)`
    shifted.style.transformOrigin = 'top left'
    shifted.style.margin = '0'
    viewport.appendChild(shifted)

    const tileCanvas = await html2canvas(viewport, {
      scale: pixelRatio,
      width: tileW,
      height,
      useCORS: true,
      logging: false,
      backgroundColor: '#ffffff',
      scrollX: 0,
      scrollY: 0,
      windowWidth: Math.max(tileW + 96, 1600),
      windowHeight: Math.max(height + 96, 1200),
    })
    tiles.push(tileCanvas)
  }

  const rawW = tiles.reduce((sum, t) => sum + t.width, 0)
  const rawH = tiles[0]?.height ?? Math.round(height * pixelRatio)
  let outW = rawW
  let outH = rawH
  let drawScale = 1
  if (rawW > MAX_CANVAS_PX || rawH > MAX_CANVAS_PX) {
    drawScale = Math.min(MAX_CANVAS_PX / rawW, MAX_CANVAS_PX / rawH, 1)
    outW = Math.max(1, Math.floor(rawW * drawScale))
    outH = Math.max(1, Math.floor(rawH * drawScale))
  }

  const out = document.createElement('canvas')
  out.width = outW
  out.height = outH
  const ctx = out.getContext('2d')
  if (!ctx) return tiles[0] ?? out

  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, outW, outH)
  let dx = 0
  for (const tile of tiles) {
    const dw = Math.floor(tile.width * drawScale)
    const dh = Math.floor(tile.height * drawScale)
    ctx.drawImage(tile, dx, 0, dw, dh)
    dx += dw
  }
  return out
}

async function rasterizeExportClone(
  clone: HTMLElement,
  fileName: string,
  desiredRatio?: number,
): Promise<void> {
  const host = document.createElement('div')
  host.setAttribute('data-cascade-export-host', '1')
  host.style.cssText =
    'position:fixed;left:0;top:0;opacity:0;pointer-events:none;z-index:2147483646;overflow:visible;background:#fff;padding:24px;width:max-content;'
  host.appendChild(clone)
  document.body.appendChild(host)

  await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))

  const { width, height } = measureExportBox(clone)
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

  try {
    const canvas = await html2canvasTiles(clone, width, height, pixelRatio)
    triggerDownload(canvas, fileName)
  } finally {
    host.remove()
  }
}

/** Ekspor satu file PNG utuh dari pohon di layar (isi mengikuti filter satker di UI). */
export async function captureCascadeTreePng(
  tree: HTMLElement,
  options?: { fileName?: string; pixelRatio?: number },
): Promise<void> {
  const clone = prepareExportClone(tree)
  const name = options?.fileName ?? `cascading-kinerja-${Date.now()}.png`
  await rasterizeExportClone(clone, name, options?.pixelRatio)
}

/** @deprecated Alias — selalu satu file; isi = filter yang aktif di pohon. */
export async function captureCascadeTreePngSmart(
  tree: HTMLElement,
  options: { fileName: string; splitWideTree?: boolean },
): Promise<'single'> {
  await captureCascadeTreePng(tree, { fileName: options.fileName })
  return 'single'
}