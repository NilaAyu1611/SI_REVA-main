import DOMPurify from 'isomorphic-dompurify'

const BERITA_ISI_ALLOWED_TAGS = ['p', 'h2', 'h3', 'ol', 'li', 'strong', 'em', 'u', 'mark', 'br']
const BERITA_ISI_ALLOWED_ATTR = ['class']

/** Sanitasi HTML hasil render berita sebelum dipakai di v-html. */
export function sanitizeBeritaIsiHtml(html: string): string {
  if (!html) return ''
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: BERITA_ISI_ALLOWED_TAGS,
    ALLOWED_ATTR: BERITA_ISI_ALLOWED_ATTR,
  })
}

/** Escape HTML sebelum markup ringan berita diterapkan. */
export function escapeHtmlText(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function applyInlineMarks(escaped: string): string {
  return escaped
    .replace(/\*\*(.+?)\*\*/g, '<strong class="berita-isi-strong">$1</strong>')
    .replace(/__(.+?)__/g, '<u class="berita-isi-underline">$1</u>')
    .replace(/==(.+?)==/g, '<mark class="berita-isi-mark">$1</mark>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
}

function parseHeadingLine(line: string): string | null {
  const t = line.trim()
  if (t.startsWith('### ')) {
    return `<h3 class="berita-isi-h3">${applyInlineMarks(escapeHtmlText(t.slice(4)))}</h3>`
  }
  if (t.startsWith('## ')) {
    return `<h2 class="berita-isi-h2">${applyInlineMarks(escapeHtmlText(t.slice(3)))}</h2>`
  }
  return null
}

function isNumberedListLine(line: string): boolean {
  return /^\d+\.\s/.test(line.trim())
}

function renderBlock(block: string): string {
  const lines = block.split('\n')
  const out: string[] = []
  let paraLines: string[] = []
  let listLines: string[] = []

  const flushParagraph = () => {
    if (!paraLines.length) return
    const inner = paraLines.map((line) => applyInlineMarks(escapeHtmlText(line))).join('<br>')
    out.push(`<p class="berita-isi-p text-justify">${inner}</p>`)
    paraLines = []
  }

  const flushList = () => {
    if (!listLines.length) return
    const items = listLines
      .map((line) => {
        const text = line.trim().replace(/^\d+\.\s*/, '')
        return `<li class="berita-isi-li text-justify">${applyInlineMarks(escapeHtmlText(text))}</li>`
      })
      .join('')
    out.push(`<ol class="berita-isi-ol">${items}</ol>`)
    listLines = []
  }

  for (const line of lines) {
    const heading = parseHeadingLine(line)
    if (heading) {
      flushList()
      flushParagraph()
      out.push(heading)
      continue
    }
    if (isNumberedListLine(line)) {
      flushParagraph()
      listLines.push(line)
      continue
    }
    flushList()
    paraLines.push(line)
  }

  flushList()
  flushParagraph()
  return out.join('')
}

/**
 * **tebal** · *miring* · __garis bawah__ · ==sorot==
 * Subjudul: `### Judul` (baris sendiri). Daftar: `1. ...` per baris.
 * Paragraf: pisahkan dengan baris kosong.
 */
export function renderBeritaIsiToHtml(raw: string | null | undefined): string {
  const source = (raw || '').trim()
  if (!source) return ''
  const html = source.split(/\n{2,}/).map(renderBlock).join('')
  return sanitizeBeritaIsiHtml(html)
}