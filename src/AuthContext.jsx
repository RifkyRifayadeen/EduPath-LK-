import { createContext, useContext, useEffect, useState } from 'react'
import {
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
} from 'firebase/auth'
import { api } from './api'
import { auth } from './firebase'

const AuthContext = createContext(null)
const USER_KEY = 'edupath_user'

const MESSAGES = {
  'auth/invalid-credential': 'Invalid email or password',
  'auth/wrong-password': 'Invalid email or password',
  'auth/user-not-found': 'Invalid email or password',
  'auth/invalid-email': 'Enter a valid email address',
  'auth/user-disabled': 'This account has been suspended',
  'auth/too-many-requests': 'Too many attempts. Please wait a few minutes and try again',
  'auth/weak-password': 'Password must be at least 6 characters',
  'auth/network-request-failed': 'No connection to Firebase. Check your internet connection',
  'auth/operation-not-allowed': 'Email and password sign-in is not switched on in Firebase',
  'auth/configuration-not-found': 'Firebase Authentication is not switched on for this project',
}

const readable = (err, messages = {}) => new Error(messages[err.code] || MESSAGES[err.code] || err.message)

function requireFirebase() {
  if (!auth) throw new Error('Firebase is not set up yet. Add the web settings in src/firebaseConfig.js')
}

function savedUser() {
  try {
    const stored = localStorage.getItem(USER_KEY)
    return stored ? JSON.parse(stored) : null
  } catch {
    localStorage.removeItem(USER_KEY)
    return null
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => (auth ? savedUser() : null))

  function remember(profile) {
    localStorage.setItem(USER_KEY, JSON.stringify(profile))
    setUser(profile)
    return profile
  }

  function forget() {
    localStorage.removeItem(USER_KEY)
    setUser(null)
  }

  // Firebase decides whether somebody is signed in. The saved profile only draws the page quickly.
  useEffect(() => {
    localStorage.removeItem('edupath_token') // left over from the earlier login method
    if (!auth) return undefined
    return onAuthStateChanged(auth, (account) => {
      if (!account) forget()
      else if (savedUser()?.id !== account.uid) api.me().then(remember).catch(() => {})
    })
  }, [])

  async function login(email, password) {
    requireFirebase()
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password)
    } catch (err) {
      throw readable(err)
    }
    try {
      return remember(await api.me()) // name, role and language from the backend
    } catch (err) {
      await signOut(auth)
      throw err
    }
  }

  async function register(details) {
    requireFirebase()
    await api.register(details) // the backend creates the Firebase account and the profile
    return login(details.email, details.password)
  }

  function logout() {
    forget()
    if (auth) signOut(auth).catch(() => {})
  }

  async function changePassword(currentPassword, newPassword) {
    requireFirebase()
    const account = auth.currentUser
    if (!account) throw new Error('Please log in again')
    try {
      // Firebase asks for the current password again before it accepts a new one.
      await reauthenticateWithCredential(account, EmailAuthProvider.credential(account.email, currentPassword))
      await updatePassword(account, newPassword)
    } catch (err) {
      throw readable(err, {
        'auth/invalid-credential': 'Current password is incorrect',
        'auth/wrong-password': 'Current password is incorrect',
      })
    }
  }

  // Firebase emails a reset link. The same answer is shown whether or not the email has an
  // account, so nobody can use this form to find out who is registered.
  async function resetPassword(email) {
    requireFirebase()
    try {
      await sendPasswordResetEmail(auth, email.trim())
    } catch (err) {
      if (err.code === 'auth/user-not-found') return
      throw readable(err)
    }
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
    <AuthContext.Provider value={{ user, login, register, logout, changePassword, resetPassword, updateProfile }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
