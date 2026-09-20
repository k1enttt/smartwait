// Tình huống giữ chỗ (R1 rút gọn + R3), mục 5 tài liệu luồng nghiệp vụ
import { expect, it } from 'vitest'
import * as store from './store.ts'

const ticketOf = (orderCode: string, ticketId: string) =>
  store.journeySnapshot(orderCode).tickets.find((t) => t.id === ticketId)!

/** Phục vụ hết người phía trước mà không gọi tới lượt cần tìm */
function drainBefore(roomCode: string, ticketId: string) {
  while (store.roomSnapshot(roomCode).waiting[0]?.ticketId !== ticketId)
    store.complete(store.callNext(roomCode).current!.ticketId)
}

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
  const [xq, , sa] = ['XQ', 'XN_MAU', 'SA_BUNG'].map((code) =>
    store.startJourney('CD-0001').tickets.find((t) => t.serviceCode === code)!,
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

// R7: vắng mặt, mục 4 tài liệu luồng nghiệp vụ
it('vắng mặt thì lùi lại sau 3 lượt sẵn sàng kế tiếp, số thứ tự giữ nguyên', () => {
  store.reset()
  const roomCode = store
    .listRooms()
    .find((r) => store.roomSnapshot(r.code).waiting.length > 4)!.code
  const called = store.callNext(roomCode).current!

  const room = store.absent(called.ticketId)
  expect(room.current).toBeNull()
  expect(room.waiting.findIndex((w) => w.ticketId === called.ticketId)).toBe(3)
  expect(room.waiting[3]!.number).toBe(called.number) // bệnh nhân vẫn thấy đúng số cũ
})

it('vắng mặt lần thứ 3 thì lượt bị huỷ', () => {
  store.reset()
  const ticket = store.startJourney('CD-0001').tickets[0]!
  for (let lan = 1; lan <= 3; lan++) {
    serveUntil(ticket.roomCode, ticket.id)
    store.absent(ticket.id)
  }
  const after = store.journeySnapshot('CD-0001').tickets.find((t) => t.id === ticket.id)!
  expect(after.status).toBe('CANCELLED')
  expect(store.roomSnapshot(ticket.roomCode).waiting).not.toContainEqual(
    expect.objectContaining({ ticketId: ticket.id }),
  )
})

// R5 nối vào server (T06): lý do giữ chỗ phải nói đúng vì sao
it('lượt chưa đủ thứ tự y khoa bị giữ chỗ với lý do chờ dịch vụ trước', () => {
  store.reset()
  const blocked = store
    .startJourney('CD-0002')
    .tickets.find((t) => t.serviceCode === 'XN_NUOC_TIEU')!
  expect(blocked.blockedBy).toEqual(['SA_BUNG'])
  expect(blocked.ready).toBe(false)

  // Cần một lượt sẵn sàng đứng sau, nếu không thì không ai vượt qua và không ai bị giữ chỗ
  const behind = store.startJourney('CD-0011').tickets.find((t) => t.roomCode === blocked.roomCode)!
  expect(behind.ready).toBe(true)

  let room = store.roomSnapshot(blocked.roomCode)
  while (room.waiting[0]?.ticketId !== blocked.id) {
    store.complete(store.callNext(blocked.roomCode).current!.ticketId)
    room = store.roomSnapshot(blocked.roomCode)
  }

  room = store.callNext(blocked.roomCode)
  expect(room.current?.ticketId).toBe(behind.id)
  expect(room.held).toEqual([
    {
      ticketId: blocked.id,
      number: blocked.number,
      holdReason: 'WAITING_FOR_PREREQUISITE',
      ready: false,
    },
  ])
})

it('giờ dự kiến hoàn tất và thứ tự đề xuất tôn trọng ràng buộc thứ tự (R6, R9)', () => {
  store.reset()
  const j = store.startJourney('CD-0002')
  expect(j.estimatedFinishAt).not.toBeNull()

  const byService = Object.fromEntries(j.tickets.map((t) => [t.serviceCode, t]))
  // Siêu âm bụng phải bắt đầu trước xét nghiệm nước tiểu
  expect(
    byService.SA_BUNG!.estimatedStartAt!.localeCompare(byService.XN_NUOC_TIEU!.estimatedStartAt!),
  ).toBeLessThan(0)
  // Lượt bị chặn không bao giờ được đề xuất đi tiếp
  expect(j.recommendedTicketId).not.toBe(byService.XN_NUOC_TIEU!.id)
})

// R4 nối vào server (T06): hai con số chỉ server mới biết, core không tự kiểm được
it('người đang trong phòng vẫn tính vào thời gian chờ (con_lai)', () => {
  store.reset()
  const xq = store.startJourney('CD-0001').tickets.find((t) => t.serviceCode === 'XQ')!
  while (store.roomSnapshot(xq.roomCode).waiting.length > 2)
    store.complete(store.callNext(xq.roomCode).current!.ticketId)

  const before = ticketOf('CD-0001', xq.id)
  expect(before.peopleAhead).toBe(1)

  store.callNext(xq.roomCode) // người trước vào phòng: rời hàng chờ nhưng vẫn chiếm phòng
  const after = ticketOf('CD-0001', xq.id)
  expect(after.peopleAhead).toBe(0)
  expect(after.waitMinutes).toBe(before.waitMinutes) // con_lai bù đúng phần vừa rời hàng
})

it('đang ở phòng khác thì chờ ít nhất bằng thời gian còn lại cộng đường đi', () => {
  store.reset()
  const own = store.startJourney('CD-0001').tickets
  const xq = own.find((t) => t.serviceCode === 'XQ')!
  const xn = own.find((t) => t.serviceCode === 'XN_MAU')!

  // Dọn sạch hàng chờ X-quang, để hàng chờ không che mất ràng buộc đi lại
  drainBefore(xq.roomCode, xq.id)
  expect(ticketOf('CD-0001', xq.id).waitMinutes).toBe(0)

  serveUntil(xn.roomCode, xn.id) // bệnh nhân đang trong phòng lấy máu
  // 5 phút lấy máu còn lại + đi bộ tầng 2 sang tầng 1 (2 + 1 mỗi tầng)
  expect(ticketOf('CD-0001', xq.id).waitMinutes).toBe(8)
})
