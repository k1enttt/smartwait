// S11 – Đăng nhập nhân viên (F20)
import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { authConfigured, login, useStaff } from './auth.ts'

/** Màn hình nhân viên chỉ mở sau khi đăng nhập; chưa thì quay về S11 rồi trở lại đúng chỗ. */
export function RequireStaff({ children }: { children: React.ReactNode }) {
  const { user, loading } = useStaff()
  const { pathname } = useLocation()

  if (!authConfigured)
    return (
      <main>
        <p className="banner banner--error">
          Máy chủ chưa cấu hình đăng nhập nhân viên. Xem phần Chạy thử trong README.
        </p>
      </main>
    )
  if (loading) return <main className="muted">Đang tải...</main>
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(pathname)}`} replace />
  return children
}

export function LoginScreen() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()
  const next = new URLSearchParams(useLocation().search).get('next') ?? '/room'

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await login(email.trim(), password)
      navigate(next, { replace: true })
    } catch {
      // F20: không nói rõ sai email hay sai mật khẩu
      setError('Email hoặc mật khẩu không đúng')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main>
      <h1>Đăng nhập nhân viên</h1>
      <p className="muted">Màn hình gọi số và mô phỏng chỉ dành cho nhân viên.</p>
      <form className="card" onSubmit={submit}>
        <label htmlFor="email">Email</label>
        <input
          id="email"
          type="email"
          autoComplete="username"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <label htmlFor="password">Mật khẩu</label>
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button type="submit" disabled={busy} style={{ marginTop: 'var(--space-3)' }}>
          {busy ? 'Đang kiểm tra...' : 'Đăng nhập'}
        </button>
        {error && (
          <p className="banner banner--error" style={{ marginTop: 'var(--space-3)' }} role="alert">
            {error}
          </p>
        )}
      </form>
    </main>
  )
}
