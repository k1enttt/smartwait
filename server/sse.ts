// Server-Sent Events: mỗi kênh là một URL, gửi toàn bộ dữ liệu mới mỗi lần thay đổi.
import type { ServerResponse } from 'node:http'
import type { FastifyReply, FastifyRequest } from 'fastify'

interface Channel {
  snapshot: () => unknown
  clients: Set<ServerResponse>
}
const channels = new Map<string, Channel>()

const send = (res: ServerResponse, data: unknown) => res.write(`data: ${JSON.stringify(data)}\n\n`)

export function subscribe(
  req: FastifyRequest,
  reply: FastifyReply,
  key: string,
  snapshot: () => unknown,
) {
  const first = snapshot() // ném lỗi 404 trước khi mở luồng
  reply.hijack()
  const res = reply.raw
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  })
  send(res, first)
  const channel = channels.get(key) ?? { snapshot, clients: new Set() }
  channels.set(key, channel)
  channel.clients.add(res)
  req.raw.on('close', () => {
    channel.clients.delete(res)
    if (channel.clients.size === 0) channels.delete(key)
  })
}

// ponytail: gửi lại mọi kênh đang mở sau mỗi thay đổi; lọc theo phòng bị ảnh hưởng nếu số kết nối lớn.
export function publishAll() {
  for (const [key, { snapshot, clients }] of channels) {
    let data: unknown
    try {
      data = snapshot()
    } catch {
      channels.delete(key) // ví dụ phiếu không còn sau khi reset
      clients.forEach((res) => res.end())
      continue
    }
    clients.forEach((res) => send(res, data))
  }
}

// Giữ kết nối để proxy (Render) không cắt luồng đang rảnh
setInterval(() => {
  for (const { clients } of channels.values()) clients.forEach((res) => res.write(': ping\n\n'))
}, 25_000).unref()
