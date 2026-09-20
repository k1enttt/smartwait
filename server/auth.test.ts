// F20: cửa chặn route nhân viên. Việc kiểm token do Firebase làm, không test ở đây.
import { expect, it } from 'vitest'
import { requireStaff } from './auth.ts'
import { ApiFail } from './store.ts'

const req = (headers = {}, query = {}) => ({ headers, query }) as never

/** Không có biến môi trường Firebase và không có STAFF_AUTH=off: cửa phải đóng */
it('chưa cấu hình thì API nhân viên đóng lại, không tự mở ra', async () => {
  const err = await requireStaff(req()).catch((e: ApiFail) => e)
  expect(err).toBeInstanceOf(ApiFail)
  expect((err as ApiFail).code).toBe('AUTH_NOT_CONFIGURED')
  expect((err as ApiFail).statusCode).toBe(503)
})

it('token gửi lên vẫn bị chặn khi máy chủ chưa cấu hình', async () => {
  const withToken = req({ authorization: 'Bearer abc' }, { token: 'abc' })
  await expect(requireStaff(withToken)).rejects.toBeInstanceOf(ApiFail)
})
