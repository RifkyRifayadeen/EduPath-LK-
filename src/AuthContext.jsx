import { createContext, useContext, useState } from 'react'
import { api } from './api'

const AuthContext = createContext(null)
const TOKEN_KEY = 'edupath_token'
const USER_KEY = 'edupath_user'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem(USER_KEY)
      return stored ? JSON.parse(stored) : null
    } catch {
      localStorage.removeItem(USER_KEY)
      localStorage.removeItem(TOKEN_KEY)
      return null
    }
  })

  function persist(token, userData) {
    localStorage.setItem(TOKEN_KEY, token)
    localStorage.setItem(USER_KEY, JSON.stringify(userData))
    setUser(userData)
  }

  async function login(email, password) {
    const { token, user: userData } = await api.login(email, password)
    persist(token, userData)
    return userData
  }

  async function register(fullName, email, password) {
    const { token, user: userData } = await api.register(fullName, email, password, 'student')
    persist(token, userData)
    return userData
  }

  function logout() {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    setUser(null)
  }

  async function updateProfile(fields) {
    await api.updateProfile(fields)
    setUser((prev) => {
      const next = { ...prev, ...fields }
      localStorage.setItem(USER_KEY, JSON.stringify(next))
      return next
    })
  }

  return (
    <AuthContext.Provider value={{ user, login, register, logout, updateProfile }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
