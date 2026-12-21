/** HTML <li> sasaran strategis untuk cetak / export PNG (layout printCascading). */

type SpRow = {
  id: number
  ssId: number
  sasaranText?: string
  unitKerja?: string
}

type SkRow = {
  id: number
  spId: number
  sasaranText?: string
  unitKerja?: string
  indicators?: { id: number; nama?: string; target?: unknown }[]
}

type SsRow = {
  id: number
  sasaranText?: string
  unitKerja?: string
}

export type CascadePrintIpRow = {
  id: number
  spId: number
  nama?: string
  kode?: string
  target?: string | number | null
}

function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/"/g, '&quot;')
}

function formatPrintTarget(v: unknown): string {
  if (v === null || v === undefined || v === '') return '—'
  return esc(String(v))
}

export function buildCascadeSsItemsHtml(
  ssList: SsRow[],
  spList: SpRow[],
  skList: SkRow[],
  year: string,
  indikatorProgram: CascadePrintIpRow[] = [],
): string {
  const getChildrenProgram = (ssId: number) => spList.filter((p) => p.ssId === Number(ssId))
  const getChildrenKegiatan = (spId: number) => skList.filter((k) => k.spId === Number(spId))
  const getTotalKegiatan = (ssId: number) => {
    const pIds = getChildrenProgram(ssId).map((p) => p.id)
    return skList.filter((k) => pIds.includes(k.spId)).length
  }
  const ikpForSp = (spId: number) =>
    indikatorProgram.filter((ip) => ip.spId === Number(spId))

  return ssList
    .map((ss) => {
      const programs = getChildrenProgram(ss.id)
      const totalSk = getTotalKegiatan(ss.id)
      const spItems = programs
        .map((sp) => {
          const kegiatans = getChildrenKegiatan(sp.id)
          const ikps = ikpForSp(sp.id)
          const ikpHTML = ikps.length
            ? ikps
                .map(
                  (ip) =>
                    `<div class="ik-row"><span class="ik-label ik-label--ip">IKP</span><span class="ik-text">${esc(String(ip.nama ?? '-'))}</span><div class="target-row"><span class="target-badge target-badge--ip">Target ${year}: ${formatPrintTarget(ip.target)}</span></div></div>`,
                )
                .join('<hr class="ik-hr">')
            : '<div class="ik-empty">Target program — lihat indikator di bawah atau SK</div>'
          const skItems = kegiatans
            .map((sk) => {
              const inds = sk.indicators ?? []
              const indHTML = inds.length
                ? inds
                    .map(
                      (ind) =>
                        `<div class="ik-row"><span class="ik-label">IKU</span><span class="ik-text">${esc(String(ind.nama ?? '-'))}</span><div class="target-row"><span class="target-badge">Target ${year}: ${formatPrintTarget(ind.target)}</span></div></div>`,
                    )
                    .join('')
                : '<div class="ik-empty">Belum ada indikator</div>'
              return `<li class="sk-item"><div class="sk-card"><div class="badge sk-badge">Sasaran Kegiatan</div><div class="card-text">${esc(String(sk.sasaranText ?? '-'))}</div><div class="ik-section">${indHTML}</div><div class="card-pengampu"><span class="card-pengampu__label">Pengampu:</span> ${esc(String(sk.unitKerja ?? '-'))}</div></div></li>`
            })
            .join('')
          const skLevelHtml = skItems ? `<ul class="sk-level">${skItems}</ul>` : ''
          return `<li class="sp-item"><div class="sp-card"><div class="badge sp-badge">Sasaran Program</div><div class="card-text">${esc(String(sp.sasaranText ?? '-'))}</div><div class="ik-section ik-section--sp">${ikpHTML}</div><div class="card-stats"><span class="stat">&#128203; SK: <b>${kegiatans.length}</b></span></div><div class="card-pengampu"><span class="card-pengampu__label">Pengampu:</span> ${esc(String(sp.unitKerja ?? '-'))}</div></div>${skLevelHtml}</li>`
        })
        .join('')
      const spLevelHtml = spItems
        ? `<ul class="sp-level">${spItems}</ul>`
        : '<p class="empty-msg">Belum ada Sasaran Program</p>'
      return `<li class="ss-item"><div class="ss-card"><div class="badge ss-badge">Sasaran Strategis</div><div class="ss-title">${esc(String(ss.sasaranText ?? '-'))}</div><div class="ss-sub">&#128100; Pengampu: ${esc(String(ss.unitKerja || 'Kepala Lembaga'))}</div><div class="ss-stats"><span class="stat light">SP: <b>${programs.length}</b></span><span class="stat light">SK: <b>${totalSk}</b></span></div></div>${spLevelHtml}</li>`
    })
    .join('')
}