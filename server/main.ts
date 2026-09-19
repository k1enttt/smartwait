import Fastify, { type FastifyError } from 'fastify'
import type { ApiError, OkResponse } from '../core/types.ts'
import { publishAll, subscribe } from './sse.ts'
import * as store from './store.ts'

const app = Fastify({ logger: true })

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

app.setNotFoundHandler((req, reply) => {
  reply.code(404).send(fail('NOT_FOUND', `Không có đường dẫn ${req.method} ${req.url}`))
})

type OrderParams = { Params: { orderCode: string } }
type RoomParams = { Params: { roomCode: string } }

/** Chạy thao tác thay đổi dữ liệu rồi đẩy dữ liệu mới xuống mọi luồng SSE */
const mutate = <T>(fn: () => T) => {
  const result = fn()
  publishAll()
  return result
}

const ok: OkResponse = { ok: true }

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
app.get<OrderParams>('/api/journeys/:orderCode', async (req) =>
  store.journeySnapshot(req.params.orderCode),
)
app.get<OrderParams>('/api/journeys/:orderCode/events', (req, reply) => {
  const { orderCode } = req.params
  subscribe(req, reply, `journey:${orderCode}`, () => store.journeySnapshot(orderCode))
})

app.get('/api/rooms', async () => store.listRooms())
app.get<RoomParams>('/api/rooms/:roomCode/queue', async (req) =>
  store.roomSnapshot(req.params.roomCode),
)
app.get<RoomParams>('/api/rooms/:roomCode/events', (req, reply) => {
  const { roomCode } = req.params
  subscribe(req, reply, `room:${roomCode}`, () => store.roomSnapshot(roomCode))
})
app.post<RoomParams>('/api/rooms/:roomCode/call-next', async (req) =>
  mutate(() => store.callNext(req.params.roomCode)),
)
app.post<{ Params: { ticketId: string } }>('/api/tickets/:ticketId/complete', async (req) =>
  mutate(() => store.complete(req.params.ticketId)),
)
app.post('/api/simulation/reset', async () => mutate(() => (store.reset(), ok)))

await app.listen({ port: Number(process.env.PORT ?? 3000), host: '0.0.0.0' })
