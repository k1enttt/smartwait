import './styles.css'
import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router'
import { OrderCodeScreen } from './S01OrderCode.tsx'
import { JourneyScreen } from './S02Journey.tsx'
import { TicketScreen } from './S03Ticket.tsx'

// Màn hình nhân viên kéo theo Firebase Auth. Tải riêng để bệnh nhân không phải tải (F20, S04, S07, S11).
const DoctorScreen = lazy(() => import('./Doctor.tsx').then((m) => ({ default: m.DoctorScreen })))
const RoomPicker = lazy(() => import('./S04Room.tsx').then((m) => ({ default: m.RoomPicker })))
const RoomScreen = lazy(() => import('./S04Room.tsx').then((m) => ({ default: m.RoomScreen })))
const LoginScreen = lazy(() => import('./S11Login.tsx').then((m) => ({ default: m.LoginScreen })))
const RequireStaff = lazy(() => import('./S11Login.tsx').then((m) => ({ default: m.RequireStaff })))

const staff = (children: React.ReactNode) => (
  <Suspense fallback={<main className="muted">Đang tải...</main>}>
    <RequireStaff>{children}</RequireStaff>
  </Suspense>
)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<OrderCodeScreen />} />
        <Route path="/journey/:orderCode" element={<JourneyScreen />} />
        <Route path="/journey/:orderCode/:ticketId" element={<TicketScreen />} />
        <Route path="/doctor" element={staff(<DoctorScreen />)} />
        <Route
          path="/login"
          element={
            <Suspense fallback={<main className="muted">Đang tải...</main>}>
              <LoginScreen />
            </Suspense>
          }
        />
        <Route path="/room" element={staff(<RoomPicker />)} />
        <Route path="/room/:roomCode" element={staff(<RoomScreen />)} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
