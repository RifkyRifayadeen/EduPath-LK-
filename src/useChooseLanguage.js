import { useAuth } from './AuthContext'
import { useLanguage } from './LanguageContext'

// Changes the language now, remembers it in this browser, and saves it to the
// account so it is still selected after signing in somewhere else.
export function useChooseLanguage() {
  const { changeLanguage } = useLanguage()
  const { user, updateProfile } = useAuth()
  return (code) => {
    changeLanguage(code)
    // If saving fails, the choice is still remembered in this browser.
    // Saved on every tap: comparing with the last saved value would skip a quick switch back.
    if (user) updateProfile({ language: code }).catch(() => {})
  }
}
