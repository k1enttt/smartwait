import fastifyStatic from '@fastify/static'
import Fastify, { type FastifyError } from 'fastify'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import type { PushSubscription } from 'web-push'
import type { ApiError, OkResponse, SimulationStatus } from '../core/types.ts'
import { bookableServiceCodes, createOrder } from './adapters.ts'
import { internalToken, requireStaff } from './auth.ts'
import * as push from './push.ts'
import { publishAll, subscribe } from './sse.ts'
import * as simulate from './simulate.ts'
import * as store from './store.ts'

const app = Fastify({
  logger: {
    serializers: {
      // Token của nhân viên đi qua query vì EventSource không đặt được header (F20).
      // Không để nó rơi vào log: log trên Render giữ lại, mà token còn hiệu lực khoảng một giờ.
      req: (req) => ({
        method: req.method,
        url: req.url.replace(/([?&]token=)[^&]*/, '$1***'),
        remoteAddress: req.ip,
      }),
    },
  },
})

const fail = (code: ApiError['error']['code'], message: string): ApiError => ({
  error: { code, message },
})

app.setErrorHandler((err: FastifyError, req, reply) => {
  if (err instanceof store.ApiFail)
    return reply.code(err.statusCode).send(fail(err.code, err.message))
  // Lỗi 4xx của Fastify: sai schema, JSON hỏng, sai Content-Type...
  if (err.statusCode && err.statusCode < 500)
    return reply.code(err.statusCode).send(fail('INVALID_REQUEST', err.message))
  req.log.error(err)
  reply.code(500).send(fail('INTERNAL', 'Lỗi máy chủ, vui lòng thử lại'))
})

// Bản build của web (có sau `npm run build`); khi phát triển thì Vite phục vụ phần này
const webDist = join(import.meta.dirname, '../web/dist')
const hasWeb = existsSync(join(webDist, 'index.html'))
if (hasWeb) await app.register(fastifyStatic, { root: webDist, wildcard: false })

app.setNotFoundHandler((req, reply) => {
  // Đường dẫn của web (ví dụ /journey/CD-0001) do React Router xử lý, trả index.html
  if (hasWeb && !req.url.startsWith('/api')) return reply.sendFile('index.html')
  reply.code(404).send(fail('NOT_FOUND', `Không có đường dẫn ${req.method} ${req.url}`))
})

type OrderParams = { Params: { orderCode: string } }
type RoomParams = { Params: { roomCode: string } }

/** Chạy thao tác thay đổi dữ liệu, đẩy dữ liệu mới xuống mọi luồng SSE rồi gửi thông báo (R8) */
const mutate = <T>(fn: () => T) => {
  const result = fn()
  publishAll()
  push.notifyAll(store.journeySnapshot)
  return result
}

const ok: OkResponse = { ok: true }

/** F20: route của S04, S05, S06. Bệnh nhân (S01–S03) không đăng nhập, không qua đây. */
const staffOnly = { preHandler: requireStaff }

app.get('/api/health', async () => ok)

app.post<{ Body: { orderCode: string } }>(
  '/api/journeys',
  {
    schema: {
      body: {
        type: 'object',
        required: ['orderCode'],
        properties: { orderCode: { type: 'string', minLength: 1, maxLength: 32 } },
      },
    },
  },
  async (req) => mutate(() => store.startJourney(req.body.orderCode.trim().toUpperCase())),
)
app.post<{ Body: { patientName: string; services: string[] } }>(
  '/api/orders',
  {
    ...staffOnly,
    schema: {
      body: {
        type: 'object',
        required: ['patientName', 'services'],
        properties: {
          // pattern: tên toàn khoảng trắng lọt qua minLength rồi trim thành rỗng
          patientName: { type: 'string', minLength: 1, maxLength: 100, pattern: '\\S' },
          // Phiếu phải có ít nhất một dịch vụ, không trùng nhau, và phải là dịch vụ có phòng làm
          services: {
            type: 'array',
            minItems: 1,
            uniqueItems: true,
            items: { type: 'string', enum: bookableServiceCodes },
          },
        },
      },
    },
  },
  // Tạo phiếu chưa sinh lượt nào nên không có gì để đẩy xuống SSE; bốc số là bước sau
  async (req) => createOrder(req.body.patientName.trim(), req.body.services),
)
app.get<OrderParams>('/api/journeys/:orderCode', async (req) =>
  store.journeySnapshot(req.params.orderCode),
)
app.get('/api/push/public-key', async () => ({ publicKey: push.publicKey }))
app.post<OrderParams & { Body: PushSubscription }>(
  '/api/journeys/:orderCode/push-subscriptions',
  {
    schema: {
      body: {
        type: 'object',
        required: ['endpoint', 'keys'],
        properties: {
          endpoint: { type: 'string', minLength: 1 },
          keys: {
            type: 'object',
            required: ['p256dh', 'auth'],
            properties: { p256dh: { type: 'string' }, auth: { type: 'string' } },
          },
        },
      },
    },
  },
  async (req) => {
    store.journeySnapshot(req.params.orderCode) // mã phiếu sai thì 404, không nhận đăng ký
    push.subscribe(req.params.orderCode, req.body)
    return ok
  },
)
app.get<OrderParams>('/api/journeys/:orderCode/events', (req, reply) => {
  const { orderCode } = req.params
  subscribe(req, reply, `journey:${orderCode}`, () => store.journeySnapshot(orderCode))
})

app.get('/api/rooms', staffOnly, async () => store.listRooms())
app.get<RoomParams>('/api/rooms/:roomCode/queue', staffOnly, async (req) =>
  store.roomSnapshot(req.params.roomCode),
)
app.get<RoomParams>('/api/rooms/:roomCode/events', staffOnly, (req, reply) => {
  const { roomCode } = req.params
  subscribe(req, reply, `room:${roomCode}`, () => store.roomSnapshot(roomCode))
})
app.post<RoomParams>('/api/rooms/:roomCode/call-next', staffOnly, async (req) =>
  mutate(() => store.callNext(req.params.roomCode)),
)
app.post<{ Params: { ticketId: string } }>(
  '/api/tickets/:ticketId/complete',
  staffOnly,
  async (req) => mutate(() => store.complete(req.params.ticketId)),
)
app.post<{ Params: { ticketId: string } }>(
  '/api/tickets/:ticketId/absent',
  staffOnly,
  async (req) => mutate(() => store.absent(req.params.ticketId)),
)
const simulationStatus = (): SimulationStatus => ({ running: simulate.isRunning() })

app.get('/api/simulation', staffOnly, async () => simulationStatus())
app.post('/api/simulation/start', staffOnly, async () => {
  await simulate.start(internalToken)
  return simulationStatus()
})
app.post('/api/simulation/stop', staffOnly, async () => {
  simulate.stop()
  return simulationStatus()
})
app.post('/api/simulation/reset', staffOnly, async () =>
  mutate(() => {
    simulate.stop()
    store.reset()
    push.resetNotices()
    return simulationStatus()
  }),
)

await app.listen({ port: Number(process.env.PORT ?? 3000), host: '0.0.0.0' })
