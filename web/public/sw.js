// Service worker cho thông báo đẩy (F08, R8). Nội dung thông báo do server/push.ts gửi sang.
// File nằm trong web/public/ nên Vite chép nguyên, không qua bundler: viết JavaScript thuần.

self.addEventListener('push', (event) => {
  const notice = event.data.json()
  event.waitUntil(
    self.registration.showNotification(notice.title, {
      body: notice.body,
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      data: { url: notice.url },
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = event.notification.data.url
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (tabs) => {
      const open = tabs.find((t) => new URL(t.url).origin === self.location.origin)
      // Đang mở sẵn thì dùng lại tab đó, đừng mở thêm cái nữa
      if (!open) return self.clients.openWindow(url)
      await open.focus()
      await open.navigate(url)
    }),
  )
})
