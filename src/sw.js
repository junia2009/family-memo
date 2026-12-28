import { precacheAndRoute, cleanupOutdatedCaches } from 'workbox-precaching'
import { registerRoute } from 'workbox-routing'
import { NetworkFirst } from 'workbox-strategies'

cleanupOutdatedCaches()
precacheAndRoute(self.__WB_MANIFEST)

registerRoute(
  ({ url }) => url.origin === 'https://firestore.googleapis.com',
  new NetworkFirst({ cacheName: 'firebase-cache' })
)

// アプリを閉じていても届く通知（iPhone では、届いたら必ず表示する決まり）
self.addEventListener('push', (event) => {
  let data = {}
  try {
    data = event.data.json()
  } catch {
    // 中身が読めなくても通知は出す
  }
  event.waitUntil(
    self.registration.showNotification(data.title || '家族めも', {
      body: data.body || '新しいお知らせがあります',
      tag: data.tag || 'memo',
      renotify: true,
      icon: '/icon-192.png',
    })
  )
})

// 通知をタップしたら、開いているアプリに戻る（なければ新しく開く）
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      if (windows.length > 0) return windows[0].focus()
      return self.clients.openWindow('/')
    })()
  )
})
