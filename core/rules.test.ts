// Số trong test lấy từ ví dụ trong tài liệu, đổi công thức thì phải đổi tài liệu cùng lúc.
import { describe, expect, it } from 'vitest'
import rulesFile from '../mock/service-rules.json' with { type: 'json' }
import { blockedBy, isReady, travelMinutes, waitMinutes, type OwnTicket } from './rules.ts'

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
