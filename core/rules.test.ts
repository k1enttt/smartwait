// Số trong test lấy từ ví dụ trong tài liệu, đổi công thức thì phải đổi tài liệu cùng lúc.
import { describe, expect, it } from 'vitest'
import rulesFile from '../mock/service-rules.json' with { type: 'json' }
import {
  blockedBy,
  isReady,
  recommendOrder,
  roomAlert,
  schedule,
  travelMinutes,
  waitMinutes,
  type OwnTicket,
  type PlanTicket,
  type RoomState,
} from './rules.ts'

const TRAVEL = { base: 2, perFloor: 1 } // mock/hospital-map.json
const rules = rulesFile.rules

/** Dựng các lượt của một phiếu chỉ định; mặc định mọi lượt đang chờ. */
const journey = (...services: (string | [string, OwnTicket['status']])[]): OwnTicket[] =>
  services.map((s) => {
    const [serviceCode, status] = typeof s === 'string' ? [s, 'WAITING' as const] : s
    return { id: `t-${serviceCode}`, serviceCode, status }
  })

const ticket = (own: OwnTicket[], serviceCode: string) =>
  own.find((o) => o.serviceCode === serviceCode)!

describe('R4 thời gian chờ', () => {
  it('phòng trống: số người phía trước × thời gian trung bình', () => {
    // Ví dụ mục 5 tài liệu luồng nghiệp vụ: CD-0001 lúc 8:00
    const empty = { inServiceMinutes: null }
    expect(waitMinutes({ avgMinutes: 4, floor: 1, peopleAhead: 3, ...empty }, null, TRAVEL)).toBe(
      12,
    )
    expect(waitMinutes({ avgMinutes: 5, floor: 2, peopleAhead: 8, ...empty }, null, TRAVEL)).toBe(
      40,
    )
    expect(waitMinutes({ avgMinutes: 10, floor: 3, peopleAhead: 5, ...empty }, null, TRAVEL)).toBe(
      50,
    )
  })

  it('cộng thời gian còn lại của người đang trong phòng', () => {
    // X-quang: một lượt 4 phút, người trong phòng đã làm 1 phút, không ai chờ
    expect(
      waitMinutes({ avgMinutes: 4, floor: 1, peopleAhead: 0, inServiceMinutes: 1 }, null, TRAVEL),
    ).toBe(3)
  })

  it('người trong phòng làm quá giờ thì thời gian còn lại là 0, không âm', () => {
    expect(
      waitMinutes({ avgMinutes: 4, floor: 1, peopleAhead: 1, inServiceMinutes: 9 }, null, TRAVEL),
    ).toBe(4)
  })

  it('đang làm ở phòng khác: không sớm hơn lúc đi bộ tới nơi', () => {
    // Ví dụ mục 2 tài liệu công thức: đang lấy máu ở tầng 2, còn 3 phút
    const busy = { floor: 2, remainingMinutes: 3 }
    const xquang = { avgMinutes: 4, floor: 1, peopleAhead: 0, inServiceMinutes: 1 }
    const sieuAm = { avgMinutes: 10, floor: 3, peopleAhead: 1, inServiceMinutes: 6 }
    expect(waitMinutes(xquang, busy, TRAVEL)).toBe(6) // hàng chờ 3, tới nơi sớm nhất 3 + 3
    expect(waitMinutes(sieuAm, busy, TRAVEL)).toBe(14) // hàng chờ 14 vẫn lâu hơn 6
  })

  it('đi bộ: 2 phút cộng 1 phút mỗi tầng chênh lệch', () => {
    expect(travelMinutes(2, 2, TRAVEL)).toBe(2)
    expect(travelMinutes(3, 1, TRAVEL)).toBe(4)
  })
})

describe('R5 ràng buộc thứ tự y khoa', () => {
  it('CD-0002: siêu âm bụng phải xong trước xét nghiệm nước tiểu', () => {
    const own = journey('XN_MAU', 'SA_BUNG', 'XN_NUOC_TIEU')
    expect(blockedBy('XN_NUOC_TIEU', own, rules)).toEqual(['SA_BUNG'])
    expect(blockedBy('SA_BUNG', own, rules)).toEqual([])
    expect(blockedBy('XN_MAU', own, rules)).toEqual([])
  })

  it('CD-0003: nội soi phải làm sau mọi dịch vụ khác trong phiếu', () => {
    const own = journey('XN_MAU', 'SA_BUNG', 'NOI_SOI_DD')
    expect(blockedBy('NOI_SOI_DD', own, rules).sort()).toEqual(['SA_BUNG', 'XN_MAU'])
  })

  it('chỉ áp dụng khi phiếu có cả hai dịch vụ', () => {
    expect(blockedBy('XN_NUOC_TIEU', journey('XN_NUOC_TIEU'), rules)).toEqual([])
  })

  it('dịch vụ phải làm trước đã hoàn tất thì hết chặn', () => {
    const own = journey('XN_NUOC_TIEU', ['SA_BUNG', 'DONE'])
    expect(blockedBy('XN_NUOC_TIEU', own, rules)).toEqual([])
  })

  it('lượt đã huỷ không chặn, tránh kẹt vĩnh viễn', () => {
    const own = journey('XN_NUOC_TIEU', ['SA_BUNG', 'CANCELLED'])
    expect(blockedBy('XN_NUOC_TIEU', own, rules)).toEqual([])
  })
})

describe('R1 lượt sẵn sàng', () => {
  it('sẵn sàng khi rảnh và không bị chặn', () => {
    const own = journey('XN_MAU', 'SA_BUNG', 'XQ')
    expect(isReady(ticket(own, 'XQ'), own, rules)).toBe(true)
  })

  it('không sẵn sàng khi đang được gọi ở phòng khác', () => {
    const own = journey(['XN_MAU', 'CALLED'], 'SA_BUNG', 'XQ')
    expect(isReady(ticket(own, 'XQ'), own, rules)).toBe(false)
    expect(isReady(ticket(own, 'XN_MAU'), own, rules)).toBe(true) // chính lượt đang gọi
  })

  it('không sẵn sàng khi còn dịch vụ phải làm trước', () => {
    const own = journey('XN_MAU', 'SA_BUNG', 'XN_NUOC_TIEU')
    expect(isReady(ticket(own, 'XN_NUOC_TIEU'), own, rules)).toBe(false)
  })
})

/** Một lượt đủ số liệu để xếp thứ tự; mặc định đang chờ, không phải làm sớm */
const plan = (serviceCode: string, over: Partial<PlanTicket> = {}): PlanTicket => ({
  id: `t-${serviceCode}`,
  serviceCode,
  status: 'WAITING',
  floor: 1,
  avgMinutes: 5,
  waitMinutes: 0,
  doEarly: false,
  ...over,
})

const codes = (tickets: PlanTicket[]) => tickets.map((t) => t.serviceCode)

describe('R6 đề xuất phòng tiếp theo', () => {
  it('chọn lượt chờ ít nhất trước', () => {
    const xq = plan('XQ', { floor: 1, avgMinutes: 4, waitMinutes: 12 })
    const mau = plan('XN_MAU', { floor: 2, avgMinutes: 5, waitMinutes: 40, doEarly: true })
    const sa = plan('SA_BUNG', { floor: 3, avgMinutes: 10, waitMinutes: 50 })
    expect(codes(recommendOrder([mau, sa, xq], 1, TRAVEL, rules))).toEqual([
      'XQ',
      'XN_MAU',
      'SA_BUNG',
    ])
  })

  it('CD-0002: siêu âm bụng xếp trước nước tiểu dù nước tiểu chờ ít nhất', () => {
    const nuocTieu = plan('XN_NUOC_TIEU', { floor: 2, avgMinutes: 3, waitMinutes: 2 })
    const sa = plan('SA_BUNG', { floor: 3, avgMinutes: 10, waitMinutes: 30 })
    const mau = plan('XN_MAU', { floor: 2, avgMinutes: 5, waitMinutes: 20, doEarly: true })
    expect(codes(recommendOrder([nuocTieu, sa, mau], 1, TRAVEL, rules))).toEqual([
      'XN_MAU',
      'SA_BUNG',
      'XN_NUOC_TIEU',
    ])
  })

  it('lượt đang giữ chỗ đi trước dù chờ lâu hơn', () => {
    const giuCho = plan('SA_BUNG', { status: 'HELD', floor: 3, waitMinutes: 30 })
    const xq = plan('XQ', { floor: 1, waitMinutes: 5 })
    expect(codes(recommendOrder([xq, giuCho], 1, TRAVEL, rules))).toEqual(['SA_BUNG', 'XQ'])
  })

  it('chênh dưới 2 phút thì ưu tiên dịch vụ nên làm sớm', () => {
    const mau = plan('XN_MAU', { floor: 2, waitMinutes: 11, doEarly: true })
    const xq = plan('XQ', { floor: 2, waitMinutes: 10 })
    expect(codes(recommendOrder([xq, mau], 2, TRAVEL, rules))).toEqual(['XN_MAU', 'XQ'])
  })

  it('hoà và cùng mức ưu tiên thì chọn phòng gần hơn', () => {
    const gan = plan('XQ', { floor: 1, waitMinutes: 10 })
    const xa = plan('DIEN_TIM', { floor: 5, waitMinutes: 9 })
    expect(codes(recommendOrder([xa, gan], 1, TRAVEL, rules))).toEqual(['XQ', 'DIEN_TIM'])
  })

  it('kết quả không đổi khi đảo thứ tự đầu vào', () => {
    // Ba lượt chênh nhau 1 phút: hoà phải tính theo lượt chờ ít nhất, không so từng cặp
    const xa = plan('DIEN_TIM', { floor: 5, waitMinutes: 9 })
    const gan = plan('XQ', { floor: 1, waitMinutes: 10 })
    const xaHon = plan('SA_BUNG', { floor: 1, waitMinutes: 11 })
    expect(codes(recommendOrder([xa, gan, xaHon], 1, TRAVEL, rules))[0]).toBe('XQ')
    expect(codes(recommendOrder([xaHon, gan, xa], 1, TRAVEL, rules))[0]).toBe('XQ')
  })

  it('bỏ qua lượt đã hoàn tất và đã huỷ', () => {
    const xong = plan('XN_MAU', { status: 'DONE' })
    const huy = plan('SA_BUNG', { status: 'CANCELLED' })
    const xq = plan('XQ', { waitMinutes: 12 })
    expect(codes(recommendOrder([xong, huy, xq], 1, TRAVEL, rules))).toEqual(['XQ'])
  })
})

describe('R9 giờ dự kiến hoàn tất', () => {
  it('CD-0001 bắt đầu 8:00 ở tầng 1 thì xong sau 60 phút, đúng 9:00', () => {
    const xq = plan('XQ', { floor: 1, avgMinutes: 4, waitMinutes: 12 })
    const mau = plan('XN_MAU', { floor: 2, avgMinutes: 5, waitMinutes: 40, doEarly: true })
    const sa = plan('SA_BUNG', { floor: 3, avgMinutes: 10, waitMinutes: 50 })
    const order = recommendOrder([mau, sa, xq], 1, TRAVEL, rules)
    expect(schedule(order, 1, TRAVEL)).toEqual([
      { ticketId: 't-XQ', startMinutes: 12, endMinutes: 16 },
      { ticketId: 't-XN_MAU', startMinutes: 40, endMinutes: 45 },
      { ticketId: 't-SA_BUNG', startMinutes: 50, endMinutes: 60 },
    ])
  })

  it('hàng chờ trống thì thời gian đi bộ quyết định', () => {
    const xq = plan('XQ', { floor: 1, avgMinutes: 4 })
    const mri = plan('MRI', { floor: 5, avgMinutes: 30 })
    expect(schedule([xq, mri], 1, TRAVEL)).toEqual([
      { ticketId: 't-XQ', startMinutes: 2, endMinutes: 6 },
      { ticketId: 't-MRI', startMinutes: 12, endMinutes: 42 },
    ])
  })
})

describe('F14 cảnh báo phòng', () => {
  const THRESHOLDS = { overloadedMinutes: 45, idleMinutes: 15 } // mục 6 tài liệu luồng nghiệp vụ
  const alert = (room: Partial<RoomState>) =>
    roomAlert({ waitMinutes: 0, waiting: 0, minutesSinceLastCall: 0, ...room }, THRESHOLDS)

  it('phòng chạy bình thường thì không cảnh báo', () => {
    expect(alert({ waitMinutes: 20, waiting: 4, minutesSinceLastCall: 3 })).toBe(null)
  })

  it('chờ quá ngưỡng thì báo quá tải', () => {
    expect(alert({ waitMinutes: 60, waiting: 6, minutesSinceLastCall: 2 })).toBe('OVERLOADED')
    expect(alert({ waitMinutes: 45, waiting: 6, minutesSinceLastCall: 2 })).toBe('OVERLOADED')
    expect(alert({ waitMinutes: 44, waiting: 6, minutesSinceLastCall: 2 })).toBe(null)
  })

  it('có người chờ mà lâu không gọi thì báo đứng yên', () => {
    expect(alert({ waitMinutes: 30, waiting: 8, minutesSinceLastCall: 20 })).toBe('IDLE')
  })

  it('phòng chưa gọi lần nào thì chưa báo, dù đã có hàng chờ', () => {
    // Nạp lại dữ liệu là mọi phòng rơi vào trạng thái này
    expect(alert({ waitMinutes: 30, waiting: 8, minutesSinceLastCall: null })).toBe(null)
  })

  it('phòng trống thì không gọi ai vẫn là bình thường', () => {
    expect(alert({ waitMinutes: 0, waiting: 0, minutesSinceLastCall: 180 })).toBe(null)
  })

  it('vừa đông vừa không gọi thì báo đứng yên, vì đó là nguyên nhân', () => {
    expect(alert({ waitMinutes: 90, waiting: 12, minutesSinceLastCall: 30 })).toBe('IDLE')
  })
})
