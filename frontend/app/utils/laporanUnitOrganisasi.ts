function normName(v: string): string {
  return String(v ?? '').trim().toLowerCase()
}

export type UnitKerjaRow = {
  id?: number
  nama?: string
  kode?: string
  jenis?: string
  levelSumber?: string
  level_sumber?: string
  parentId?: number | null
  parent_id?: number | null
}

function parentId(u: UnitKerjaRow): number | null {
  const id = u.parentId ?? u.parent_id
  return id != null && Number(id) > 0 ? Number(id) : null
}

/** Hierarki unit dari master SIREVA untuk BAB I B (bukan teks tugas/fungsi substantif). */
export async function buildTugasFungsiStrukturFromMaster(opts: {
  unitKerjaId: number | null
  unitKerjaNama: string
}): Promise<string> {
  try {
    const raw = await $fetch<unknown>('/api/unit-kerja')
    const list = (Array.isArray(raw) ? raw : []) as UnitKerjaRow[]
    if (!list.length) return ''

    const byId = new Map(list.map((u) => [Number(u.id), u]))
    let self =
      (opts.unitKerjaId != null ? byId.get(opts.unitKerjaId) : undefined) ??
      list.find((u) => normName(String(u.nama ?? '')) === normName(opts.unitKerjaNama))

    if (!self) return ''

    const chain: UnitKerjaRow[] = [self]
    let pid = parentId(self)
    const seen = new Set<number>([Number(self.id)])
    while (pid != null && byId.has(pid) && !seen.has(pid)) {
      const p = byId.get(pid)!
      chain.unshift(p)
      seen.add(pid)
      pid = parentId(p)
    }

    const lines: string[] = [
      `Nama unit kerja: ${self.nama ?? opts.unitKerjaNama}`,
      `Kode: ${self.kode ?? '—'} · Jenis: ${self.jenis ?? self.levelSumber ?? '—'}`,
      '',
      'Struktur organisasi (sumber: master unit kerja SIREVA):',
    ]
    chain.forEach((u, i) => {
      const indent = '  '.repeat(i)
      lines.push(`${indent}${i + 1}. ${u.nama ?? '-'} (${u.jenis ?? u.levelSumber ?? u.level_sumber ?? '-'})`)
    })
    lines.push(
      '',
      'Keterangan: Profil tugas dan fungsi rinci belum tersedia sebagai kolom master. Unit dapat melengkapi narasi di bawah ini pada pengisian manual bila diperlukan.',
    )
    return lines.join('\n')
  } catch {
    return ''
  }
}