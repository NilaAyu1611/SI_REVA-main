export default defineNuxtRouteMiddleware((to) => {
  const p = to.path.replace(/\/+$/, '').toLowerCase()
  if (!p.includes('verifikasi-laporan') && !p.includes('pemantauan-kinerja')) return
  setPageLayout('dashboard-fluid')
})