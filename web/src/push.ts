// F08 phía trình duyệt: xin quyền, đăng ký service worker, gửi đăng ký lên server.
// Phần quyết định gửi gì nằm ở server/push.ts (R8); ở đây chỉ lo khâu đăng ký.
import { useEffect, useState } from 'react'
import { api } from './api.ts'

/** iPhone ngoài màn hình chính không có `Notification`, đọc thẳng `.permission` sẽ ném lỗi */
const pushSupported = () =>
  'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

/** Khoá VAPID server trả về dạng base64url, `pushManager` lại cần `Uint8Array` */
export function decodeKey(base64url: string) {
  // atob nhận chuỗi thiếu dấu '=' ở cuối, chỉ cần đổi hai ký tự riêng của base64url
  const base64 = base64url.replace(/-/g, '+').replace(/_/g, '/')
  return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))
}

async function register(orderCode: string) {
  const reg = await navigator.serviceWorker.register('/sw.js')
  const { publicKey } = await api<{ publicKey: string }>('GET', '/api/push/public-key')
  const device =
    (await reg.pushManager.getSubscription()) ??
    (await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: decodeKey(publicKey),
    }))
  // Gửi lại mỗi lần vào trang: server giữ đăng ký trong bộ nhớ nên khởi động lại là mất
  await api('POST', `/api/journeys/${orderCode}/push-subscriptions`, device.toJSON())
}

/**
 * Trạng thái quyền thông báo của phiếu này, kèm hàm xin quyền cho nút bấm.
 * Quyền chỉ xin được từ một cú bấm của người dùng, nên không tự gọi lúc vào trang.
 */
export function usePush(orderCode: string) {
  const supported = pushSupported()
  const [permission, setPermission] = useState<NotificationPermission>(
    supported ? Notification.permission : 'denied',
  )
  const [failed, setFailed] = useState(false)

  // Đã cho phép từ trước thì đăng ký lại lặng lẽ, bệnh nhân không phải bấm gì nữa
  useEffect(() => {
    if (supported && Notification.permission === 'granted')
      register(orderCode).catch(() => setFailed(true))
  }, [orderCode, supported])

  async function ask() {
    setFailed(false)
    const result = await Notification.requestPermission()
    setPermission(result)
    if (result !== 'granted') return
    try {
      await register(orderCode)
    } catch {
      setFailed(true)
    }
  }

  return { permission, failed, ask }
}
