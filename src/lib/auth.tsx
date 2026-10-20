import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { api, ApiError, setSessionExpiredHandler, tokenStore, type TokenResponse } from './api'
import type { Me } from './types'

interface AuthState {
  me: Me | null
  /** true khi đang kiểm tra token đã lưu lúc mở trang */
  loading: boolean
  /** Lỗi mạng/5xx khi khôi phục phiên lúc mở trang — giữ token, cho thử lại */
  bootError: unknown
  retryBoot: () => void
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

function isAdmin(me: Me) {
  return me.roles?.includes('ADMIN')
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [me, setMe] = useState<Me | null>(null)
  const [loading, setLoading] = useState(() => Boolean(tokenStore.access || tokenStore.refresh))
  const [bootError, setBootError] = useState<unknown>(null)

  const clearSession = useCallback(() => {
    tokenStore.clear()
    setMe(null)
    queryClient.clear()
  }, [queryClient])

  useEffect(() => {
    setSessionExpiredHandler(clearSession)
    return () => setSessionExpiredHandler(null)
  }, [clearSession])

  // Mở lại trang: dùng token đã lưu để lấy thông tin admin. Chỉ xoá phiên khi bị từ chối (401/403);
  // mất mạng hoặc backend đang khởi động lại thì giữ token để thử lại.
  const restore = useCallback(() => {
    setBootError(null)
    setLoading(true)
    api<Me>('/auth/me')
      .then((user) => {
        if (isAdmin(user)) setMe(user)
        else clearSession()
      })
      .catch((err) => {
        if (err instanceof ApiError && (err.status === 401 || err.status === 403)) clearSession()
        else setBootError(err)
      })
      .finally(() => setLoading(false))
  }, [clearSession])

  useEffect(() => {
    if (tokenStore.access || tokenStore.refresh) restore()
  }, [restore])

  const login = useCallback(async (email: string, password: string) => {
    const tokens = await api<TokenResponse>('/auth/login', {
      method: 'POST',
      body: { email, password },
      auth: false,
    })
    tokenStore.set(tokens)
    const user = await api<Me>('/auth/me')
    if (!isAdmin(user)) {
      await api('/auth/logout', { method: 'POST', body: { refreshToken: tokens.refreshToken } }).catch(() => {})
      tokenStore.clear()
      throw new ApiError(403, 'forbidden', 'Tài khoản này không có quyền quản trị.')
    }
    setMe(user)
  }, [])

  const logout = useCallback(async () => {
    const refreshToken = tokenStore.refresh
    if (refreshToken) {
      await api('/auth/logout', { method: 'POST', body: { refreshToken } }).catch(() => {})
    }
    clearSession()
  }, [clearSession])

  const value = useMemo(
    () => ({ me, loading, bootError, retryBoot: restore, login, logout }),
    [me, loading, bootError, restore, login, logout],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth phải nằm trong AuthProvider')
  return ctx
}
