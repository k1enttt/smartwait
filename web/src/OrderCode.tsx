// S01 – Nhập mã phiếu (F03)
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import type { JourneySnapshot } from '../../core/types.ts'
import { api, ApiRequestError, stored } from './api.ts'
import { ORDER_KEY } from './PatientLayout.tsx'

export function OrderCodeScreen() {
  const navigate = useNavigate()
  // Vào từ "Đổi phiếu" thì điền sẵn mã đang xem, chỉ cần sửa vài ký tự
  const [code, setCode] = useState(stored(ORDER_KEY) ?? '')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const journey = await api<JourneySnapshot>('POST', '/api/journeys', { orderCode: code })
      navigate(`/journey/${journey.orderCode}`)
    } catch (err) {
      setError(
        err instanceof ApiRequestError && err.code === 'ORDER_NOT_FOUND'
          ? 'Không tìm thấy mã phiếu, vui lòng kiểm tra lại'
          : 'Không kết nối được, vui lòng thử lại',
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <main>
      <h1>Tra cứu lộ trình</h1>
      <form onSubmit={submit}>
        <label htmlFor="code">Nhập mã phiếu chỉ định</label>
        <input
          id="code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="VD: CD-0001"
          aria-invalid={error ? true : undefined}
          required
        />
        {error && <p className="banner banner--error">{error}</p>}
        <button disabled={busy}>Bắt đầu</button>
      </form>
    </main>
  )
}
