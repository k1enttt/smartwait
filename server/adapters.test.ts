// F13: phiếu bác sĩ tạo phải đi qua đúng HIS giả lập, không có đường riêng
import { expect, it } from 'vitest'
import { createOrder, getOrder } from './adapters.ts'
import * as store from './store.ts'

it('phiếu mới có mã riêng, tra lại được và không đè phiếu mẫu', () => {
  const a = createOrder('Bệnh nhân thử A', ['XQ', 'XN_MAU'])
  const b = createOrder('Bệnh nhân thử B', ['SA_BUNG'])

  expect(a.code).not.toBe(b.code)
  expect(getOrder(a.code)?.services).toEqual(['XQ', 'XN_MAU'])
  expect(getOrder('CD-0001')?.patient.fullName).toBe('Huỳnh Ngọc Mai')
})

it('phiếu mới bốc được số như phiếu mẫu', () => {
  store.reset()
  const order = createOrder('Bệnh nhân thử C', ['XQ', 'SA_BUNG'])
  const journey = store.startJourney(order.code)

  expect(journey.patient.fullName).toBe('Bệnh nhân thử C')
  expect(journey.tickets.map((t) => t.serviceCode).sort()).toEqual(['SA_BUNG', 'XQ'])
})
