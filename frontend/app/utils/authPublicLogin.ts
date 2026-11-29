/** Satu pintu masuk login publik: beranda + modal (sama seperti tombol MASUK). */
export const PUBLIC_LOGIN_QUERY_KEY = 'login'
export const PUBLIC_LOGIN_QUERY_VALUE = '1'

export function publicLoginRoute() {
  return {
    path: '/',
    query: { [PUBLIC_LOGIN_QUERY_KEY]: PUBLIC_LOGIN_QUERY_VALUE },
  } as const
}

export async function navigateToPublicLogin() {
  return navigateTo(publicLoginRoute(), { replace: true })
}

export function isPublicLoginQuery(query: Record<string, unknown> | undefined): boolean {
  if (!query) return false
  const v = query[PUBLIC_LOGIN_QUERY_KEY]
  return v === PUBLIC_LOGIN_QUERY_VALUE || v === 'true' || v === true
}