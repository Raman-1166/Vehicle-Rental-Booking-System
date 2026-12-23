import { createContext, useCallback, useContext, useState } from 'react'
import { customersApi } from '../api/client'

const STORAGE_KEY = 'vehicle_rental_user'
const AuthContext = createContext(null)

function readStoredUser() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return parsed && parsed.id ? parsed : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser)

  const persistUser = useCallback((nextUser) => {
    if (nextUser) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextUser))
    } else {
      localStorage.removeItem(STORAGE_KEY)
    }
    setUser(nextUser)
  }, [])

  const login = useCallback(
    async ({ email, mobile }) => {
      const normalizedEmail = email.trim().toLowerCase()
      const normalizedMobile = String(mobile).trim()
      const customers = await customersApi.getAll()
      const match = customers.find(
        (c) =>
          c.email?.trim().toLowerCase() === normalizedEmail &&
          String(c.mobile ?? '').trim() === normalizedMobile,
      )
      if (!match) {
        throw new Error('No account matched that email and mobile number.')
      }
      persistUser(match)
      return match
    },
    [persistUser],
  )

  const register = useCallback(
    async ({ name, email, mobile }) => {
      const normalizedEmail = email.trim().toLowerCase()
      const normalizedMobile = String(mobile).trim()
      const customers = await customersApi.getAll()
      const exists = customers.some((c) => c.email?.trim().toLowerCase() === normalizedEmail)
      if (exists) {
        throw new Error('An account with this email already exists. Please sign in.')
      }
      const created = await customersApi.create({
        name: name.trim(),
        email: normalizedEmail,
        mobile: normalizedMobile,
      })
      persistUser(created)
      return created
    },
    [persistUser],
  )

  const updateProfile = useCallback(
    async ({ name, email, mobile }) => {
      if (!user) throw new Error('Not authenticated.')
      const normalizedEmail = email.trim().toLowerCase()
      const normalizedMobile = String(mobile).trim()
      const customers = await customersApi.getAll()
      const duplicate = customers.some(
        (c) => c.id !== user.id && c.email?.trim().toLowerCase() === normalizedEmail,
      )
      if (duplicate) {
        throw new Error('Another customer is already using this email address.')
      }
      const updated = await customersApi.update(user.id, {
        name: name.trim(),
        email: normalizedEmail,
        mobile: normalizedMobile,
      })
      persistUser(updated)
      return updated
    },
    [user, persistUser],
  )

  const logout = useCallback(() => {
    persistUser(null)
  }, [persistUser])

  return (
    <AuthContext.Provider value={{ user, setUser: persistUser, login, register, updateProfile, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
