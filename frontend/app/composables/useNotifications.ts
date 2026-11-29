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
  const open = ref(false)
  let timer: ReturnType<typeof setInterval> | null = null

  const userId = computed(() => {
    const id = authUser.value?.id
    return id != null && Number.isFinite(Number(id)) ? Number(id) : null
  })

  function resolveLink(path: string | null | undefined): string | null {
    if (!path || !path.trim()) return null
    const slug = resolveRoleSlug(authUser.value)
    if (!slug) return path
    if (path.startsWith(`/${slug}`)) return path
    const generic = path.replace(/^\/(unit-kerja|verifikator|super-admin|pimpinan|user-admin)/, '')
    return `/${slug}${generic.startsWith('/') ? generic : `/${generic}`}`
  }

  async function refresh() {
    const uid = userId.value
    if (uid == null) {
      items.value = []
      unreadCount.value = 0
      return
    }
    loading.value = true
    try {
      const data = await $fetch<NotificationListResponse>('/api/notifications', {
        query: { user_id: uid, limit: 40 },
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
    } catch {
      /* backend / migrasi belum siap */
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
    open,
    refresh,
    markRead,
    markAllRead,
  }
}