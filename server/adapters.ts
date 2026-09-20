// Hai hệ thống giả lập, mỗi hệ thống một hàm (Phạm vi MVP, mục 2).
// Nối hệ thống thật của bệnh viện thì chỉ thay phần bên trong hai hàm này.
import ordersFile from '../mock/orders.json' with { type: 'json' }
import type { RoomSummary } from '../core/types.ts'

const orders = new Map(ordersFile.orders.map((o) => [o.code, o]))

/** F01 – HIS: phiếu chỉ định của một mã. `undefined` khi HIS không có mã này. */
export const fetchOrder = (orderCode: string) => orders.get(orderCode)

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
