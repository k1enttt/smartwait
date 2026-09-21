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

/** `token`: chỉ màn hình nhân viên truyền vào (F20). Màn hình bệnh nhân bỏ trống. */
export async function api<T>(
  method: 'GET' | 'POST',
  url: string,
  body?: unknown,
  token?: string | null,
): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: {
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  if (!res.ok) {
    const { error } = (await res.json()) as ApiError
    throw new ApiRequestError(error.code, error.message)
  }
  return res.json() as Promise<T>
}

/** Giá trị lưu trên máy này. Trình duyệt chặn lưu (ví dụ chế độ ẩn danh) thì coi như chưa có. */
export function stored(key: string) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

/** Lưu, hoặc xoá khi `value` là null. Không lưu được thì thôi: chỉ mất phần "nhớ lần trước". */
export function store(key: string, value: string | null) {
  try {
    if (value) localStorage.setItem(key, value)
    else localStorage.removeItem(key)
  } catch {
    // Chế độ ẩn danh chặn lưu
  }
}

/**
 * Mở luồng SSE, trả về dữ liệu mới nhất.
 * `failed`: server từ chối luồng (ví dụ mã không tồn tại). Rớt mạng thì EventSource tự kết nối lại.
 *
 * `token`: luồng của nhân viên (F20). `EventSource` không đặt được header nên token đi qua query.
 * `null` nghĩa là chưa sẵn sàng, chưa mở luồng. Bỏ trống với màn hình bệnh nhân.
 * `url` null: chưa có gì để theo dõi (ví dụ S01 chưa nhập mã phiếu lần nào).
 */
export function useSse<T>(url: string | null, token?: string | null) {
  const [data, setData] = useState<T | null>(null)
  const [failed, setFailed] = useState(false)
  const full = url && token ? `${url}?token=${encodeURIComponent(token)}` : url
  useEffect(() => {
    if (full === null || token === null) return
    setData(null)
    setFailed(false)
    const es = new EventSource(full)
    es.onmessage = (e) => setData(JSON.parse(e.data) as T)
    es.onerror = () => {
      if (es.readyState === EventSource.CLOSED) setFailed(true)
    }
    return () => es.close()
  }, [full, token])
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
