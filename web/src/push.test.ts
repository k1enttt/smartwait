// Khoá VAPID sai một byte là trình duyệt từ chối đăng ký, mà lỗi chỉ hiện trên máy thật.
import { expect, it } from 'vitest'
import { decodeKey } from './push.ts'

// Khoá công khai mẫu do web-push sinh ra: base64url, không có dấu '=' ở cuối
const PUBLIC_KEY =
  'BKr1qM5e63aCqTcLdD8M61wYk0lWJTJK1UeZumURrWAcpO2Q8rhKCi4CsnkPlOzMsDcMBucRlBmzpYWxaomh-ss'

it('khoá VAPID đổi thành đúng 65 byte của một điểm EC', () => {
  const key = decodeKey(PUBLIC_KEY)
  expect(key).toHaveLength(65)
  expect(key[0]).toBe(4) // 0x04: điểm chưa nén, đúng dạng P-256 trình duyệt đòi
})

it('ký tự riêng của base64url được đổi về base64 chuẩn', () => {
  // '-' và '_' là chỗ base64url khác base64; để nguyên thì atob ném lỗi
  expect(() => decodeKey('a-b_cd')).not.toThrow()
  expect(decodeKey('a-b_cd')).toEqual(decodeKey('a+b/cd'))
})
