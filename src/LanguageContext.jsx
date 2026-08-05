import { createContext, useContext, useState } from 'react'
import { translations } from './i18n/translations'

const LanguageContext = createContext(null)

function lookup(obj, path) {
  return path.split('.').reduce((acc, key) => (acc && acc[key] !== undefined ? acc[key] : undefined), obj)
}

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(localStorage.getItem('edupath_lang') || 'en')

  function changeLanguage(code) {
    setLang(code)
    localStorage.setItem('edupath_lang', code)
  }

  function t(key) {
    const value = lookup(translations[lang], key)
    if (value !== undefined) return value
    // fall back to English if a key is missing in the current language
    return lookup(translations.en, key) || key
  }

  return (
    <LanguageContext.Provider value={{ lang, changeLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useLanguage() {
  return useContext(LanguageContext)
}
