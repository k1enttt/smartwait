// Form bác sĩ chỉ định (F13) – thay dữ liệu mẫu cố định khi chưa nối HIS thật
import { useState, type FormEvent } from 'react'
// ponytail: danh mục dịch vụ là dữ liệu tĩnh nên nhúng thẳng vào bundle, như sơ đồ tầng ở S03.
import hospitalMap from '../../mock/hospital-map.json'
import type { Order } from '../../core/types.ts'
import { api } from './api.ts'
import { useStaffToken } from './auth.ts'

const { services } = hospitalMap

export function DoctorScreen() {
  const token = useStaffToken()
  const [fullName, setFullName] = useState('')
  const [picked, setPicked] = useState<string[]>([])
  const [created, setCreated] = useState<Order | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const toggle = (code: string) =>
    setPicked((p) => (p.includes(code) ? p.filter((c) => c !== code) : [...p, code]))

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      setCreated(
        await api<Order>('POST', '/api/orders', { patientName: fullName, services: picked }, token),
      )
      setFullName('')
      setPicked([])
    } catch {
      setError('Không tạo được phiếu, vui lòng thử lại')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main>
      <h1>Phiếu chỉ định</h1>
      <p className="muted">Bác sĩ chọn dịch vụ cần làm, hệ thống cấp mã phiếu cho bệnh nhân.</p>

      {created && (
        <div className="card card--next">
          <div className="card__title">
            <span>{created.patient.fullName}</span>
            <span className="card__number">{created.code}</span>
          </div>
          <p className="muted">Đưa mã này cho bệnh nhân. Bệnh nhân tự bốc số ở màn hình nhập mã.</p>
        </div>
      )}

      <form onSubmit={submit}>
        <label htmlFor="fullName">Họ tên bệnh nhân</label>
        <input
          id="fullName"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="VD: Nguyễn Thị Hoa"
          required
        />

        <fieldset>
          <legend>Dịch vụ chỉ định</legend>
          {services.map((s) => (
            <label className="check" key={s.code}>
              <input
                type="checkbox"
                checked={picked.includes(s.code)}
                onChange={() => toggle(s.code)}
              />
              {s.name}
            </label>
          ))}
        </fieldset>

        {error && <p className="banner banner--error">{error}</p>}
        <button disabled={busy || picked.length === 0}>Tạo phiếu</button>
      </form>
    </main>
  )
}
