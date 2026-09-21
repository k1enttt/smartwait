// S05 – Điều khiển mô phỏng (F11)
import { useEffect, useState } from 'react'
import type { SimulationStatus } from '../../core/types.ts'
import { api, ApiRequestError } from './api.ts'
import { useStaffToken } from './auth.ts'

export function SimulationScreen() {
  const token = useStaffToken()
  const [status, setStatus] = useState<SimulationStatus | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!token) return
    setError('')
    api<SimulationStatus>('GET', '/api/simulation', undefined, token)
      .then(setStatus)
      .catch(showError)
  }, [token])

  function showError(err: unknown) {
    setError(err instanceof ApiRequestError ? err.message : 'Không kết nối được, vui lòng thử lại')
  }

  async function run(path: 'start' | 'stop' | 'reset') {
    if (path === 'reset' && !window.confirm('Dừng mô phỏng và đặt lại toàn bộ hàng chờ?')) return
    setBusy(true)
    setError('')
    try {
      setStatus(await api<SimulationStatus>('POST', `/api/simulation/${path}`, undefined, token))
    } catch (err) {
      showError(err)
    } finally {
      setBusy(false)
    }
  }

  if (!status && !error) return <main className="muted">Đang tải...</main>

  return (
    <main>
      <h1>Điều khiển mô phỏng</h1>
      <p className="muted">Bệnh nhân ảo và kỹ thuật viên ảo giúp hàng chờ tự chạy khi demo.</p>

      <section className="card">
        <div className="card__title">
          <h2 style={{ margin: 0 }}>Trạng thái</h2>
          {status && (
            <span className={status.running ? 'tag tag--done' : 'tag tag--waiting'}>
              {status.running ? 'Đang chạy' : 'Đã dừng'}
            </span>
          )}
        </div>

        <div className="row" style={{ marginTop: 'var(--space-3)' }}>
          {status?.running ? (
            <button disabled={busy} onClick={() => void run('stop')}>
              {busy ? 'Đang xử lý...' : 'Tắt mô phỏng'}
            </button>
          ) : (
            <button disabled={busy || !status} onClick={() => void run('start')}>
              {busy ? 'Đang xử lý...' : 'Bật mô phỏng'}
            </button>
          )}
          <button
            className="secondary"
            disabled={busy || !status}
            onClick={() => void run('reset')}
          >
            Đặt lại dữ liệu
          </button>
        </div>
      </section>

      {error && (
        <p className="banner banner--error" role="alert">
          {error}
        </p>
      )}
    </main>
  )
}
