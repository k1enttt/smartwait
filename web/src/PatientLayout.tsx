// Khung chung của S01–S03: thanh tiêu đề và thanh điều hướng dưới.
// Mở luồng hành trình một lần ở đây rồi chia cho S02, S03 qua `useOutletContext`,
// vì nút "Đi tiếp" cũng cần lượt được đề xuất (R6).
import { useEffect } from 'react'
import { NavLink, Outlet, useOutletContext, useParams } from 'react-router'
import type { JourneySnapshot } from '../../core/types.ts'
import { useSse } from './api.ts'

const ORDER_KEY = 'smartwait.orderCode'

/** Mã phiếu xem gần nhất trên máy này. Trình duyệt chặn lưu (ví dụ chế độ ẩn danh) thì coi như chưa nhập. */
export function savedOrderCode() {
  try {
    return localStorage.getItem(ORDER_KEY)
  } catch {
    return null
  }
}

function saveOrderCode(code: string | null) {
  try {
    if (code) localStorage.setItem(ORDER_KEY, code)
    else localStorage.removeItem(ORDER_KEY)
  } catch {
    // Không lưu được thì nút "Hành trình" dẫn về S01, không ảnh hưởng gì khác
  }
}

type Journey = { data: JourneySnapshot | null; failed: boolean }

/** Dữ liệu hành trình của phiếu trên URL, dùng trong S02 và S03 */
export const useJourney = () => useOutletContext<Journey>()

export function PatientLayout() {
  const params = useParams()
  // Ở S01 vẫn mở luồng của phiếu đã lưu, để nút "Đi tiếp" biết lượt nào
  const orderCode = params.orderCode ?? savedOrderCode()
  const sse = useSse<JourneySnapshot>(orderCode ? `/api/journeys/${orderCode}/events` : null)
  // Vừa đổi phiếu thì luồng cũ còn giữ dữ liệu một lượt render, đừng để S02 vẽ nhầm người
  const data = sse.data?.orderCode === orderCode ? sse.data : null
  const journey = { data, failed: sse.failed }

  // Lưu khi phiếu mở được, kể cả khi vào thẳng bằng link từ thông báo đẩy.
  // Phiếu đã lưu không còn trên server (khởi động lại, reset) thì xoá, lần sau về S01.
  useEffect(() => {
    if (data) saveOrderCode(data.orderCode)
    else if (journey.failed && savedOrderCode() === orderCode) saveOrderCode(null)
  }, [data, journey.failed, orderCode])

  const journeyTo = orderCode && !journey.failed ? `/journey/${orderCode}` : '/'
  const nextId = data?.recommendedTicketId

  return (
    <>
      <header className="appbar">SmartWait</header>
      <Outlet context={journey} />
      <nav className="tabbar" aria-label="Điều hướng">
        <NavLink className="tabbar__item" to={journeyTo} end>
          Hành trình
        </NavLink>
        {nextId ? (
          <NavLink className="tabbar__item" to={`/journey/${data.orderCode}/${nextId}`} end>
            Đi tiếp
          </NavLink>
        ) : (
          <span className="tabbar__item" aria-disabled="true">
            Đi tiếp
          </span>
        )}
      </nav>
    </>
  )
}
