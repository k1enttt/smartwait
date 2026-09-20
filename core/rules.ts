// Quy tắc nghiệp vụ dạng hàm thuần: không đọc dữ liệu, không gọi mạng, không phụ thuộc đồng hồ.
// R1, R5: docs/SmartWait - Luồng nghiệp vụ và quy tắc phân luồng.md
// R4: docs/SmartWait - Công thức thời gian chờ.md, mục 2
import type { TicketStatus } from './types.ts'

/** Một dòng của mock/service-rules.json: `before` phải hoàn tất trước `after`. */
export interface ServiceRule {
  before: string
  after: string
}

/** Một lượt của cùng phiếu chỉ định, rút gọn còn những trường R1 và R5 cần. */
export interface OwnTicket {
  id: string
  serviceCode: string
  status: TicketStatus
}

/** Cấu hình thời gian đi bộ, lấy từ `travelMinutes` trong mock/hospital-map.json. */
export interface Travel {
  base: number
  perFloor: number
}

/** Hàng chờ của phòng đang xét, rút gọn còn những con số R4 cần. */
export interface RoomLoad {
  /** t_tb: thời gian trung bình một lượt của dịch vụ phòng này làm */
  avgMinutes: number
  floor: number
  /** Số lượt đang chờ hoặc giữ chỗ trong cùng phòng, có số nhỏ hơn */
  peopleAhead: number
  /** Số phút người đang trong phòng đã làm; null khi phòng trống */
  inServiceMinutes: number | null
}

/** Lượt bệnh nhân đang làm ở phòng khác: không thể có mặt trước khi xong và đi bộ sang. */
export interface BusyAt {
  floor: number
  remainingMinutes: number
}

/** Thời gian đi bộ giữa hai tầng (phút). */
export const travelMinutes = (fromFloor: number, toFloor: number, travel: Travel) =>
  travel.base + travel.perFloor * Math.abs(fromFloor - toFloor)

/**
 * R5: các dịch vụ trong cùng phiếu phải hoàn tất trước dịch vụ này mà hiện chưa xong.
 * Rỗng nghĩa là đủ điều kiện làm. Lượt đã huỷ không chặn, nếu không bệnh nhân kẹt vĩnh viễn.
 */
export function blockedBy(serviceCode: string, own: OwnTicket[], rules: ServiceRule[]): string[] {
  const unfinished = new Set(
    own.filter((o) => o.status !== 'DONE' && o.status !== 'CANCELLED').map((o) => o.serviceCode),
  )
  const blocking = rules
    .filter((r) => r.after === serviceCode && unfinished.has(r.before))
    .map((r) => r.before)
  return [...new Set(blocking)]
}

/** R1: bệnh nhân không bị gọi ở phòng khác, và mọi dịch vụ phải làm trước đã hoàn tất. */
export function isReady(ticket: OwnTicket, own: OwnTicket[], rules: ServiceRule[]): boolean {
  const busyElsewhere = own.some(
    (o) => o.id !== ticket.id && (o.status === 'CALLED' || o.status === 'IN_SERVICE'),
  )
  return !busyElsewhere && blockedBy(ticket.serviceCode, own, rules).length === 0
}

/**
 * R4: số phút còn phải chờ ở một phòng.
 * `con_lai + nguoi_truoc × t_tb`, không sớm hơn lúc bệnh nhân đi bộ tới nơi được.
 */
export function waitMinutes(room: RoomLoad, busy: BusyAt | null, travel: Travel): number {
  const conLai =
    room.inServiceMinutes === null ? 0 : Math.max(0, room.avgMinutes - room.inServiceMinutes)
  const queue = conLai + room.peopleAhead * room.avgMinutes
  if (!busy) return Math.round(queue)
  const arriveAt = busy.remainingMinutes + travelMinutes(busy.floor, room.floor, travel)
  return Math.round(Math.max(queue, arriveAt))
}
