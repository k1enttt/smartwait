// Hợp đồng dữ liệu giữa server và web. Nguồn: docs/SmartWait - Mô hình dữ liệu và API.md, mock/api/*.json

export const TICKET_STATUSES = [
  'WAITING',
  'HELD',
  'CALLED',
  'IN_SERVICE', // chưa dùng trong MVP
  'ABSENT', // chuyển tiếp, lượt quay về WAITING ngay
  'DONE',
  'CANCELLED',
] as const
export type TicketStatus = (typeof TICKET_STATUSES)[number]

export const HOLD_REASONS = ['BUSY_IN_OTHER_ROOM', 'WAITING_FOR_PREREQUISITE'] as const
export type HoldReason = (typeof HOLD_REASONS)[number]

export const JOURNEY_STATUSES = ['IN_PROGRESS', 'DONE'] as const
export type JourneyStatus = (typeof JOURNEY_STATUSES)[number]

/** Thời điểm dạng ISO 8601 có múi giờ, ví dụ 2026-09-21T08:00:00+07:00 */
export type IsoDateTime = string

export interface JourneyTicket {
  id: string
  serviceCode: string
  serviceName: string
  roomCode: string
  roomName: string
  floor: number
  number: number
  status: TicketStatus
  holdReason: HoldReason | null
  peopleAhead: number
  waitMinutes: number
  /** R1: bệnh nhân rảnh và đã xong các dịch vụ phải làm trước */
  ready: boolean
  /** R5: mã dịch vụ phải hoàn tất trước lượt này */
  blockedBy: string[]
  estimatedStartAt: IsoDateTime | null
  estimatedEndAt: IsoDateTime | null
}

/** GET /api/health: thao tác không gắn với dữ liệu cụ thể */
export interface OkResponse {
  ok: true
}

/** Trạng thái trả về khi đọc, bật, tắt hoặc đặt lại mô phỏng (S05) */
export interface SimulationStatus {
  running: boolean
}

/** Phần tử của GET /api/rooms */
export interface RoomSummary {
  code: string
  name: string
  floor: number
  serviceCode: string
}

/** Phiếu chỉ định do HIS cấp. POST /api/orders (F13) trả về phiếu vừa tạo. */
export interface Order {
  code: string
  patient: { code: string; fullName: string }
  services: string[]
}

/** GET /api/journeys/:orderCode và luồng SSE /api/journeys/:orderCode/events */
export interface JourneySnapshot {
  orderCode: string
  patient: { code: string; fullName: string }
  status: JourneyStatus
  computedAt: IsoDateTime
  estimatedFinishAt: IsoDateTime | null
  recommendedTicketId: string | null
  tickets: JourneyTicket[]
}

/** GET /api/rooms/:roomCode/queue và luồng SSE /api/rooms/:roomCode/events */
export interface RoomQueueSnapshot {
  roomCode: string
  roomName: string
  floor: number
  serviceCode: string
  avgMinutes: number
  current: { ticketId: string; number: number; status: TicketStatus; calledAt: IsoDateTime } | null
  held: { ticketId: string; number: number; holdReason: HoldReason; ready: boolean }[]
  waiting: { ticketId: string; number: number; ready: boolean; isPriority: boolean }[]
}

export type ErrorCode =
  | 'INTERNAL'
  | 'NOT_FOUND'
  | 'INVALID_REQUEST'
  | 'ORDER_NOT_FOUND'
  | 'ROOM_NOT_FOUND'
  | 'TICKET_NOT_FOUND'
  | 'INVALID_TRANSITION'
  | 'ROOM_BUSY'
  | 'UNAUTHORIZED'
  | 'AUTH_NOT_CONFIGURED'

export interface ApiError {
  error: { code: ErrorCode; message: string }
}
