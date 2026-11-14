export type OrgUnitRow = {
  id: number
  nama?: string | null
  level?: number | null
  parentId?: number | null
  parent_id?: number | null
  kode?: string | null
}

function parentIdOf(u: OrgUnitRow): number | null {
  const raw = u.parentId ?? u.parent_id
  return raw == null ? null : Number(raw)
}

/** Urutan tree depth-first sesuai peta organisasi (LAN → Eselon I → Eselon II). */
export function sortUnitsDepthFirst(units: OrgUnitRow[]): OrgUnitRow[] {
  const byId = new Map<number, OrgUnitRow>()
  for (const u of units) {
    if (u.id != null) byId.set(Number(u.id), u)
  }

  const children = new Map<number | 'root', OrgUnitRow[]>()
  for (const u of units) {
    const pid = parentIdOf(u)
    const key = pid != null && byId.has(pid) ? pid : 'root'
    if (!children.has(key)) children.set(key, [])
    children.get(key)!.push(u)
  }

  const cmp = (a: OrgUnitRow, b: OrgUnitRow) =>
    String(a.nama || '').localeCompare(String(b.nama || ''), 'id', { sensitivity: 'base' })

  for (const list of children.values()) {
    list.sort(cmp)
  }

  const out: OrgUnitRow[] = []
  const visit = (node: OrgUnitRow) => {
    out.push(node)
    for (const child of children.get(Number(node.id)) ?? []) {
      visit(child)
    }
  }

  const roots = [...(children.get('root') ?? [])]
  roots.sort((a, b) => {
    const la = a.level ?? 99
    const lb = b.level ?? 99
    if (la !== lb) return la - lb
    return cmp(a, b)
  })
  for (const root of roots) visit(root)
  return out
}

/** Unit puncak (Kepala LAN) — level 0 di DB, tetap Eselon I di Excel. */
export function isUnitPuncak(level: number | null | undefined, kode?: string | null): boolean {
  return level === 0 || kode === 'LAN'
}

/** Label badge tabel — seragam lebar kolom (tanpa teks "(puncak)"). */
export function levelLabel(level: number | null | undefined, _kode?: string | null): string {
  if (level === 0 || level === 1) return 'Eselon I'
  if (level === 2) return 'Eselon II'
  return '—'
}

/** Tooltip kolom Level (puncak / induk / sasaran). */
export function levelTooltip(level: number | null | undefined, kode?: string | null): string {
  const sasaran = sasaranLabelForLevel(level)
  if (isUnitPuncak(level, kode)) {
    return `Eselon I — unit puncak organisasi (Kepala LAN), tanpa unit induk. ${sasaran}.`
  }
  if (level === 1) return `Eselon I (Setama/Deputi). Induk: Lembaga Administrasi Negara. ${sasaran}.`
  if (level === 2) return `Eselon II. ${sasaran}.`
  return sasaran
}

export function sasaranLabelForLevel(level: number | null | undefined): string {
  if (level === 0) return 'Sasaran strategis'
  if (level === 1) return 'Sasaran program'
  if (level === 2) return 'Sasaran kegiatan'
  return '—'
}

export function isEselonOne(level: number | null | undefined): boolean {
  return level === 0 || level === 1
}
