// F20: đăng nhập nhân viên bằng Firebase Authentication.
// Mật khẩu do Firebase giữ; ở đây chỉ lấy ID token để gửi kèm request và luồng SSE.
import { initializeApp } from 'firebase/app'
import {
  getAuth,
  onIdTokenChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth'
import { useEffect, useState } from 'react'

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
}

/** Thiếu cấu hình thì màn hình nhân viên báo rõ, không rơi vào vòng chuyển hướng vô tận */
export const authConfigured = Boolean(config.apiKey && config.authDomain && config.projectId)
const auth = authConfigured ? getAuth(initializeApp(config)) : null

export const login = (email: string, password: string) =>
  signInWithEmailAndPassword(auth!, email, password)
export const logout = () => signOut(auth!)

/** Firebase tự lưu phiên vào localStorage nên tải lại trang vẫn còn đăng nhập */
export function useStaff() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(authConfigured)
  useEffect(() => {
    if (!auth) return
    return onIdTokenChanged(auth, (u) => {
      setUser(u)
      setLoading(false)
    })
  }, [])
  return { user, loading }
}

/**
 * Token hiện tại, `null` khi chưa sẵn sàng. Firebase làm mới khoảng mỗi giờ và
 * `onIdTokenChanged` bắn lại, nên luồng SSE mở bằng token cũ sẽ được mở lại bằng token mới.
 */
export function useStaffToken() {
  const [token, setToken] = useState<string | null>(null)
  useEffect(() => {
    if (!auth) return
    return onIdTokenChanged(auth, (u) => {
      void u?.getIdToken().then(setToken)
      if (!u) setToken(null)
    })
  }, [])
  return token
}
