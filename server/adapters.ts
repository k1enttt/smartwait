// Hai hệ thống giả lập, mỗi hệ thống một hàm (Phạm vi MVP, mục 2).
// Nối hệ thống thật của bệnh viện thì chỉ thay phần bên trong hai hàm này.
import hospitalMap from '../mock/hospital-map.json' with { type: 'json' }
import ordersFile from '../mock/orders.json' with { type: 'json' }
import type { Order, RoomSummary } from '../core/types.ts'

const orders = new Map<string, Order>(ordersFile.orders.map((o): [string, Order] => [o.code, o]))

/** Dịch vụ có thật trong sơ đồ bệnh viện, lấy từ chính các phiếu mẫu. */
const SERVICES = [...new Set(ordersFile.orders.flatMap((o) => o.services))]

/**
 * Phiếu cho bệnh nhân ảo (F11): HIS giả lập tự dựng khi gặp mã `SIM-<số>`.
 * Nhờ vậy mô phỏng chạy bao lâu cũng được, không phải thêm phiếu vào mock/orders.json.
 * Cùng một mã luôn ra cùng một danh sách dịch vụ, để bốc lại số không đổi hành trình.
 */
function simulatedOrder(orderCode: string): Order | undefined {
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
 * F13 – dịch vụ bác sĩ chỉ định được: có trong danh mục và có ít nhất một phòng làm.
 * Dịch vụ không phòng nào làm thì `assignRooms` không xếp được, nên chặn ngay từ form.
 */
export const bookableServiceCodes = hospitalMap.services
  .filter((s) => hospitalMap.floors.some((f) => f.rooms.some((r) => r.serviceCode === s.code)))
  .map((s) => s.code)

/** Số thứ tự phiếu kế tiếp. Map chỉ chứa phiếu `CD-*`, phiếu `SIM-*` không bao giờ lưu vào. */
const nextNumber = () => orders.size + 1

/**
 * F13 – bác sĩ ra phiếu chỉ định mới. Phiếu vào thẳng danh sách của HIS giả lập nên
 * `getOrder` thấy ngay; bốc số vẫn qua `POST /api/journeys` như mọi phiếu khác.
 * Danh sách dịch vụ đã được route kiểm (có thật, không trùng nhau, không rỗng).
 */
export function createOrder(patientName: string, services: string[]): Order {
  const n = nextNumber()
  const order: Order = {
    code: `CD-${String(n).padStart(4, '0')}`,
    patient: { code: `BN-2${String(n).padStart(3, '0')}`, fullName: patientName },
    services,
  }
  orders.set(order.code, order)
  return order
}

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
