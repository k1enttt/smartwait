// S02 – Hành trình (F04, F05, F07, F08)
import { Link, useParams } from 'react-router'
import type { JourneySnapshot } from '../../core/types.ts'
import { STATUS_CLASS, STATUS_LABEL, useSse } from './api.ts'
import { usePush } from './push.ts'

export function JourneyScreen() {
  const { orderCode } = useParams()
  const { data, failed } = useSse<JourneySnapshot>(`/api/journeys/${orderCode}/events`)
  const push = usePush(orderCode!)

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
      {data.status === 'DONE' && (
        <p className="banner banner--info">Bạn đã hoàn tất cận lâm sàng.</p>
      )}
      {push.supported && push.permission === 'default' && data.status !== 'DONE' && (
        <p className="banner banner--info">
          Bật thông báo để rời khu chờ mà không sợ lỡ lượt.{' '}
          <button className="link" onClick={push.ask}>
            Bật thông báo
          </button>
        </p>
      )}
      {push.failed && (
        <p className="banner banner--error">
          Chưa bật được thông báo trên máy này. Bạn vẫn theo dõi được hàng chờ ở màn hình này.
        </p>
      )}
      <ul>
        {data.tickets.map((t) => (
          <li
            key={t.id}
            className={`card${t.id === data.recommendedTicketId ? ' card--next' : ''}`}
          >
            {t.id === data.recommendedTicketId && (
              <span className="tag tag--next">Nên đi tiếp theo</span>
            )}
            <div className="card__title">
              <div>
                <strong>{t.serviceName}</strong>
                <div className="muted">
                  {t.roomName}, tầng {t.floor}
                </div>
              </div>
              <div className="card__number">{t.number}</div>
            </div>
            {(t.status === 'WAITING' || t.status === 'HELD') && (
              <div>
                Còn <span className="number">{t.peopleAhead}</span> người, khoảng{' '}
                <span className="number">{t.waitMinutes}</span> phút
              </div>
            )}
            <span className={STATUS_CLASS[t.status]}>{STATUS_LABEL[t.status]}</span>
            {t.status !== 'DONE' && t.status !== 'CANCELLED' && (
              <div>
                <Link className="card__link" to={`/journey/${data.orderCode}/${t.id}`}>
                  Xem đường đi
                </Link>
              </div>
            )}
          </li>
        ))}
      </ul>
    </main>
  )
}
