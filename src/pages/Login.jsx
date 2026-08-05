import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import { useLanguage } from '../LanguageContext'
import { languageOptions } from '../i18n/translations'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('student')
  const { login } = useAuth()
  const { lang, changeLanguage, t } = useLanguage()
  const navigate = useNavigate()

  function handleSubmit(e) {
    e.preventDefault()
    login(email, password, role)
    navigate(role === 'admin' ? '/admin' : '/')
  }

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit}>
        <div className="auth-lang-switch">
          {languageOptions.map((l) => (
            <button
              type="button"
              key={l.code}
              className={'lang-btn' + (lang === l.code ? ' active' : '')}
              onClick={() => changeLanguage(l.code)}
            >
              {l.label}
            </button>
          ))}
        </div>

        <h1>{t('brand')}</h1>
        <p className="auth-subtitle">{t('tagline')}</p>

        <label>Email</label>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
        />

        <label>Password</label>
        <input
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
        />

        <label>Log in as</label>
        <select value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="student">Student</option>
          <option value="admin">Administrator / Teacher</option>
        </select>

        <button type="submit">Log In</button>

        <p className="auth-switch">
          Don't have an account? <Link to="/register">Register</Link>
        </p>
      </form>
    </div>
  )
}
