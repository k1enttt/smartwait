// S02 – Hành trình (F04, F05, F07)
import { Link, useParams } from 'react-router'
import type { JourneySnapshot } from '../../core/types.ts'
import { STATUS_LABEL, useSse } from './api.ts'

export function JourneyScreen() {
  const { orderCode } = useParams()
  const { data, failed } = useSse<JourneySnapshot>(`/api/journeys/${orderCode}/events`)

  if (failed)
    return (
      <main>
        <p className="error">Phiếu {orderCode} chưa bốc số hoặc không tồn tại.</p>
        <Link to="/">Nhập mã phiếu</Link>
      </main>
    )
  if (!data) return <main className="muted">Đang tải...</main>

  return (
    <main>
      <h1>{data.patient.fullName}</h1>
      <p className="muted">Phiếu {data.orderCode}</p>
      {data.status === 'DONE' && <p>Bạn đã hoàn tất cận lâm sàng.</p>}
      <ul>
        {data.tickets.map((t) => (
          <li key={t.id} className={t.id === data.recommendedTicketId ? 'highlight' : undefined}>
            {t.id === data.recommendedTicketId && <strong>Nên đi tiếp theo</strong>}
            <div>
              <strong>{t.serviceName}</strong> – {t.roomName}, tầng {t.floor}
            </div>
            <div>
              Số {t.number} · {STATUS_LABEL[t.status]}
            </div>
            {(t.status === 'WAITING' || t.status === 'HELD') && (
              <div>
                Còn {t.peopleAhead} người, khoảng {t.waitMinutes} phút
              </div>
            )}
          </li>
        ))}
      </ul>
    </main>
  )
}
