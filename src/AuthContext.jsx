import { createContext, useContext, useState } from 'react'
import { mockUser, mockAdminUser } from './mockData'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)

  // Mock login: any credentials succeed. `role` picks which mock profile + route set to use
  // until real Firebase Auth + a `role` field on the users collection replaces this.
  function login(email, _password, role = 'student') {
    const base = role === 'admin' ? mockAdminUser : mockUser
    setUser({ ...base, email, role })
  }

  function register(fullName, email, _password) {
    setUser({ ...mockUser, fullName, email, role: 'student' })
  }

  function logout() {
    setUser(null)
  }

  function updateProfile(fields) {
    setUser((prev) => ({ ...prev, ...fields }))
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
