import './styles.css'
import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router'
import { OrderCodeScreen } from './OrderCode.tsx'
import { JourneyScreen } from './Journey.tsx'
import { TicketScreen } from './Ticket.tsx'
import { PatientLayout } from './PatientLayout.tsx'

// Màn hình nhân viên kéo theo Firebase Auth. Tải riêng để bệnh nhân không phải tải (F20, S04, S07, S11).
const StaffLayout = lazy(() =>
  import('./StaffLayout.tsx').then((m) => ({ default: m.StaffLayout })),
)
const DoctorScreen = lazy(() => import('./Doctor.tsx').then((m) => ({ default: m.DoctorScreen })))
const RoomPicker = lazy(() => import('./Room.tsx').then((m) => ({ default: m.RoomPicker })))
const RoomScreen = lazy(() => import('./Room.tsx').then((m) => ({ default: m.RoomScreen })))
const LoginScreen = lazy(() => import('./Login.tsx').then((m) => ({ default: m.LoginScreen })))
const RequireStaff = lazy(() => import('./Login.tsx').then((m) => ({ default: m.RequireStaff })))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route element={<PatientLayout />}>
          <Route path="/" element={<OrderCodeScreen />} />
          <Route path="/journey/:orderCode" element={<JourneyScreen />} />
          <Route path="/journey/:orderCode/:ticketId" element={<TicketScreen />} />
        </Route>
        <Route
          element={
            <Suspense fallback={<main className="muted">Đang tải...</main>}>
              <RequireStaff>
                <StaffLayout />
              </RequireStaff>
            </Suspense>
          }
        >
          <Route path="/doctor" element={<DoctorScreen />} />
          <Route path="/room" element={<RoomPicker />} />
          <Route path="/room/:roomCode" element={<RoomScreen />} />
        </Route>
        <Route
          path="/login"
          element={
            <Suspense fallback={<main className="muted">Đang tải...</main>}>
              <LoginScreen />
            </Suspense>
          }
        />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
