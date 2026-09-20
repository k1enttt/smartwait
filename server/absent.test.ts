// R7 vắng mặt, mục 4 tài liệu luồng nghiệp vụ
import { expect, it } from 'vitest'
import * as store from './store.ts'

/** Gọi và hoàn tất liên tục ở một phòng cho tới khi gọi trúng lượt cần tìm */
function serveUntil(roomCode: string, ticketId: string) {
  for (;;) {
    const room = store.callNext(roomCode)
    if (room.current?.ticketId === ticketId) return
    store.complete(room.current!.ticketId)
  }
}

it('vắng mặt thì lùi lại sau 3 lượt kế tiếp, số thứ tự giữ nguyên', () => {
  store.reset()
  const room = store.listRooms().find((r) => store.roomSnapshot(r.code).waiting.length >= 5)!
  const before = store.roomSnapshot(room.code).waiting.map((w) => w.ticketId)

  const called = store.callNext(room.code).current!
  expect(called.ticketId).toBe(before[0])
  const after = store.absent(called.ticketId).waiting

  expect(after.map((w) => w.ticketId).indexOf(called.ticketId)).toBe(3)
  expect(after.slice(0, 3).map((w) => w.ticketId)).toEqual(before.slice(1, 4))
  expect(after[3].number).toBe(called.number) // bệnh nhân vẫn cầm đúng số đã bốc
  expect(store.roomSnapshot(room.code).current).toBeNull()
})

it('vắng lần thứ 3 thì lượt bị huỷ', () => {
  store.reset()
  const t = store.startJourney('CD-0001').tickets[0]
  for (let lan = 1; lan <= 3; lan++) {
    serveUntil(t.roomCode, t.id)
    store.absent(t.id)
  }
  const after = store.journeySnapshot('CD-0001').tickets.find((x) => x.id === t.id)!
  expect(after.status).toBe('CANCELLED')
  expect(store.roomSnapshot(t.roomCode).waiting.map((w) => w.ticketId)).not.toContain(t.id)
})

it('chỉ báo vắng được lượt đang được gọi', () => {
  store.reset()
  const t = store.startJourney('CD-0002').tickets[0]
  expect(() => store.absent(t.id)).toThrow(store.ApiFail) // INVALID_TRANSITION
  expect(() => store.absent('khong-co-that')).toThrow(store.ApiFail) // TICKET_NOT_FOUND
})
