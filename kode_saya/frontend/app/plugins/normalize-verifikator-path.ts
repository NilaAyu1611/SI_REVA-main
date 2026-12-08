function normalizeVerifikatorPath(path: string): string {
  let p = path
  while (p.includes('/verifikator/verifikator/')) {
    p = p.replace('/verifikator/verifikator/', '/verifikator/')
  }
  return p
}

/** Client + SSR: rapikan path ganda sebelum router match. */
export default defineNuxtPlugin(() => {
  const router = useRouter()

  router.beforeEach((to) => {
    const fixed = normalizeVerifikatorPath(to.path)
    if (fixed !== to.path) {
      return { path: fixed, query: to.query, hash: to.hash, replace: true }
    }
  })

  if (import.meta.client) {
    const initial = normalizeVerifikatorPath(window.location.pathname)
    if (initial !== window.location.pathname) {
      void router.replace(initial + window.location.search + window.location.hash)
    }
  }
})
