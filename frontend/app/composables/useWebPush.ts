import { computed, ref, watch } from 'vue'
import { useAuthUser } from '@/composables/useAuthUser'

type PushConfigResponse = {
  configured: boolean
  publicKey: string
}

type PushStatusResponse = {
  configured: boolean
  subscribed: boolean
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const raw = atob(base64)
  const out = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i += 1) {
    out[i] = raw.charCodeAt(i)
  }
  return out
}

export function useWebPush() {
  const { authUser } = useAuthUser()
  const supported = ref(false)
  const serverConfigured = ref(false)
  const subscribed = ref(false)
  const busy = ref(false)
  const message = ref('')

  const canEnable = computed(
    () =>
      supported.value &&
      serverConfigured.value &&
      !subscribed.value &&
      !!authUser.value?.id &&
      !busy.value,
  )

  const showPrompt = computed(() => supported.value && serverConfigured.value && !subscribed.value)

  function detectSupport() {
    supported.value =
      typeof window !== 'undefined' &&
      'serviceWorker' in navigator &&
      'PushManager' in window &&
      typeof Notification !== 'undefined'
  }

  async function refreshStatus() {
    message.value = ''
    if (!authUser.value?.id || !supported.value) {
      subscribed.value = false
      return
    }
    try {
      const cfg = await $fetch<PushConfigResponse>('/api/push/config')
      serverConfigured.value = !!cfg.configured && !!cfg.publicKey
      if (!serverConfigured.value) {
        subscribed.value = false
        return
      }
      const st = await $fetch<PushStatusResponse>('/api/push/status', { credentials: 'include' })
      subscribed.value = !!st.subscribed
    } catch {
      subscribed.value = false
    }
  }

  async function ensureRegistration(): Promise<ServiceWorkerRegistration | null> {
    if (!supported.value) return null
    try {
      return await navigator.serviceWorker.register('/sw.js', { scope: '/' })
    } catch {
      message.value = 'Service worker gagal didaftarkan.'
      return null
    }
  }

  async function enablePush(): Promise<boolean> {
    if (!canEnable.value) return false
    busy.value = true
    message.value = ''
    try {
      const cfg = await $fetch<PushConfigResponse>('/api/push/config')
      if (!cfg.configured || !cfg.publicKey) {
        message.value = 'Server belum punya kunci VAPID (minta admin isi .env).'
        return false
      }

      const permission = await Notification.requestPermission()
      if (permission !== 'granted') {
        message.value = 'Izin notifikasi ditolak di perangkat.'
        return false
      }

      const registration = await ensureRegistration()
      if (!registration) return false
      await navigator.serviceWorker.ready

      const sub = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(cfg.publicKey),
      })

      const json = sub.toJSON()
      const endpoint = json.endpoint
      const p256dh = json.keys?.p256dh
      const auth = json.keys?.auth
      if (!endpoint || !p256dh || !auth) {
        message.value = 'Langganan push tidak lengkap.'
        return false
      }

      await $fetch('/api/push/subscribe', {
        method: 'POST',
        credentials: 'include',
        body: { endpoint, p256dh, auth },
      })

      subscribed.value = true
      return true
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal mengaktifkan notifikasi push.'
      message.value = msg
      return false
    } finally {
      busy.value = false
    }
  }

  watch(
    () => authUser.value?.id,
    (id) => {
      detectSupport()
      if (id) void refreshStatus()
      else {
        subscribed.value = false
        serverConfigured.value = false
      }
    },
    { immediate: true },
  )

  return {
    supported,
    serverConfigured,
    subscribed,
    busy,
    message,
    canEnable,
    showPrompt,
    refreshStatus,
    enablePush,
  }
}