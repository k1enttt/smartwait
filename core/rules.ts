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

/** Chênh lệch thời gian chờ coi như hoà, mục 6 tài liệu luồng nghiệp vụ */
const TIE_MINUTES = 2

/** Một lượt kèm đủ số liệu để xếp thứ tự (R6) và mô phỏng lịch đi (R9). */
export interface PlanTicket extends OwnTicket {
  floor: number
  /** t_tb của dịch vụ */
  avgMinutes: number
  /** T_cho tính bằng R4 */
  waitMinutes: number
  /** R5 quy tắc mềm: dịch vụ nên làm sớm, ví dụ xét nghiệm máu khi nhịn ăn */
  doEarly: boolean
}

/** Nên đi `b` trước `a` không, khi đang đứng ở tầng `floor`. */
function preferred(b: PlanTicket, a: PlanTicket, floor: number, travel: Travel): boolean {
  // Lượt đang giữ chỗ được gọi ngay khi bệnh nhân rảnh nên luôn đi trước
  if ((b.status === 'HELD') !== (a.status === 'HELD')) return b.status === 'HELD'
  const gap = b.waitMinutes - a.waitMinutes
  if (Math.abs(gap) >= TIE_MINUTES) return gap < 0
  if (b.doEarly !== a.doEarly) return b.doEarly
  return travelMinutes(floor, b.floor, travel) < travelMinutes(floor, a.floor, travel)
}

/**
 * R6: thứ tự nên đi các phòng, lượt đầu tiên là lượt đề xuất.
 * Mỗi bước chọn lượt tốt nhất trong số đã đủ điều kiện (R5), rồi coi như đã làm xong
 * để tính bước kế. Lượt đã hoàn tất hoặc huỷ không nằm trong kết quả.
 */
export function recommendOrder(
  tickets: PlanTicket[],
  fromFloor: number,
  travel: Travel,
  rules: ServiceRule[],
): PlanTicket[] {
  const own = tickets.map((t) => ({ ...t }))
  const left = own.filter((t) => t.status === 'WAITING' || t.status === 'HELD')
  const order: PlanTicket[] = []
  let floor = fromFloor

  while (left.length > 0) {
    const free = left.filter((t) => blockedBy(t.serviceCode, own, rules).length === 0)
    // ponytail: ràng buộc vòng tròn thì không lượt nào đủ điều kiện; xếp đại còn hơn treo.
    const pool = free.length > 0 ? free : left
    const next = pool.reduce((best, t) => (preferred(t, best, floor, travel) ? t : best))

    order.push(tickets.find((t) => t.id === next.id)!)
    next.status = 'DONE' // bước sau tính như thể lượt này đã xong
    floor = next.floor
    left.splice(left.indexOf(next), 1)
  }
  return order
}

/** Một chặng trong lịch đi, tính bằng số phút kể từ bây giờ. */
export interface Step {
  ticketId: string
  startMinutes: number
  endMinutes: number
}

/**
 * R9: mô phỏng đi lần lượt theo thứ tự R6. Mỗi chặng bắt đầu ở mốc muộn hơn giữa
 * lúc đi bộ tới nơi và lúc hàng chờ tới lượt. Phút của chặng cuối là giờ dự kiến hoàn tất.
 */
export function schedule(order: PlanTicket[], fromFloor: number, travel: Travel): Step[] {
  let cursor = 0
  let floor = fromFloor
  return order.map((t) => {
    const startMinutes = Math.max(cursor + travelMinutes(floor, t.floor, travel), t.waitMinutes)
    cursor = startMinutes + t.avgMinutes
    floor = t.floor
    return { ticketId: t.id, startMinutes, endMinutes: cursor }
  })
}
