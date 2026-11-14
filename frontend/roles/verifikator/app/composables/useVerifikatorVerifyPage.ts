import { onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { usePerencanaanSsAccess } from '~/composables/usePerencanaanSsAccess'
import { useToast } from '#imports'

/** Guard halaman verifikator / super admin untuk modul verifikasi perencanaan. */
export function useVerifikatorVerifyPage() {
  const route = useRoute()
  const router = useRouter()
  const toast = useToast()
  const { access } = usePerencanaanSsAccess()

  onMounted(() => {
    if (!access.value.canVerifyPk) {
      toast.error('Akses ditolak', 'Halaman ini khusus verifikator (atau super admin).')
      router.replace(`/${route.params.slug}/dashboard`)
    }
  })

  return { access }
}
