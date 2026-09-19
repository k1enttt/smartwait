// S04 – Gọi số của phòng (F10)
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import type { RoomQueueSnapshot, RoomSummary } from '../../core/types.ts'
import { api, ApiRequestError, useSse } from './api.ts'

export function RoomPicker() {
  const [rooms, setRooms] = useState<RoomSummary[]>([])
  useEffect(() => {
    api<RoomSummary[]>('GET', '/api/rooms').then(setRooms)
  }, [])
  return (
    <main>
      <h1>Chọn phòng</h1>
      <ul>
        {rooms.map((r) => (
          <li key={r.code}>
            <Link to={`/room/${r.code}`}>
              Tầng {r.floor} – {r.name}
            </Link>
          </li>
        ))}
      </ul>
    </main>
  )
}

export function RoomScreen() {
  const { roomCode } = useParams()
  const { data, failed } = useSse<RoomQueueSnapshot>(`/api/rooms/${roomCode}/events`)
  const [error, setError] = useState('')

  // Không cần dùng response: luồng SSE sẽ đẩy dữ liệu mới về
  async function run(url: string) {
    setError('')
    try {
      await api('POST', url)
    } catch (err) {
      setError(
        err instanceof ApiRequestError ? err.message : 'Không kết nối được, vui lòng thử lại',
      )
    }
  }

  if (failed)
    return (
      <main>
        <p className="error">Không có phòng {roomCode}.</p>
        <Link to="/room">Chọn phòng</Link>
      </main>
    )
  if (!data) return <main className="muted">Đang tải...</main>

  const { current } = data
  return (
    <main>
      <h1>{data.roomName}</h1>
      <p className="muted">
        Tầng {data.floor} · khoảng {data.avgMinutes} phút mỗi lượt ·{' '}
        <Link to="/room">Đổi phòng</Link>
      </p>
      <h2>Đang phục vụ: {current ? `số ${current.number}` : 'không có'}</h2>
      <p>
        <button
          disabled={!current}
          onClick={() => run(`/api/tickets/${current!.ticketId}/complete`)}
        >
          Hoàn tất
        </button>{' '}
        <button disabled={!!current} onClick={() => run(`/api/rooms/${roomCode}/call-next`)}>
          Gọi tiếp
        </button>
      </p>
      {error && <p className="error">{error}</p>}
      {data.held.length > 0 && (
        <>
          <h2>Đang giữ chỗ</h2>
          <ul>
            {data.held.map((h) => (
              <li key={h.ticketId}>
                Số {h.number} · {h.ready ? 'đã sẵn sàng, sẽ được gọi trước' : 'đang ở phòng khác'}
              </li>
            ))}
          </ul>
        </>
      )}
      <h2>Đang chờ ({data.waiting.length})</h2>
      <ul>
        {data.waiting.map((w) => (
          <li key={w.ticketId}>
            Số {w.number}
            {!w.ready && <span className="muted"> · đang ở phòng khác</span>}
          </li>
        ))}
      </ul>
    </main>
  )
}
