// Bệnh nhân ảo và kỹ thuật viên ảo (F11, việc T13).
// Chỉ gọi API công khai nên chạy được với server ở máy khác: npm run simulate
//
// Biến môi trường:
//   SMARTWAIT_URL    địa chỉ server, mặc định http://localhost:3000
//   SMARTWAIT_SPEED  nhanh gấp mấy lần thực tế, mặc định 20 (lượt 4 phút hết 12 giây)
//   SMARTWAIT_ROOMS  chỉ mô phỏng vài phòng, cách nhau bằng dấu phẩy. Để trống là mọi phòng.
//                    Dùng khi người demo muốn tự bấm "Gọi tiếp" ở một phòng.
import ordersFile from '../mock/orders.json' with { type: 'json' }
import type { RoomQueueSnapshot, RoomSummary } from '../core/types.ts'

const BASE = process.env.SMARTWAIT_URL ?? 'http://localhost:3000'
const SPEED = Number(process.env.SMARTWAIT_SPEED ?? 20)
const ONLY = (process.env.SMARTWAIT_ROOMS ?? '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean)

const NEW_PATIENT_MS = 10_000 // khoảng cách giữa hai bệnh nhân mới
const DEMO_ORDERS = 6 // CD-0001…CD-0006 để dành cho người demo nhập tay
const RETRY_MS = 5_000 // phòng hết người chờ, hoặc lỗi mạng

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

async function call(method: string, path: string, body?: unknown) {
  const res = await fetch(BASE + path, {
    method,
    headers: body ? { 'content-type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json()
  if (!res.ok) throw new Error(`${method} ${path} → ${data?.error?.code ?? res.status}`)
  return data
}

/** Một phòng: gọi số, đợi hết thời gian trung bình của dịch vụ, bấm hoàn tất. */
async function technician(roomCode: string) {
  for (;;) {
    try {
      const queue = (await call('POST', `/api/rooms/${roomCode}/call-next`)) as RoomQueueSnapshot
      // Không ai sẵn sàng: hàng chờ trống, hoặc mọi người đang bận ở phòng khác
      if (!queue.current) {
        await sleep(RETRY_MS)
        continue
      }
      await sleep((queue.avgMinutes * 60_000) / SPEED)
      await call('POST', `/api/tickets/${queue.current.ticketId}/complete`)
    } catch (err) {
      // ROOM_BUSY khi người demo đang tự gọi số ở phòng này: chờ rồi thử lại
      console.error(`${roomCode}: ${(err as Error).message}`)
      await sleep(RETRY_MS)
    }
  }
}

/** Bệnh nhân mới bốc số, mỗi lần một phiếu chỉ định trong mock/orders.json. */
async function patients() {
  const codes = ordersFile.orders.map((o) => o.code).slice(DEMO_ORDERS)
  for (const orderCode of codes) {
    await sleep(NEW_PATIENT_MS)
    try {
      await call('POST', '/api/journeys', { orderCode })
      console.log(`Bệnh nhân mới: ${orderCode}`)
    } catch (err) {
      console.error(`${orderCode}: ${(err as Error).message}`)
    }
  }
  // ponytail: hết phiếu mẫu thì ngừng thêm bệnh nhân, hàng chờ cạn dần.
  // Cần chạy lâu hơn thì thêm phiếu vào mock/orders.json, hoặc gọi POST /api/simulation/reset.
  console.log(`Đã dùng hết ${codes.length} phiếu mẫu, không thêm bệnh nhân nữa.`)
}

const rooms = (await call('GET', '/api/rooms')) as RoomSummary[]
const serving = ONLY.length ? rooms.filter((r) => ONLY.includes(r.code)) : rooms
if (serving.length === 0) throw new Error(`Không có phòng nào khớp SMARTWAIT_ROOMS=${ONLY}`)

console.log(`Mô phỏng ${serving.length} phòng tại ${BASE}, nhanh gấp ${SPEED} lần. Ctrl+C để dừng.`)
await Promise.all([patients(), ...serving.map((r) => technician(r.code))])
