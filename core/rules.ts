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
  const arriveAt = busy ? busy.remainingMinutes + travelMinutes(busy.floor, room.floor, travel) : 0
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

/** Lượt nên đi trước trong `pool`, khi đang đứng ở tầng `floor`. */
function pickNext(pool: PlanTicket[], floor: number, travel: Travel): PlanTicket {
  // Lượt đang giữ chỗ được gọi ngay khi bệnh nhân rảnh nên luôn đi trước
  const held = pool.filter((t) => t.status === 'HELD')
  const candidates = held.length > 0 ? held : pool
  // Hoà là chênh dưới 2 phút so với lượt chờ ít nhất, không phải so từng cặp
  const soonest = Math.min(...candidates.map((t) => t.waitMinutes))
  const tied = candidates.filter((t) => t.waitMinutes - soonest < TIE_MINUTES)
  return tied.reduce((a, b) => {
    if (a.doEarly !== b.doEarly) return a.doEarly ? a : b
    return travelMinutes(floor, a.floor, travel) <= travelMinutes(floor, b.floor, travel) ? a : b
  })
}

/**
 * R6: thứ tự nên đi các phòng, lượt đầu tiên là lượt đề xuất.
 * Mỗi bước chọn lượt tốt nhất trong số đã đủ điều kiện (R5); lượt đã chọn rời khỏi `left`
 * nên bước sau tính như thể nó đã xong. Lượt đã hoàn tất hoặc huỷ không nằm trong kết quả.
 */
export function recommendOrder(
  tickets: PlanTicket[],
  fromFloor: number,
  travel: Travel,
  rules: ServiceRule[],
): PlanTicket[] {
  const left = tickets.filter((t) => t.status === 'WAITING' || t.status === 'HELD')
  const order: PlanTicket[] = []
  let floor = fromFloor

  while (left.length > 0) {
    const free = left.filter((t) => blockedBy(t.serviceCode, left, rules).length === 0)
    // ponytail: ràng buộc vòng tròn thì không lượt nào đủ điều kiện; xếp đại còn hơn treo.
    const next = pickNext(free.length > 0 ? free : left, floor, travel)
    order.push(next)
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

/** Ngưỡng cảnh báo phòng, mục 6 tài liệu luồng nghiệp vụ. */
export interface AlertThresholds {
  /** Chờ từ bấy nhiêu phút trở lên thì coi là quá tải */
  overloadedMinutes: number
  /** Có người chờ mà bấy nhiêu phút không gọi ai thì coi là đứng yên */
  idleMinutes: number
}

/** Tình hình một phòng, rút gọn còn những con số cảnh báo cần. */
export interface RoomState {
  /** T_cho của người vừa bốc số, tính bằng waitMinutes() với cả hàng chờ */
  waitMinutes: number
  /** Số lượt đang chờ hoặc giữ chỗ */
  waiting: number
  /** Số phút kể từ lần gọi gần nhất; null khi phòng chưa gọi lần nào */
  minutesSinceLastCall: number | null
}

export type RoomAlert = 'OVERLOADED' | 'IDLE' | null

/**
 * F14: phòng này có gì bất thường không, `null` là bình thường.
 * Đứng yên thắng quá tải khi trúng cả hai: phòng đông mà không ai gọi nghĩa là
 * kỹ thuật viên bỏ máy, và đó cũng là nguyên nhân gây ra cái đông kia.
 * Quá tải đo bằng phút chứ không đếm đầu người: 5 người chờ MRI lâu gấp bảy lần 5 người chờ X-quang.
 */
export function roomAlert(room: RoomState, thresholds: AlertThresholds): RoomAlert {
  // Phòng trống thì không gọi ai là đúng, không phải đứng yên.
  // ponytail: phòng chưa gọi lần nào coi như vừa gọi, nếu không thì sau mỗi lần nạp lại
  // dữ liệu mọi phòng đều báo đứng yên. Đo từ lúc server khởi động nếu cần bắt phòng
  // mở cửa mà không ai trực.
  const idle = room.waiting > 0 && (room.minutesSinceLastCall ?? 0) >= thresholds.idleMinutes
  if (idle) return 'IDLE'
  return room.waitMinutes >= thresholds.overloadedMinutes ? 'OVERLOADED' : null
}
