import { useCallback, useEffect, useMemo, useState } from 'react'
import { apiRequest, AUTH_EXPIRED_EVENT, clearStoredAuth, readStoredAuth, storeAuth } from '../api/client.js'
import { AuthContext } from './AuthContext.js'

function getAuthDetails(payload, credentials) {
  const token = payload?.token || payload?.accessToken || payload?.jwt
  if (!token) throw new Error('The server response did not include an authentication token.')
  return {
    token,
    email: payload.email || payload.user?.email || credentials.email,
    organizationName: payload.organizationName || payload.organization?.name || payload.orgName || payload.email || credentials.email,
    role: payload.role || payload.user?.role || payload.authorities?.[0] || '',
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const stored = readStoredAuth()
    return stored?.token ? stored : null
  })
  const [loginModalOpen, setLoginModalOpen] = useState(false)

  useEffect(() => {
    const handleAuthExpired = () => {
      clearStoredAuth()
      setUser(null)
      setLoginModalOpen(false)
    }
    window.addEventListener(AUTH_EXPIRED_EVENT, handleAuthExpired)
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, handleAuthExpired)
  }, [])

  const login = useCallback(async (credentials) => {
    const response = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    })
    const auth = getAuthDetails(response, credentials)
    storeAuth(auth)
    setUser(auth)
    return auth
  }, [])

  const logout = useCallback(() => {
    clearStoredAuth()
    setUser(null)
  }, [])

  const openLoginModal = useCallback(() => setLoginModalOpen(true), [])
  const closeLoginModal = useCallback(() => setLoginModalOpen(false), [])
  const value = useMemo(
    () => ({ user, login, logout, loginModalOpen, openLoginModal, closeLoginModal }),
    [user, login, logout, loginModalOpen, openLoginModal, closeLoginModal],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
