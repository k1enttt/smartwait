// F20: chỉ nhân viên mới gọi được API của S04, S05, S06.
// Server không giữ mật khẩu, chỉ kiểm ID token do Firebase Authentication cấp.
import { cert, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import type { FastifyRequest } from 'fastify'
import { ApiFail } from './store.ts'

const projectId = process.env.FIREBASE_PROJECT_ID
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL
// Khoá riêng nằm trên một dòng trong .env, xuống dòng được ghi thành \n
const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n')
const configured = Boolean(projectId && clientEmail && privateKey)

/**
 * Tắt hẳn kiểm đăng nhập để chạy thử trên máy mình. Phải ghi rõ `STAFF_AUTH=off`:
 * thiếu cấu hình Firebase thì API nhân viên đóng lại, không tự mở ra.
 */
const disabled = process.env.STAFF_AUTH === 'off'

if (configured) initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) })
else if (disabled)
  console.warn('[auth] STAFF_AUTH=off — màn hình nhân viên đang mở cho bất kỳ ai vào được')
else console.warn('[auth] Chưa cấu hình Firebase — API nhân viên sẽ trả 503. Xem README.')

/** EventSource không đặt được header nên luồng SSE của nhân viên nhận token qua query */
const tokenOf = (req: FastifyRequest) => {
  const header = req.headers.authorization
  if (header?.startsWith('Bearer ')) return header.slice(7)
  return (req.query as { token?: string } | undefined)?.token
}

/** Chặn trước mọi route của nhân viên. Dùng làm `preHandler` của Fastify. */
export async function requireStaff(req: FastifyRequest) {
  if (disabled) return
  if (!configured)
    throw new ApiFail(503, 'AUTH_NOT_CONFIGURED', 'Máy chủ chưa cấu hình đăng nhập nhân viên')

  const token = tokenOf(req)
  if (!token) throw new ApiFail(401, 'UNAUTHORIZED', 'Cần đăng nhập để dùng màn hình nhân viên')
  try {
    await getAuth().verifyIdToken(token)
  } catch {
    // Không nói rõ sai ở đâu (F20): token hỏng, hết hạn hay sai project đều cùng một câu
    throw new ApiFail(401, 'UNAUTHORIZED', 'Phiên đăng nhập không hợp lệ, vui lòng đăng nhập lại')
  }
}
