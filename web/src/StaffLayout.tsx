// Khung chung của màn hình nhân viên (S04, S07): thanh điều hướng trên.
// Đặt trên chứ không dưới như phía bệnh nhân: nhân viên dùng máy tính bảng, laptop, và thanh dưới
// nằm sát các nút "Gọi tiếp", "Hoàn tất", "Vắng mặt" của S04, dễ bấm nhầm.
import { Suspense } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { logout } from './auth.ts'

const ROOM_KEY = 'smartwait.roomCode'

/** Phòng mở gần nhất trên máy này. Mỗi máy tính bảng đặt cố định ở một phòng. */
function savedRoomCode() {
  try {
    return localStorage.getItem(ROOM_KEY)
  } catch {
    return null
  }
}

/** Gọi khi mở được phòng (lưu) hoặc phòng không còn (xoá). Không lưu được thì "Gọi số" về màn chọn phòng. */
export function saveRoomCode(code: string | null) {
  try {
    if (code) localStorage.setItem(ROOM_KEY, code)
    else localStorage.removeItem(ROOM_KEY)
  } catch {
    // Chế độ ẩn danh chặn lưu: không ảnh hưởng gì khác
  }
}

export function StaffLayout() {
  const { pathname } = useLocation()
  // Đang ở một phòng thì dùng luôn phòng đó: RoomScreen lưu sau khi tải xong, lúc ấy thanh này đã vẽ rồi
  const roomCode = /^\/room\/([^/]+)/.exec(pathname)?.[1] ?? savedRoomCode()
  const onRoom = pathname === '/room' || pathname.startsWith('/room/')

  return (
    <>
      <header className="appbar">
        <span className="appbar__brand">SmartWait</span>
        <nav className="appbar__nav" aria-label="Điều hướng nhân viên">
          {/* Không dùng NavLink: đích là phòng đã lưu, nhưng phải sáng ở cả màn chọn phòng */}
          <Link
            className={onRoom ? 'appbar__link active' : 'appbar__link'}
            aria-current={onRoom ? 'page' : undefined}
            to={roomCode ? `/room/${roomCode}` : '/room'}
          >
            Gọi số
          </Link>
          <NavLink className="appbar__link" to="/doctor">
            Chỉ định
          </NavLink>
        </nav>
        {/* Đăng xuất xong RequireStaff tự đá về S11, không cần tự điều hướng */}
        <button className="appbar__link appbar__logout" onClick={() => void logout()}>
          Đăng xuất
        </button>
      </header>
      <Suspense fallback={<main className="muted">Đang tải...</main>}>
        <Outlet />
      </Suspense>
    </>
  )
}
