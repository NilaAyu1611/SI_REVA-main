import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useAuthUser } from '@/composables/useAuthUser'
import { resolveRoleSlug } from '@/utils/roles'
import { decorateNotification, notificationVisibleForRole } from '@/utils/notificationDisplay'

export type AppNotification = {
  id: number
  kind: string
  title: string
  body: string
  linkPath: string | null
  unread: boolean
  createdAt: string
  displayTitle?: string
  displayBody?: string
  visual?: import('@/utils/notificationDisplay').NotificationVisual
}

type NotificationListResponse = {
  unreadCount: number
  items: AppNotification[]
}

const POLL_MS = 60_000

export function useNotifications() {
  const { authUser } = useAuthUser()
  const items = ref<AppNotification[]>([])
  const unreadCount = ref(0)
  const loading = ref(false)
  const loadError = ref('')
  const open = ref(false)
  let timer: ReturnType<typeof setInterval> | null = null

  const userId = computed(() => {
    const id = authUser.value?.id
    return id != null && Number.isFinite(Number(id)) ? Number(id) : null
  })

  function resolveLink(path: string | null | undefined): string | null {
    if (!path || !path.trim()) return null
    const trimmed = path.trim()
    const slug = resolveRoleSlug(authUser.value)
    if (!slug) return trimmed
    if (trimmed.startsWith(`/${slug}/`) || trimmed === `/${slug}`) return trimmed
    const generic = trimmed.replace(
      /^\/(?:unit_kerja|unit-kerja|verifikator|super_admin|super-admin|pimpinan|user_admin|user-admin)(?=\/|$)/,
      '',
    )
    const tail = generic.startsWith('/') ? generic : `/${generic}`
    return `/${slug}${tail === '/' ? '' : tail}`
  }

  async function refresh() {
    const uid = userId.value
    if (uid == null) {
      items.value = []
      unreadCount.value = 0
      loadError.value = ''
      return
    }
    loading.value = true
    loadError.value = ''
    try {
      const data = await $fetch<NotificationListResponse>('/api/notifications', {
        query: { user_id: uid, limit: 40 },
        credentials: 'include',
      })
      const slug = resolveRoleSlug(authUser.value) ?? ''
      items.value = (data.items ?? [])
        .filter((n) => notificationVisibleForRole(n.kind ?? '', slug))
        .map((n) => {
          const decorated = decorateNotification(
            {
              ...n,
              linkPath: n.linkPath ? resolveLink(n.linkPath) : null,
            },
            slug,
          )
          return decorated
        })
      unreadCount.value = items.value.filter((n) => n.unread).length
    } catch (err: unknown) {
      const status =
        err && typeof err === 'object' && 'statusCode' in err
          ? Number((err as { statusCode?: number }).statusCode)
          : 0
      const msg =
        err && typeof err === 'object' && 'data' in err && err.data && typeof err.data === 'object'
          ? String((err.data as { message?: string }).message ?? '')
          : ''
      if (status === 400) {
        loadError.value =
          'Backend API notifikasi belum sesuai. Jalankan: npm run backend:stop lalu npm run backend:run.'
      } else if (msg.includes('notifikasi') || msg.includes('notifications')) {
        loadError.value =
          'Tabel notifikasi belum siap. Jalankan npm run db:apply-notifications lalu restart backend.'
      } else {
        loadError.value = 'Gagal memuat notifikasi. Coba login ulang atau restart backend.'
      }
      if (import.meta.dev) {
        console.warn('[notifications] gagal memuat:', err)
      }
    } finally {
      loading.value = false
    }
  }

  async function markRead(id: number) {
    const uid = userId.value
    if (uid == null) return
    try {
      await $fetch(`/api/notifications/${id}/read`, {
        method: 'PUT',
        query: { user_id: uid },
        credentials: 'include',
      })
      const hit = items.value.find((n) => n.id === id)
      if (hit?.unread) {
        hit.unread = false
        unreadCount.value = Math.max(0, unreadCount.value - 1)
      }
    } catch {
      /* ignore */
    }
  }

  async function markAllRead() {
    const uid = userId.value
    if (uid == null) return
    try {
      await $fetch('/api/notifications/read-all', {
        method: 'PUT',
        query: { user_id: uid },
        credentials: 'include',
      })
      for (const n of items.value) n.unread = false
      unreadCount.value = 0
    } catch {
      /* ignore */
    }
  }

  function startPolling() {
    stopPolling()
    timer = setInterval(() => void refresh(), POLL_MS)
  }

  function stopPolling() {
    if (timer) {
      clearInterval(timer)
      timer = null
    }
  }

  watch(userId, (id) => {
    if (id != null) void refresh()
    else {
      items.value = []
      unreadCount.value = 0
    }
  })

  onMounted(() => {
    void refresh()
    startPolling()
  })

  onUnmounted(stopPolling)

  return {
    items,
    unreadCount,
    loading,
    loadError,
    open,
    refresh,
    markRead,
    markAllRead,
  }
}