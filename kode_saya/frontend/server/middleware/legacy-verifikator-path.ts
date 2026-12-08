export default defineEventHandler((event) => {
  const url = getRequestURL(event)
  const path = url.pathname
  if (!path.includes('/verifikator/verifikator/')) return

  const fixed = path.replace(/\/verifikator\/verifikator\//g, '/verifikator/')
  return sendRedirect(event, fixed + url.search, 302)
})
   