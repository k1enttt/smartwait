// S03 – Chi tiết lượt và chỉ đường (F09)
import { Link, useParams } from 'react-router'
// ponytail: sơ đồ tầng là dữ liệu tĩnh nên nhúng thẳng vào bundle.
// Đổi sang API khi bệnh viện có sơ đồ thật và sơ đồ đổi theo thời gian.
import hospitalMap from '../../mock/hospital-map.json'
import type { JourneySnapshot } from '../../core/types.ts'
import { STATUS_CLASS, STATUS_LABEL, useSse } from './api.ts'

const { floorPlan } = hospitalMap

export function TicketScreen() {
  const { orderCode, ticketId } = useParams()
  const { data, failed } = useSse<JourneySnapshot>(`/api/journeys/${orderCode}/events`)
  const back = <Link to={`/journey/${orderCode}`}>Quay lại hành trình</Link>

  if (failed)
    return (
      <main>
        <p className="banner banner--error">Phiếu {orderCode} chưa bốc số hoặc không tồn tại.</p>
        <Link to="/">Nhập mã phiếu</Link>
      </main>
    )
  if (!data) return <main className="muted">Đang tải...</main>

  const ticket = data.tickets.find((t) => t.id === ticketId)
  if (!ticket)
    return (
      <main>
        <p className="banner banner--error">Không có lượt này trong phiếu {orderCode}.</p>
        {back}
      </main>
    )

  const floor = hospitalMap.floors.find((f) => f.number === ticket.floor)
  const room = floor?.rooms.find((r) => r.code === ticket.roomCode)

  return (
    <main>
      <h1>{ticket.serviceName}</h1>
      <p className="muted">Phiếu {data.orderCode}</p>

      <div className="card">
        <div className="card__title">
          <div>
            <strong>{ticket.roomName}</strong>
            <div className="muted">Tầng {ticket.floor}</div>
          </div>
          <div className="card__number">{ticket.number}</div>
        </div>
        {(ticket.status === 'WAITING' || ticket.status === 'HELD') && (
          <div>
            Còn <span className="number">{ticket.peopleAhead}</span> người, khoảng{' '}
            <span className="number">{ticket.waitMinutes}</span> phút
          </div>
        )}
        <span className={STATUS_CLASS[ticket.status]}>{STATUS_LABEL[ticket.status]}</span>
      </div>

      <h2>Đường đi</h2>
      {room?.directions && <p>{room.directions}</p>}
      {floor && room ? (
        <FloorMap floorNumber={floor.number} rooms={floor.rooms} hereCode={room.code} />
      ) : (
        <p className="muted">Chưa có sơ đồ tầng {ticket.floor}.</p>
      )}
      {back}
    </main>
  )
}

interface MapRoom {
  code: string
  name: string
  x: number
  y: number
  width: number
  height: number
}

/** Sơ đồ mặt bằng một tầng, đánh dấu phòng cần đến. Toạ độ theo mock/hospital-map.json. */
function FloorMap({
  floorNumber,
  rooms,
  hereCode,
}: {
  floorNumber: number
  rooms: MapRoom[]
  hereCode: string
}) {
  const here = rooms.find((r) => r.code === hereCode)!
  const { width, height, zones, corridor } = floorPlan
  return (
    <figure className="map">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Sơ đồ tầng ${floorNumber}`}>
        <rect x={0} y={0} width={width} height={height} className="map__floor" />
        <rect x={0} y={corridor.y} width={width} height={corridor.height} className="map__hall" />
        <rect
          x={zones.core.x}
          y={0}
          width={zones.core.width}
          height={height}
          className="map__hall"
        />
        <text x={zones.core.x + zones.core.width / 2} y={height / 2} className="map__core">
          Thang
        </text>
        {rooms.map((r) => (
          <g key={r.code}>
            <rect
              x={r.x}
              y={r.y}
              width={r.width}
              height={r.height}
              className={r.code === hereCode ? 'map__room map__room--here' : 'map__room'}
            />
            <text x={r.x + r.width / 2} y={r.y + r.height / 2} className="map__label">
              {r.code.split('-')[1]}
            </text>
          </g>
        ))}
      </svg>
      <figcaption className="muted">
        Tầng {floorNumber}. Ô tô đậm là {here.name}. Sơ đồ mô phỏng, không phải mặt bằng thật.
      </figcaption>
    </figure>
  )
}
