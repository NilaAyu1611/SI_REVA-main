/** Setelah reload, pastikan profil user masih valid (role/permissions dari DB). */
export default defineNuxtPlugin(async () => {
  const { authUser, clearAuthUser, refreshAuthProfile } = useAuthUser()
  if (authUser.value?.id) {
    try {
      await refreshAuthProfile()
    } catch (error: unknown) {
      if (typeof error === 'object' && error !== null && 'statusCode' in error && error.statusCode === 401) {
        clearAuthUser()
      } else {
        console.error('Gagal memeriksa sesi login:', error)
      }
    }
  }
})
