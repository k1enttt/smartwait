// Service worker cho thông báo đẩy (F08, R8). Nội dung thông báo do server/push.ts gửi sang.
// File nằm trong web/public/ nên Vite chép nguyên, không qua bundler: viết JavaScript thuần.

// Bản mới lên thay ngay. Thiếu hai dòng này thì máy đã cài app vẫn chạy bản sw.js cũ
// cho tới khi đóng hết tab, nên mọi lần sửa file này đều không tới được người dùng.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))

self.addEventListener('push', (event) => {
  const notice = event.data.json()
  event.waitUntil(
    self.registration.showNotification(notice.title, {
      body: notice.body,
      // Chỉ badge: Android lấy icon lớn bên trái từ app đã cài, đặt thêm `icon` là hiện hai lần.
      // Badge là ảnh riêng, trắng trên nền trong suốt, vì Android chỉ lấy hình bóng.
      badge: '/badge-96.png',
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
