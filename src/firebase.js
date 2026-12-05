// Firebase Authentication in the browser: it checks passwords and keeps the user signed in.
import { initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth } from 'firebase/auth'
import { firebaseConfig } from './firebaseConfig'

// Set only when testing against the local Firebase Authentication emulator.
const emulator = import.meta.env.VITE_AUTH_EMULATOR
const config = emulator
  ? { apiKey: 'local-test', authDomain: 'localhost', projectId: 'demo-edupath' }
  : firebaseConfig

export const auth = config.apiKey ? getAuth(initializeApp(config)) : null
if (auth && emulator) connectAuthEmulator(auth, emulator, { disableWarnings: true })

// The ID token proves to the backend who is signed in. Firebase renews it automatically.
export async function getIdToken() {
  if (!auth) return null
  await auth.authStateReady()
  try {
    return auth.currentUser ? await auth.currentUser.getIdToken() : null
  } catch {
    return null // for example, the account was disabled: Firebase signs it out
  }
}
