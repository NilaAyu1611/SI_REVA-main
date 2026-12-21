/* Service worker SI-REVA — Web Push saat tab ditutup (Android Chrome / PWA). */

self.addEventListener('push', (event) => {
  let data = { title: 'SI-REVA', body: '', url: '/' }
  try {
    if (event.data) {
      const parsed = event.data.json()
      data = { ...data, ...parsed }
    }
  } catch {
    if (event.data) {
      data.body = event.data.text()
    }
  }

  const origin = self.location.origin
  let url = data.url || '/'
  if (url.startsWith('/')) {
    url = origin + url
  }

  const options = {
    body: data.body || '',
    icon: '/favicon.ico',
    badge: '/favicon.ico',
    data: { url },
    tag: data.tag || 'sireva-notification',
    renotify: true,
  }

  event.waitUntil(self.registration.showNotification(data.title || 'SI-REVA', options))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const target = event.notification.data?.url || self.location.origin + '/'
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if (client.url.startsWith(self.location.origin) && 'focus' in client) {
          client.navigate(target)
          return client.focus()
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(target)
      }
    }),
  )
})