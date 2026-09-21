// S04 – Gọi số của phòng (F10)
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import type { RoomQueueSnapshot, RoomSummary } from '../../core/types.ts'
import { api, ApiRequestError, store, useSse } from './api.ts'
import { useStaffToken } from './auth.ts'
import { ROOM_KEY } from './StaffLayout.tsx'

export function RoomPicker() {
  const [rooms, setRooms] = useState<RoomSummary[]>([])
  const token = useStaffToken()
  useEffect(() => {
    if (token) api<RoomSummary[]>('GET', '/api/rooms', undefined, token).then(setRooms)
  }, [token])
  return (
    <main>
      <h1>Chọn phòng</h1>
      <ul>
        {rooms.map((r) => (
          <li key={r.code} className="card">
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
  const token = useStaffToken()
  const { data, failed } = useSse<RoomQueueSnapshot>(`/api/rooms/${roomCode}/events`, token)

  // Nhớ phòng để nút "Gọi số" trên thanh điều hướng quay lại đúng đây; phòng không còn thì quên
  useEffect(() => {
    if (data) store(ROOM_KEY, data.roomCode)
    else if (failed) store(ROOM_KEY, null)
  }, [data, failed])
  const [error, setError] = useState('')

  // Không cần dùng response: luồng SSE sẽ đẩy dữ liệu mới về
  async function run(url: string) {
    setError('')
    try {
      await api('POST', url, undefined, token)
    } catch (err) {
      setError(
        err instanceof ApiRequestError ? err.message : 'Không kết nối được, vui lòng thử lại',
      )
    }
  }

  if (failed)
    return (
      <main>
        <p className="banner banner--error">Không có phòng {roomCode}.</p>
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
      <div className="card">
        <h2 style={{ marginTop: 0 }}>Đang phục vụ</h2>
        <div className="card__number">{current ? current.number : '—'}</div>
        <div className="row" style={{ marginTop: 'var(--space-3)' }}>
          <button
            disabled={!current}
            onClick={() => run(`/api/tickets/${current!.ticketId}/complete`)}
          >
            Hoàn tất
          </button>
          <button
            className="secondary"
            disabled={!current}
            onClick={() => run(`/api/tickets/${current!.ticketId}/absent`)}
          >
            Vắng mặt
          </button>
          <button
            className="secondary"
            disabled={!!current}
            onClick={() => run(`/api/rooms/${roomCode}/call-next`)}
          >
            Gọi tiếp
          </button>
        </div>
        {error && (
          <p
            className="banner banner--error"
            style={{ marginTop: 'var(--space-3)', marginBottom: 0 }}
          >
            {error}
          </p>
        )}
      </div>
      {data.held.length > 0 && (
        <>
          <h2>Đang giữ chỗ</h2>
          <ul>
            {data.held.map((h) => (
              <li key={h.ticketId} className="card">
                Số <span className="number">{h.number}</span>{' '}
                <span className="tag tag--held">
                  {h.ready ? 'Sẵn sàng, sẽ được gọi trước' : 'Đang ở phòng khác'}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
      <h2>Đang chờ ({data.waiting.length})</h2>
      <ul>
        {data.waiting.map((w) => (
          <li key={w.ticketId} className="card">
            Số <span className="number">{w.number}</span>
            {!w.ready && <span className="muted"> · đang ở phòng khác</span>}
          </li>
        ))}
      </ul>
    </main>
  )
}
