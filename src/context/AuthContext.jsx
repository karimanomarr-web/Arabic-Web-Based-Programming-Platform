import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { authAPI } from '../services/api'
import useAuthStore from '../store/authStore'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const { setUser, logout: storeLogout } = useAuthStore()
  const user      = useAuthStore(s => s.user)
  const isLoggedIn = useAuthStore(s => s.isLoggedIn)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('accessToken')
    if (token) {
      authAPI.me()
        .then(({ data }) => setUser(data.user))
        .catch(() => localStorage.removeItem('accessToken'))
        .finally(() => setLoading(false))
    } else {
      setLoading(false)
    }
  }, [setUser])

  useEffect(() => {
    const handler = () => { storeLogout(); localStorage.removeItem('accessToken') }
    window.addEventListener('auth:logout', handler)
    return () => window.removeEventListener('auth:logout', handler)
  }, [storeLogout])

  const login = useCallback(async (email, password) => {
    const { data } = await authAPI.login({ email, password })
    localStorage.setItem('accessToken', data.accessToken)
    setUser(data.user)
    return data
  }, [setUser])

  const register = useCallback(async (formData) => {
    const { data } = await authAPI.register(formData)
    localStorage.setItem('accessToken', data.accessToken)
    setUser(data.user)
    return data
  }, [setUser])

  const logout = useCallback(async () => {
    try { await authAPI.logout() } catch {}
    localStorage.removeItem('accessToken')
    storeLogout()
  }, [storeLogout])

  const updateUser = useCallback((patch) => {
    const current = useAuthStore.getState().user
    if (current) setUser({ ...current, ...patch })
  }, [setUser])

  const isAdmin     = user?.role === 'admin'
  const isModerator = ['admin','moderator'].includes(user?.role)

  return (
    <AuthContext.Provider value={{ user, loading, isLoggedIn, isAdmin, isModerator, login, register, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
