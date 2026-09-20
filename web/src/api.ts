// Gọi API theo docs/SmartWait - Quy ước response API.md
import { useEffect, useState } from 'react'
import type { ApiError, TicketStatus } from '../../core/types.ts'

export class ApiRequestError extends Error {
  constructor(
    readonly code: ApiError['error']['code'],
    message: string,
  ) {
    super(message)
  }
}

export async function api<T>(method: 'GET' | 'POST', url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: body === undefined ? undefined : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  if (!res.ok) {
    const { error } = (await res.json()) as ApiError
    throw new ApiRequestError(error.code, error.message)
  }
  return res.json() as Promise<T>
}

/**
 * Mở luồng SSE, trả về dữ liệu mới nhất.
 * `failed`: server từ chối luồng (ví dụ mã không tồn tại). Rớt mạng thì EventSource tự kết nối lại.
 */
export function useSse<T>(url: string) {
  const [data, setData] = useState<T | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    setData(null)
    setFailed(false)
    const es = new EventSource(url)
    es.onmessage = (e) => setData(JSON.parse(e.data) as T)
    es.onerror = () => {
      if (es.readyState === EventSource.CLOSED) setFailed(true)
    }
    return () => es.close()
  }, [url])
  return { data, failed }
}

export const STATUS_LABEL: Record<TicketStatus, string> = {
  WAITING: 'Đang chờ',
  HELD: 'Đang giữ chỗ',
  CALLED: 'Mời vào phòng',
  IN_SERVICE: 'Đang thực hiện',
  ABSENT: 'Vắng mặt',
  DONE: 'Hoàn tất',
  CANCELLED: 'Đã huỷ',
}

/** Màu nhãn trạng thái, xem web/src/styles.css */
export const STATUS_CLASS: Record<TicketStatus, string> = {
  WAITING: 'tag tag--waiting',
  HELD: 'tag tag--held',
  CALLED: 'tag tag--called',
  IN_SERVICE: 'tag tag--in-service',
  ABSENT: 'tag tag--absent',
  DONE: 'tag tag--done',
  CANCELLED: 'tag tag--cancelled',
}
