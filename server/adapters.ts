// Hai hệ thống giả lập, mỗi hệ thống một hàm (Phạm vi MVP, mục 2).
// Nối hệ thống thật của bệnh viện thì chỉ thay phần bên trong hai hàm này.
import ordersFile from '../mock/orders.json' with { type: 'json' }
import type { RoomSummary } from '../core/types.ts'

const orders = new Map(ordersFile.orders.map((o) => [o.code, o]))

/** Dịch vụ có thật trong sơ đồ bệnh viện, lấy từ chính các phiếu mẫu. */
const SERVICES = [...new Set(ordersFile.orders.flatMap((o) => o.services))]

/**
 * Phiếu cho bệnh nhân ảo (F11): HIS giả lập tự dựng khi gặp mã `SIM-<số>`.
 * Nhờ vậy mô phỏng chạy bao lâu cũng được, không phải thêm phiếu vào mock/orders.json.
 * Cùng một mã luôn ra cùng một phiếu, để bốc lại số không đổi danh sách dịch vụ.
 */
function simulatedOrder(orderCode: string) {
  const n = Number(/^SIM-(\d+)$/.exec(orderCode)?.[1])
  if (!Number.isFinite(n)) return undefined
  const count = 2 + (n % 3) // 2–4 dịch vụ, lấy liên tiếp nên không trùng nhau
  return {
    code: orderCode,
    patient: { code: `BN-9${String(n).padStart(3, '0')}`, fullName: `Bệnh nhân ảo ${n}` },
    services: Array.from({ length: count }, (_, i) => SERVICES[(n + i) % SERVICES.length]),
  }
}

/** F01 – HIS: phiếu chỉ định của một mã. `undefined` khi HIS không có mã này. */
export const getOrder = (orderCode: string) => orders.get(orderCode) ?? simulatedOrder(orderCode)

/**
 * F02 – hệ thống bốc số: mỗi dịch vụ vào phòng đang ít người chờ nhất.
 * `queueLength` do phía gọi cung cấp vì hàng chờ nằm ở `store.ts`.
 */
export const assignRooms = (
  serviceCodes: string[],
  rooms: RoomSummary[],
  queueLength: (roomCode: string) => number,
) =>
  serviceCodes.map((serviceCode) => ({
    serviceCode,
    room: rooms
      .filter((r) => r.serviceCode === serviceCode)
      .reduce((a, b) => (queueLength(b.code) < queueLength(a.code) ? b : a)),
  }))
