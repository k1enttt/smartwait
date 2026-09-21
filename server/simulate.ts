// Bệnh nhân ảo và kỹ thuật viên ảo (F11, việc T13).
// Chạy trong tiến trình server, bật tắt bằng POST /api/simulation/start và /stop.
// Vẫn chỉ gọi API công khai, giống hệt người thật, nên mô phỏng cũng là một bài test chạy liên tục.
// Chạy rời từ máy khác: `npm run simulate`, đặt SMARTWAIT_URL trỏ tới server.
//
// Biến môi trường:
//   SMARTWAIT_URL    địa chỉ server, mặc định chính mình
//   SMARTWAIT_SPEED  nhanh gấp mấy lần thực tế, mặc định 20 (lượt 4 phút hết 12 giây)
//   SMARTWAIT_ROOMS  chỉ mô phỏng vài phòng, cách nhau bằng dấu phẩy. Để trống là mọi phòng.
//                    Dùng khi người demo muốn tự bấm "Gọi tiếp" ở một phòng.
//   SMARTWAIT_TOKEN  vé qua cửa đăng nhập nhân viên (F20), chỉ cần khi chạy rời từ máy khác:
//                    đặt giống hệt biến cùng tên trên server. Chạy trong tiến trình thì
//                    server tự truyền vé vào, không phải đặt gì.
import type { RoomQueueSnapshot, RoomSummary } from '../core/types.ts'

const BASE = process.env.SMARTWAIT_URL ?? `http://localhost:${process.env.PORT ?? 3000}`
const SPEED = Number(process.env.SMARTWAIT_SPEED ?? 20)
const ONLY = (process.env.SMARTWAIT_ROOMS ?? '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean)

// Gọi số và hoàn tất là API của nhân viên (F20), mọi request phải mang vé
let token = process.env.SMARTWAIT_TOKEN ?? ''

const NEW_PATIENT_MS = 10_000 // khoảng cách giữa hai bệnh nhân mới
const RETRY_MS = 5_000 // phòng hết người chờ, hoặc lỗi mạng

const STOPPED = new Error('Đã dừng mô phỏng')

/** Ngủ, nhưng tỉnh ngay khi mô phỏng bị tắt. */
const sleep = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms)
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer)
        reject(STOPPED)
      },
      { once: true },
    )
  })

async function call(method: string, path: string, signal?: AbortSignal, body?: unknown) {
  const res = await fetch(BASE + path, {
    method,
    signal,
    headers: {
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...(body ? { 'content-type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json()
  if (!res.ok) throw new Error(`${method} ${path} → ${data?.error?.code ?? res.status}`)
  return data
}

/** Một phòng: gọi số, đợi hết thời gian trung bình của dịch vụ, bấm hoàn tất. */
async function technician(roomCode: string, signal: AbortSignal) {
  while (!signal.aborted) {
    try {
      const queue = (await call(
        'POST',
        `/api/rooms/${roomCode}/call-next`,
        signal,
      )) as RoomQueueSnapshot
      // Không ai sẵn sàng: hàng chờ trống, hoặc mọi người đang bận ở phòng khác
      if (!queue.current) {
        await sleep(RETRY_MS, signal)
        continue
      }
      await sleep((queue.avgMinutes * 60_000) / SPEED, signal)
      await call('POST', `/api/tickets/${queue.current.ticketId}/complete`, signal)
    } catch (err) {
      if (err === STOPPED || signal.aborted) return
      // ROOM_BUSY khi người demo đang tự gọi số ở phòng này: chờ rồi thử lại
      console.error(`${roomCode}: ${(err as Error).message}`)
      await sleep(RETRY_MS, signal).catch(() => {})
    }
  }
}

/**
 * Bệnh nhân mới bốc số. Mã dạng `SIM-<số>`, HIS giả lập tự dựng phiếu (xem adapters.ts),
 * nên mô phỏng chạy bao lâu cũng được. Phiếu mẫu CD-* để dành cho người demo nhập tay.
 */
async function patients(signal: AbortSignal) {
  for (let n = 1; !signal.aborted; n++) {
    try {
      await sleep(NEW_PATIENT_MS, signal)
      await call('POST', '/api/journeys', signal, { orderCode: `SIM-${n}` })
    } catch (err) {
      if (err === STOPPED || signal.aborted) return
      console.error(`SIM-${n}: ${(err as Error).message}`)
    }
  }
}

let running: AbortController | null = null

export const isRunning = () => running !== null

/** Bật mô phỏng. Gọi lại khi đang chạy thì không làm gì. */
export async function start(staffToken?: string) {
  if (running) return
  if (staffToken) token = staffToken
  const controller = new AbortController()
  running = controller
  const rooms = (await call('GET', '/api/rooms', controller.signal)) as RoomSummary[]
  const serving = ONLY.length ? rooms.filter((r) => ONLY.includes(r.code)) : rooms
  if (serving.length === 0) {
    running = null
    throw new Error(`Không có phòng nào khớp SMARTWAIT_ROOMS=${ONLY}`)
  }
  console.log(`Mô phỏng ${serving.length} phòng tại ${BASE}, nhanh gấp ${SPEED} lần.`)
  const { signal } = controller
  void Promise.all([patients(signal), ...serving.map((r) => technician(r.code, signal))])
}

/** Tắt mô phỏng: mọi vòng lặp dừng ngay, dữ liệu đã sinh giữ nguyên. */
export function stop() {
  running?.abort()
  running = null
}

// Chạy rời: `npm run simulate`
if (process.argv[1]?.endsWith('simulate.ts')) await start()
