// Dữ liệu trong bộ nhớ, nạp lại từ mock/ mỗi lần khởi động hoặc reset.
// Server chạy một tiến trình nên mỗi thao tác chạy trọn vẹn rồi mới tới thao tác sau (R2).
import { randomUUID } from 'node:crypto'
import hospitalMap from '../mock/hospital-map.json' with { type: 'json' }
import serviceRulesFile from '../mock/service-rules.json' with { type: 'json' }
import {
  blockedBy,
  isReady as readyByRules,
  recommendOrder,
  schedule,
  waitMinutes as waitByRules,
  type BusyAt,
  type OwnTicket,
  type PlanTicket,
  type RoomLoad,
  type ServiceRule,
} from '../core/rules.ts'
import type {
  ErrorCode,
  HoldReason,
  JourneySnapshot,
  JourneyTicket,
  RoomQueueSnapshot,
  RoomSummary,
  TicketStatus,
} from '../core/types.ts'
import { assignRooms, getOrder } from './adapters.ts'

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
  /** Vị trí trong hàng, mặc định bằng number; vắng mặt thì lùi lại (R7). Số thực để chèn không phải đánh số lại cả hàng */
  queueOrder: number
  status: TicketStatus
  holdReason: HoldReason | null
  absentCount: number
  calledAt: string | null
}

const ABSENT_SKIP = 3 // R7: lùi lại sau 3 lượt sẵn sàng kế tiếp
const ABSENT_LIMIT = 3 // R7: vắng lần thứ 3 thì huỷ lượt
const LOBBY_FLOOR = 1 // chưa biết bệnh nhân đứng đâu thì coi như đang ở sảnh

const serviceRules: ServiceRule[] = serviceRulesFile.rules
const travel = hospitalMap.travelMinutes

const services = new Map(hospitalMap.services.map((s) => [s.code, s]))
const rooms: RoomSummary[] = hospitalMap.floors.flatMap((f) =>
  f.rooms
    .filter((r) => r.serviceCode !== null)
    .map((r) => ({ code: r.code, name: r.name, floor: f.number, serviceCode: r.serviceCode! })),
)
const roomByCode = new Map(rooms.map((r) => [r.code, r]))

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
    queueOrder: number,
    status: 'WAITING',
    holdReason: null,
    absentCount: 0,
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
  tickets
    .filter((t) => t.roomCode === roomCode && isActive(t))
    .sort((a, b) => a.queueOrder - b.queueOrder)

/** Các lượt cùng phiếu, dạng R1/R5 cần. Lượt giả không thuộc phiếu nào nên chỉ có chính nó. */
// ponytail: quét cả mảng tickets mỗi lần gọi; gom theo orderCode nếu hàng chờ lớn lên.
const ownOf = (t: Ticket): OwnTicket[] =>
  t.orderCode === null ? [t] : tickets.filter((o) => o.orderCode === t.orderCode)

/** R1 + R5: bệnh nhân đang rảnh và đã xong mọi dịch vụ phải làm trước lượt này. */
const isReady = (t: Ticket) => readyByRules(t, ownOf(t), serviceRules)

/** Lý do một lượt bị giữ chỗ: chưa đủ thứ tự y khoa, hay đang bận phòng khác (R5, R7). */
const holdReasonOf = (t: Ticket): HoldReason =>
  blockedBy(t.serviceCode, ownOf(t), serviceRules).length > 0
    ? 'WAITING_FOR_PREREQUISITE'
    : 'BUSY_IN_OTHER_ROOM'

const minutesSince = (iso: string | null, now: number) =>
  iso === null ? null : (now - Date.parse(iso)) / 60_000

/** Hàng chờ phòng của một lượt, dạng R4 cần. */
function roomLoad(t: Ticket, now: number): RoomLoad {
  const inRoom = tickets.find((o) => o.roomCode === t.roomCode && o.status === 'CALLED')
  return {
    avgMinutes: services.get(t.serviceCode)!.avgMinutes,
    floor: roomByCode.get(t.roomCode)!.floor,
    peopleAhead: isActive(t)
      ? activeIn(t.roomCode).filter((o) => o.queueOrder < t.queueOrder).length
      : 0,
    inServiceMinutes: inRoom ? (minutesSince(inRoom.calledAt, now) ?? 0) : null,
  }
}

/** Lượt bệnh nhân đang làm ở phòng khác: sớm nhất có mặt là lúc xong rồi đi bộ sang (R4). */
function busyOf(own: Ticket[], now: number): BusyAt | null {
  const inRoom = own.find((o) => o.status === 'CALLED' || o.status === 'IN_SERVICE')
  if (!inRoom) return null
  return {
    floor: roomByCode.get(inRoom.roomCode)!.floor,
    remainingMinutes: Math.max(
      0,
      services.get(inRoom.serviceCode)!.avgMinutes - (minutesSince(inRoom.calledAt, now) ?? 0),
    ),
  }
}

function room(roomCode: string) {
  const r = roomByCode.get(roomCode)
  if (!r) throw new ApiFail(404, 'ROOM_NOT_FOUND', `Không có phòng ${roomCode}`)
  return r
}

/** Bốc số cho mọi dịch vụ trong phiếu. Gọi lại cùng mã thì không cấp số mới. */
export function startJourney(orderCode: string) {
  const order = getOrder(orderCode)
  if (!order) throw new ApiFail(404, 'ORDER_NOT_FOUND', `Không có phiếu chỉ định ${orderCode}`)
  if (!tickets.some((t) => t.orderCode === orderCode)) {
    const seats = assignRooms(order.services, rooms, (code) => activeIn(code).length)
    for (const { serviceCode, room } of seats) addTicket(room.code, serviceCode, orderCode)
  }
  return journeySnapshot(orderCode)
}

export function journeySnapshot(orderCode: string): JourneySnapshot {
  const order = getOrder(orderCode)
  const own = tickets.filter((t) => t.orderCode === orderCode)
  if (!order || own.length === 0)
    throw new ApiFail(404, 'ORDER_NOT_FOUND', `Phiếu ${orderCode} chưa bốc số`)

  const now = Date.now()
  const busy = busyOf(own, now)
  const fromFloor = busy?.floor ?? LOBBY_FLOOR
  // Số liệu chỉ server mới biết, tính một lần rồi dùng cho cả R6/R9 lẫn response
  const calc = new Map(
    own.map((t) => {
      const load = roomLoad(t, now)
      return [
        t.id,
        {
          peopleAhead: load.peopleAhead,
          // Lượt đang được gọi hoặc đã xong thì không còn phải chờ
          waitMinutes: isActive(t) ? waitByRules(load, busy, travel) : 0,
        },
      ]
    }),
  )

  const plan: PlanTicket[] = own.map((t) => {
    const service = services.get(t.serviceCode)!
    return {
      id: t.id,
      serviceCode: t.serviceCode,
      status: t.status,
      floor: roomByCode.get(t.roomCode)!.floor,
      avgMinutes: service.avgMinutes,
      waitMinutes: calc.get(t.id)!.waitMinutes,
      doEarly: service.doEarly,
    }
  })

  // R6 xếp thứ tự nên đi, R9 mô phỏng lịch đi theo đúng thứ tự đó
  const route = recommendOrder(plan, fromFloor, travel, serviceRules)
  const steps = schedule(route, fromFloor, travel)
  const stepById = new Map(steps.map((x) => [x.ticketId, x]))
  const at = (minutes: number) => new Date(now + minutes * 60_000).toISOString()

  const view: JourneyTicket[] = own.map((t) => {
    const r = roomByCode.get(t.roomCode)!
    const step = stepById.get(t.id)
    return {
      id: t.id,
      serviceCode: t.serviceCode,
      serviceName: services.get(t.serviceCode)!.name,
      roomCode: r.code,
      roomName: r.name,
      floor: r.floor,
      number: t.number,
      status: t.status,
      holdReason: t.holdReason,
      peopleAhead: calc.get(t.id)!.peopleAhead,
      waitMinutes: calc.get(t.id)!.waitMinutes,
      ready: isReady(t),
      blockedBy: blockedBy(t.serviceCode, own, serviceRules),
      estimatedStartAt: step ? at(step.startMinutes) : null,
      estimatedEndAt: step ? at(step.endMinutes) : null,
    }
  })

  const finish = steps.at(-1)?.endMinutes
  return {
    orderCode,
    patient: { code: order.patient.code, fullName: order.patient.fullName },
    status: own.every((t) => t.status === 'DONE' || t.status === 'CANCELLED')
      ? 'DONE'
      : 'IN_PROGRESS',
    computedAt: new Date(now).toISOString(),
    estimatedFinishAt: finish === undefined ? null : at(finish),
    recommendedTicketId: route[0]?.id ?? null,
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
      if (t.status === 'WAITING' && t.queueOrder < next.queueOrder && !isReady(t)) {
        t.status = 'HELD'
        t.holdReason = holdReasonOf(t)
      }
    }
    next.status = 'CALLED'
    next.holdReason = null
    next.calledAt = new Date().toISOString()
  }
  return roomSnapshot(roomCode)
}

/** Lượt đang được gọi, dùng cho hai thao tác kết thúc lượt: hoàn tất và vắng mặt */
function calledTicket(ticketId: string, action: string) {
  const t = tickets.find((x) => x.id === ticketId)
  if (!t) throw new ApiFail(404, 'TICKET_NOT_FOUND', `Không có lượt ${ticketId}`)
  if (t.status !== 'CALLED')
    throw new ApiFail(
      409,
      'INVALID_TRANSITION',
      `Không thể ${action} lượt đang ở trạng thái ${t.status}`,
    )
  return t
}

export function complete(ticketId: string) {
  const t = calledTicket(ticketId, 'hoàn tất')
  t.status = 'DONE'
  return roomSnapshot(t.roomCode)
}

/** R7: vắng mặt thì lùi lại sau 3 lượt sẵn sàng kế tiếp; vắng lần thứ 3 thì huỷ lượt. */
export function absent(ticketId: string) {
  const t = calledTicket(ticketId, 'báo vắng')
  t.calledAt = null
  t.absentCount++
  if (t.absentCount >= ABSENT_LIMIT) {
    t.status = 'CANCELLED'
    return roomSnapshot(t.roomCode)
  }
  t.status = 'WAITING'
  const queue = activeIn(t.roomCode).filter((o) => o.id !== t.id)
  // Chèn ngay sau lượt sẵn sàng thứ 3; ít hơn 3 lượt sẵn sàng thì xuống cuối hàng
  const third = queue.filter(isReady)[ABSENT_SKIP - 1]
  const after = third ?? queue.at(-1)
  if (after) {
    const before = queue[queue.indexOf(after) + 1]
    t.queueOrder = before ? (after.queueOrder + before.queueOrder) / 2 : after.queueOrder + 1
  }
  return roomSnapshot(t.roomCode)
}
