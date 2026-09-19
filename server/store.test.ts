// Tình huống giữ chỗ (R1 rút gọn + R3), mục 5 tài liệu luồng nghiệp vụ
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

it('bệnh nhân bận ở phòng khác thì được giữ chỗ, rảnh thì được gọi trước', () => {
  store.reset()
  const [xq, , sa] = ['XQ', 'XN_MAU', 'SA_BUNG'].map(
    (code) => store.startJourney('CD-0001').tickets.find((t) => t.serviceCode === code)!,
  )
  // Cần một bệnh nhân khác xếp sau trong phòng siêu âm, để phòng có người gọi thay
  let behind
  for (let i = 2; !behind && i <= 20; i++) {
    const code = `CD-${String(i).padStart(4, '0')}`
    behind = store.startJourney(code).tickets.find((t) => t.roomCode === sa.roomCode)
  }
  expect(behind?.number).toBeGreaterThan(sa.number)

  serveUntil(xq.roomCode, xq.id) // bệnh nhân đang ở phòng X-quang

  // Phòng siêu âm gọi tới lượt bệnh nhân: bị vượt qua và giữ chỗ
  let room = store.roomSnapshot(sa.roomCode)
  while (room.waiting[0]?.ticketId !== sa.id) {
    store.complete(store.callNext(sa.roomCode).current!.ticketId)
    room = store.roomSnapshot(sa.roomCode)
  }
  room = store.callNext(sa.roomCode)
  expect(room.current?.ticketId).not.toBe(sa.id)
  expect(room.held).toEqual([
    { ticketId: sa.id, number: sa.number, holdReason: 'BUSY_IN_OTHER_ROOM', ready: false },
  ])

  // Xong X-quang: lượt giữ chỗ được gọi trước những người đang chờ
  store.complete(xq.id)
  store.complete(room.current!.ticketId)
  expect(store.callNext(sa.roomCode).current?.ticketId).toBe(sa.id)

  expect(() => store.callNext(sa.roomCode)).toThrow(store.ApiFail) // ROOM_BUSY
})
