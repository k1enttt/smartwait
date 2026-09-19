// Dữ liệu trong bộ nhớ, nạp lại từ mock/ mỗi lần khởi động hoặc reset.
// Server chạy một tiến trình nên mỗi thao tác chạy trọn vẹn rồi mới tới thao tác sau (R2).
import { randomUUID } from 'node:crypto'
import hospitalMap from '../mock/hospital-map.json' with { type: 'json' }
import ordersFile from '../mock/orders.json' with { type: 'json' }
import type {
  ErrorCode,
  HoldReason,
  JourneySnapshot,
  JourneyTicket,
  RoomQueueSnapshot,
  RoomSummary,
  TicketStatus,
} from '../core/types.ts'

export class ApiFail extends Error {
  constructor(
    readonly statusCode: number,
    readonly code: ErrorCode,
    message: string,
  ) {
    super(message)
  }
}

interface Ticket {
  id: string
  orderCode: string | null // null: lượt giả để hàng chờ không trống
  serviceCode: string
  roomCode: string
  number: number
  status: TicketStatus
  holdReason: HoldReason | null
  calledAt: string | null
}

const services = new Map(hospitalMap.services.map((s) => [s.code, s]))
const rooms: RoomSummary[] = hospitalMap.floors.flatMap((f) =>
  f.rooms
    .filter((r) => r.serviceCode !== null)
    .map((r) => ({ code: r.code, name: r.name, floor: f.number, serviceCode: r.serviceCode! })),
)
const roomByCode = new Map(rooms.map((r) => [r.code, r]))
const orders = new Map(ordersFile.orders.map((o) => [o.code, o]))

let tickets: Ticket[] = []
let nextNumber = new Map<string, number>()

function addTicket(roomCode: string, serviceCode: string, orderCode: string | null) {
  const number = nextNumber.get(roomCode) ?? 1
  nextNumber.set(roomCode, number + 1)
  const t: Ticket = {
    id: randomUUID(),
    orderCode,
    serviceCode,
    roomCode,
    number,
    status: 'WAITING',
    holdReason: null,
    calledAt: null,
  }
  tickets.push(t)
  return t
}

export function reset() {
  tickets = []
  nextNumber = new Map()
  rooms.forEach((r, i) => {
    const dummies = 3 + ((i * 5) % 6) // 3–8 lượt giả, cố định để demo lặp lại được
    for (let k = 0; k < dummies; k++) addTicket(r.code, r.serviceCode, null)
  })
}
reset()

export const listRooms = () => rooms

const isActive = (t: Ticket) => t.status === 'WAITING' || t.status === 'HELD'
const activeIn = (roomCode: string) =>
  tickets.filter((t) => t.roomCode === roomCode && isActive(t)).sort((a, b) => a.number - b.number)

/** R1 rút gọn: bệnh nhân không đang được gọi ở phòng khác. Chưa có ràng buộc thứ tự R5. */
const isReady = (t: Ticket) =>
  t.orderCode === null ||
  !tickets.some((o) => o.orderCode === t.orderCode && o.id !== t.id && o.status === 'CALLED')

function room(roomCode: string) {
  const r = roomByCode.get(roomCode)
  if (!r) throw new ApiFail(404, 'ROOM_NOT_FOUND', `Không có phòng ${roomCode}`)
  return r
}

/** Hệ thống bốc số giả lập: mỗi dịch vụ vào phòng ít người chờ nhất. Gọi lại cùng mã thì không cấp số mới. */
export function startJourney(orderCode: string) {
  const order = orders.get(orderCode)
  if (!order) throw new ApiFail(404, 'ORDER_NOT_FOUND', `Không có phiếu chỉ định ${orderCode}`)
  if (!tickets.some((t) => t.orderCode === orderCode)) {
    for (const serviceCode of order.services) {
      const target = rooms
        .filter((r) => r.serviceCode === serviceCode)
        .reduce((a, b) => (activeIn(b.code).length < activeIn(a.code).length ? b : a))
      addTicket(target.code, serviceCode, orderCode)
    }
  }
  return journeySnapshot(orderCode)
}

export function journeySnapshot(orderCode: string): JourneySnapshot {
  const order = orders.get(orderCode)
  const own = tickets.filter((t) => t.orderCode === orderCode)
  if (!order || own.length === 0)
    throw new ApiFail(404, 'ORDER_NOT_FOUND', `Phiếu ${orderCode} chưa bốc số`)

  // ponytail: R4/R6 giản lược (người phía trước × thời gian TB, chọn lượt chờ ít nhất), chưa có R9.
  // Thay bằng core/rules.ts khi làm R1–R9.
  const view: JourneyTicket[] = own.map((t) => {
    const r = roomByCode.get(t.roomCode)!
    const s = services.get(t.serviceCode)!
    const peopleAhead = isActive(t)
      ? activeIn(t.roomCode).filter((o) => o.number < t.number).length
      : 0
    return {
      id: t.id,
      serviceCode: t.serviceCode,
      serviceName: s.name,
      roomCode: r.code,
      roomName: r.name,
      floor: r.floor,
      number: t.number,
      status: t.status,
      holdReason: t.holdReason,
      peopleAhead,
      waitMinutes: peopleAhead * s.avgMinutes,
      ready: isReady(t),
      blockedBy: [],
      estimatedStartAt: null,
      estimatedEndAt: null,
    }
  })
  const pending = view.filter((t) => t.status === 'WAITING' || t.status === 'HELD')
  const recommended = pending.sort((a, b) => a.waitMinutes - b.waitMinutes)[0]
  return {
    orderCode,
    patient: { code: order.patient.code, fullName: order.patient.fullName },
    status: own.every((t) => t.status === 'DONE' || t.status === 'CANCELLED')
      ? 'DONE'
      : 'IN_PROGRESS',
    computedAt: new Date().toISOString(),
    estimatedFinishAt: null,
    recommendedTicketId: recommended?.id ?? null,
    tickets: view,
  }
}

export function roomSnapshot(roomCode: string): RoomQueueSnapshot {
  const r = room(roomCode)
  const current = tickets.find((t) => t.roomCode === roomCode && t.status === 'CALLED')
  const active = activeIn(roomCode)
  return {
    roomCode: r.code,
    roomName: r.name,
    floor: r.floor,
    serviceCode: r.serviceCode,
    avgMinutes: services.get(r.serviceCode)!.avgMinutes,
    current: current
      ? {
          ticketId: current.id,
          number: current.number,
          status: current.status,
          calledAt: current.calledAt!,
        }
      : null,
    held: active
      .filter((t) => t.status === 'HELD')
      .map((t) => ({
        ticketId: t.id,
        number: t.number,
        holdReason: t.holdReason!,
        ready: isReady(t),
      })),
    waiting: active
      .filter((t) => t.status === 'WAITING')
      .map((t) => ({ ticketId: t.id, number: t.number, ready: isReady(t), isPriority: false })),
  }
}

/** R3: lượt giữ chỗ đã sẵn sàng được gọi trước; lượt chưa sẵn sàng bị vượt qua thì chuyển sang giữ chỗ. */
export function callNext(roomCode: string) {
  room(roomCode)
  if (tickets.some((t) => t.roomCode === roomCode && t.status === 'CALLED'))
    throw new ApiFail(409, 'ROOM_BUSY', 'Phòng còn lượt đang gọi, hãy hoàn tất trước')
  const active = activeIn(roomCode)
  const next =
    active.find((t) => t.status === 'HELD' && isReady(t)) ??
    active.find((t) => t.status === 'WAITING' && isReady(t))
  if (next) {
    for (const t of active) {
      if (t.status === 'WAITING' && t.number < next.number && !isReady(t)) {
        t.status = 'HELD'
        t.holdReason = 'BUSY_IN_OTHER_ROOM'
      }
    }
    next.status = 'CALLED'
    next.holdReason = null
    next.calledAt = new Date().toISOString()
  }
  return roomSnapshot(roomCode)
}

export function complete(ticketId: string) {
  const t = tickets.find((x) => x.id === ticketId)
  if (!t) throw new ApiFail(404, 'TICKET_NOT_FOUND', `Không có lượt ${ticketId}`)
  if (t.status !== 'CALLED')
    throw new ApiFail(
      409,
      'INVALID_TRANSITION',
      `Không thể hoàn tất lượt đang ở trạng thái ${t.status}`,
    )
  t.status = 'DONE'
  return roomSnapshot(t.roomCode)
}
