import './styles.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router'
import { OrderCodeScreen } from './S01OrderCode.tsx'
import { JourneyScreen } from './S02Journey.tsx'
import { TicketScreen } from './S03Ticket.tsx'
import { DoctorScreen } from './Doctor.tsx'
import { RoomPicker, RoomScreen } from './S04Room.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<OrderCodeScreen />} />
        <Route path="/journey/:orderCode" element={<JourneyScreen />} />
        <Route path="/journey/:orderCode/:ticketId" element={<TicketScreen />} />
        <Route path="/doctor" element={<DoctorScreen />} />
        <Route path="/room" element={<RoomPicker />} />
        <Route path="/room/:roomCode" element={<RoomScreen />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
