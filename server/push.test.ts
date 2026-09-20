// R8: đúng lúc nào gửi gì. Phần gửi qua mạng không test ở đây.
import { beforeEach, expect, it } from 'vitest'
import { noticesFor, resetNotices } from './push.ts'
import * as store from './store.ts'

const bodies = (orderCode: string) =>
  noticesFor(store.journeySnapshot(orderCode)).map((n) => n.body)

beforeEach(() => {
  store.reset()
  resetNotices()
})

it('lần đầu chỉ báo sắp đến lượt, không báo chuyển trạng thái', () => {
  store.startJourney('CD-0001')
  const first = bodies('CD-0001')
  expect(first.every((b) => b.startsWith('Còn khoảng'))).toBe(true)
  expect(bodies('CD-0001')).toEqual([]) // gọi lại ngay: không có gì mới, không gửi lại
})

it('được gọi, lỡ lượt rồi được gọi lại đều có thông báo', () => {
  const t = store.startJourney('CD-0001').tickets[0]!
  bodies('CD-0001')

  while (store.roomSnapshot(t.roomCode).current?.ticketId !== t.id) {
    const called = store.callNext(t.roomCode).current!
    if (called.ticketId !== t.id) store.complete(called.ticketId)
  }
  expect(bodies('CD-0001')).toContain(`Mời vào phòng ${t.roomName}, số ${t.number}`)

  store.absent(t.id)
  const afterAbsent = bodies('CD-0001')
  expect(afterAbsent).toContain(`Bạn đã lỡ lượt ở ${t.roomName}, đã được xếp lại hàng`)
  // Lỡ lượt rồi thì lần tới lượt sau vẫn phải được báo lại
  expect(afterAbsent.some((b) => b.startsWith('Còn khoảng'))).toBe(true)
})

it('đang trong phòng thì không báo sắp đến lượt ở phòng khác', () => {
  const own = store.startJourney('CD-0001').tickets
  const first = own[0]!
  resetNotices() // bỏ qua loạt báo ban đầu để chỉ xét phần sau

  while (store.roomSnapshot(first.roomCode).current?.ticketId !== first.id) {
    const called = store.callNext(first.roomCode).current!
    if (called.ticketId !== first.id) store.complete(called.ticketId)
  }
  expect(bodies('CD-0001').some((b) => b.startsWith('Còn khoảng'))).toBe(false)
})

it('xong hết mọi lượt thì báo hoàn tất, chỉ một lần', () => {
  const own = store.startJourney('CD-0001').tickets
  for (const t of own) {
    while (store.roomSnapshot(t.roomCode).current?.ticketId !== t.id) {
      const called = store.callNext(t.roomCode).current!
      if (called.ticketId !== t.id) store.complete(called.ticketId)
    }
    store.complete(t.id)
  }
  expect(bodies('CD-0001')).toContain('Bạn đã hoàn tất cận lâm sàng, mời quay lại bác sĩ')
  expect(bodies('CD-0001')).toEqual([])
})
