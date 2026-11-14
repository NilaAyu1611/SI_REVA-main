/** Setelah reload, pastikan profil user masih valid (role/permissions dari DB). */
export default defineNuxtPlugin(async () => {
  const { authUser, refreshAuthProfile } = useAuthUser()
  if (authUser.value?.id) {
    try {
      await refreshAuthProfile()
    } catch {
      // Biarkan cookie lama; middleware akan arahkan login jika benar-benar invalid
    }
  }
})
