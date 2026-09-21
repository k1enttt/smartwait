// Giữ mock/api/*.json khớp với core/types.ts.
// Cấu trúc (tên trường, kiểu) do `npm run typecheck` kiểm; giá trị enum do test bên dưới kiểm,
// vì TypeScript đọc chuỗi trong JSON là `string`, không phải literal.
import { describe, expect, it } from 'vitest'
import journeyMock from '../mock/api/journey-CD-0001.json'
import roomMock from '../mock/api/room-T3-SA01.json'
import simulationMock from '../mock/api/simulation.json'
import {
  HOLD_REASONS,
  JOURNEY_STATUSES,
  TICKET_STATUSES,
  type JourneySnapshot,
  type RoomQueueSnapshot,
  type SimulationStatus,
} from './types.ts'

/** Nới các union chuỗi thành `string` để so cấu trúc với dữ liệu JSON */
type Loose<T> = T extends string
  ? string
  : T extends (infer U)[]
    ? Loose<U>[]
    : T extends object
      ? { [K in keyof T]: Loose<T[K]> }
      : T

const journey: Loose<JourneySnapshot> = journeyMock
const room: Loose<RoomQueueSnapshot> = roomMock
const simulation: Loose<SimulationStatus> = simulationMock

const oneOf = (values: readonly string[], value: string | null) =>
  expect(values, `giá trị lạ: ${value}`).toContain(value)

describe('mock/api khớp hợp đồng dữ liệu', () => {
  it('journey-CD-0001.json', () => {
    oneOf(JOURNEY_STATUSES, journey.status)
    for (const t of journey.tickets) {
      oneOf(TICKET_STATUSES, t.status)
      if (t.holdReason !== null) oneOf(HOLD_REASONS, t.holdReason)
    }
    expect(journey.tickets.map((t) => t.id)).toContain(journey.recommendedTicketId)
  })

  it('room-T3-SA01.json', () => {
    if (room.current) oneOf(TICKET_STATUSES, room.current.status)
    for (const h of room.held) oneOf(HOLD_REASONS, h.holdReason)
  })

  it('simulation.json', () => {
    expect(simulation.running).toBe(false)
  })
})
