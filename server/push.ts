// Thông báo đẩy (F08). Nội dung và điều kiện: R8, mục 4 tài liệu luồng nghiệp vụ.
// Quyết định gửi gì nằm ở noticesFor(); phần gửi thật tách riêng để test được mà không cần mạng.
import webpush, { type PushSubscription } from 'web-push'
import type { JourneySnapshot, JourneyTicket, TicketStatus } from '../core/types.ts'

const SOON_PEOPLE = 3 // R8: còn bấy nhiêu người phía trước thì báo sắp đến lượt
const SOON_MINUTES = 10 // R8: hoặc còn bấy nhiêu phút

export interface Notice {
  title: string
  body: string
  /** Bấm vào thông báo mở thẳng màn hình chi tiết lượt (S03) */
  url: string
}

const subject = process.env.VAPID_SUBJECT ?? 'mailto:smartwait@example.com'
let keys = {
  publicKey: process.env.VAPID_PUBLIC_KEY ?? '',
  privateKey: process.env.VAPID_PRIVATE_KEY ?? '',
}
if (!keys.publicKey || !keys.privateKey) {
  keys = webpush.generateVAPIDKeys()
  console.warn(
    `[push] Chưa có khoá VAPID, đã sinh tạm cho lần chạy này. Đặt hai dòng sau vào .env\n` +
      `để đăng ký trên điện thoại còn dùng được sau khi khởi động lại:\n` +
      `VAPID_PUBLIC_KEY=${keys.publicKey}\nVAPID_PRIVATE_KEY=${keys.privateKey}`,
  )
}
webpush.setVapidDetails(subject, keys.publicKey, keys.privateKey)

/** Trình duyệt cần khoá công khai để đăng ký nhận thông báo */
export const publicKey = keys.publicKey

/** Một phiếu có thể mở trên nhiều thiết bị, người nhà theo dõi hộ cũng đăng ký được */
const devices = new Map<string, PushSubscription[]>()
const lastStatus = new Map<string, TicketStatus>()
const soonSent = new Set<string>()
const finished = new Set<string>()

export function subscribe(orderCode: string, device: PushSubscription) {
  const list = devices.get(orderCode) ?? []
  if (!list.some((d) => d.endpoint === device.endpoint)) list.push(device)
  devices.set(orderCode, list)
}

/** Nạp lại dữ liệu thì mã lượt cũ hết nghĩa; thiết bị đã đăng ký thì giữ nguyên. */
export function resetNotices() {
  lastStatus.clear()
  soonSent.clear()
  finished.clear()
}

function transitionBody(t: JourneyTicket, prev: TicketStatus): string | null {
  // Vắng mặt không lưu thành trạng thái riêng, nhận ra bằng đường quay lại hàng chờ
  if (prev === 'CALLED' && t.status === 'WAITING')
    return `Bạn đã lỡ lượt ở ${t.roomName}, đã được xếp lại hàng`
  switch (t.status) {
    case 'CALLED':
      return `Mời vào phòng ${t.roomName}, số ${t.number}`
    case 'HELD':
      return `${t.roomName} đã tới lượt, bạn được giữ chỗ`
    case 'CANCELLED':
      return 'Lượt đã bị huỷ, vui lòng liên hệ quầy hướng dẫn'
    default:
      return null
  }
}

/** R8: cần báo gì cho phiếu này, so với lần gọi trước. Gọi lại ngay thì không sinh gì thêm. */
export function noticesFor(j: JourneySnapshot): Notice[] {
  const out: Notice[] = []
  // Đang trong phòng thì không báo "sắp đến lượt" ở phòng khác, vì không đi ngay được
  const inRoom = j.tickets.some((t) => t.status === 'CALLED' || t.status === 'IN_SERVICE')

  for (const t of j.tickets) {
    const prev = lastStatus.get(t.id)
    lastStatus.set(t.id, t.status)
    const url = `/journey/${j.orderCode}/${t.id}`

    if (prev !== undefined && prev !== t.status) {
      // Lỡ lượt rồi thì lần tới lượt sau vẫn phải được báo
      if (prev === 'CALLED' && t.status === 'WAITING') soonSent.delete(t.id)
      const body = transitionBody(t, prev)
      if (body) out.push({ title: t.roomName, body, url })
    }

    const soon = t.peopleAhead <= SOON_PEOPLE || t.waitMinutes <= SOON_MINUTES
    if (t.status === 'WAITING' && soon && !inRoom && !soonSent.has(t.id)) {
      soonSent.add(t.id)
      out.push({
        title: t.roomName,
        body: `Còn khoảng ${t.waitMinutes} phút tới lượt ở ${t.roomName}`,
        url,
      })
    }
  }

  if (j.status === 'DONE' && !finished.has(j.orderCode)) {
    finished.add(j.orderCode)
    out.push({
      title: 'Hoàn tất',
      body: 'Bạn đã hoàn tất cận lâm sàng, mời quay lại bác sĩ',
      url: `/journey/${j.orderCode}`,
    })
  }
  return out
}

/** Thiết bị gỡ app hoặc hết hạn đăng ký: đẩy trả 404/410, bỏ khỏi danh sách. */
function drop(orderCode: string, endpoint: string) {
  devices.set(
    orderCode,
    (devices.get(orderCode) ?? []).filter((d) => d.endpoint !== endpoint),
  )
}

async function send(orderCode: string, notices: Notice[]) {
  const list = devices.get(orderCode)
  if (!list?.length) return
  for (const notice of notices)
    await Promise.all(
      list.map((d) =>
        webpush.sendNotification(d, JSON.stringify(notice)).catch((err) => {
          // 404/410: thiết bị gỡ app hoặc đăng ký hết hạn. Lỗi khác (khoá hỏng, mất mạng) giữ lại để thử lần sau
          if (err.statusCode === 404 || err.statusCode === 410) drop(orderCode, d.endpoint)
          else console.error('[push] gửi hỏng', err.statusCode ?? '', err.message)
        }),
      ),
    )
}

/**
 * Sau mỗi thay đổi dữ liệu: xét mọi phiếu có thiết bị đăng ký và gửi phần cần gửi.
 * Không chờ kết quả, để thao tác của kỹ thuật viên không phải đợi mạng.
 */
export function notifyAll(snapshot: (orderCode: string) => JourneySnapshot) {
  for (const orderCode of devices.keys()) {
    let journey
    try {
      journey = snapshot(orderCode)
    } catch {
      continue // phiếu không còn sau khi nạp lại dữ liệu
    }
    void send(orderCode, noticesFor(journey))
  }
}
