/** Konteks modul kinerja — master, perencanaan, dan pemantauan sengaja terpisah (rute & salinan UI). */

export type KinerjaModuleScope = 'master' | 'perencanaan' | 'pemantauan'

export type KinerjaFeatureKey = 'rencana-aksi' | 'sasaran-strategis'

export type KinerjaModuleCopy = {
  scope: KinerjaModuleScope
  feature: KinerjaFeatureKey
  routeSegment: string
  listTitle: string
  listSubtitle: string
  detailTitle: string
  eyebrow: string
  moduleBadge: string
  /** API daftar/detail (bisa sama sementara; pemantauan memakai endpoint laporan). */
  apiPath: string
}

function slugPath(slug: string, segment: string): string {
  return `/${slug}${segment}`
}

/** Rencana aksi — tiga modul, tiga base URL. */
export function rencanaAksiModuleCopy(scope: KinerjaModuleScope): Omit<KinerjaModuleCopy, 'feature'> & { feature: 'rencana-aksi' } {
  const common = {
    feature: 'rencana-aksi' as const,
    featureLabel: 'Rencana aksi',
  }

  if (scope === 'master') {
    return {
      ...common,
      scope,
      routeSegment: '/rencana-aksi',
      listTitle: 'Master Rencana Aksi',
      listSubtitle:
        'Referensi aktivitas operasional per sasaran kegiatan (SK) · Renstra LAN · target triwulan.',
      detailTitle: 'Detail master rencana aksi',
      eyebrow: 'Master data',
      moduleBadge: 'Master',
      apiPath: '/api/rencana-aksi',
    }
  }

  if (scope === 'perencanaan') {
    return {
      ...common,
      scope,
      routeSegment: '/perencanaan/rencana-aksi',
      listTitle: 'Perencanaan Rencana Aksi',
      listSubtitle:
        'Penyusunan rencana aksi Renstra unit · terpisah dari master referensi dan pemantauan progres.',
      detailTitle: 'Detail perencanaan rencana aksi',
      eyebrow: 'Perencanaan kinerja',
      moduleBadge: 'Perencanaan',
      apiPath: '/api/rencana-aksi',
    }
  }

  return {
    ...common,
    scope,
    routeSegment: '/pemantauan-kinerja/rencana-aksi',
    listTitle: 'Pemantauan Rencana Aksi',
    listSubtitle: 'Laporan pemantauan aktivitas dan capaian triwulan · bukan master data.',
    detailTitle: 'Detail pemantauan rencana aksi',
    eyebrow: 'Pemantauan kinerja',
    moduleBadge: 'Pemantauan',
    apiPath: '/api/pemantauan-rencana-aksi',
  }
}

export function rencanaAksiRoutes(slug: string, scope: KinerjaModuleScope) {
  const base = slugPath(slug, rencanaAksiModuleCopy(scope).routeSegment)
  return {
    base,
    list: base,
    add: `${base}/add`,
    view: (id: number | string) => `${base}/view?id=${id}`,
    edit: (id: number | string) => `${base}/edit?id=${id}`,
  }
}

/** Sasaran strategis — master vs perencanaan vs pemantauan. */
export function sasaranStrategisModuleCopy(scope: KinerjaModuleScope): Omit<KinerjaModuleCopy, 'feature'> & { feature: 'sasaran-strategis' } {
  const common = { feature: 'sasaran-strategis' as const }

  if (scope === 'master') {
    return {
      ...common,
      scope,
      routeSegment: '/master-sasaran-strategis',
      listTitle: 'Master Sasaran Strategis',
      listSubtitle: 'Indikator kinerja tingkat lembaga (Renstra LAN).',
      detailTitle: 'Detail master sasaran strategis',
      eyebrow: 'Master data',
      moduleBadge: 'Master',
      apiPath: '/api/sasaran-strategis',
    }
  }

  if (scope === 'perencanaan') {
    return {
      ...common,
      scope,
      routeSegment: '/sasaran-strategis',
      listTitle: 'Perencanaan Sasaran Strategis',
      listSubtitle: 'Penyusunan dan penyesuaian sasaran strategis Renstra · terpisah dari master referensi.',
      detailTitle: 'Detail perencanaan sasaran strategis',
      eyebrow: 'Perencanaan kinerja',
      moduleBadge: 'Perencanaan',
      apiPath: '/api/sasaran-strategis',
    }
  }

  return {
    ...common,
    scope,
    routeSegment: '/pemantauan-kinerja/sasaran-strategis',
    listTitle: 'Pemantauan Sasaran Strategis',
    listSubtitle: 'Pemantauan capaian sasaran strategis · bukan master data.',
    detailTitle: 'Detail pemantauan sasaran strategis',
    eyebrow: 'Pemantauan kinerja',
    moduleBadge: 'Pemantauan',
    apiPath: '/api/pemantauan-sasaran-strategis',
  }
}

export function detectKinerjaScopeFromPath(path: string, feature: KinerjaFeatureKey): KinerjaModuleScope | null {
  const p = path.toLowerCase()
  if (feature === 'rencana-aksi') {
    if (p.includes('/pemantauan-kinerja/rencana-aksi')) return 'pemantauan'
    if (p.includes('/perencanaan/rencana-aksi')) return 'perencanaan'
    if (/\/rencana-aksi(\/|$)/.test(p) && !p.includes('/pemantauan-kinerja/') && !p.includes('/perencanaan/')) {
      return 'master'
    }
    return null
  }
  if (feature === 'sasaran-strategis') {
    if (p.includes('/pemantauan-kinerja/sasaran-strategis')) return 'pemantauan'
    if (p.includes('/master-sasaran-strategis')) return 'master'
    if (/\/sasaran-strategis(\/|$)/.test(p) && !p.includes('/master-') && !p.includes('/pemantauan-kinerja/')) {
      return 'perencanaan'
    }
    return null
  }
  return null
}
