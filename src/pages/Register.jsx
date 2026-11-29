import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import { useLanguage } from '../LanguageContext'
import { languageOptions } from '../i18n/translations'
import AuthShell from '../components/AuthShell'

export default function Register() {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [school, setSchool] = useState('')
  const [grade, setGrade] = useState('')
  const [chosenLanguage, setChosenLanguage] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { register } = useAuth()
  const { lang } = useLanguage()
  const navigate = useNavigate()

  // Follows the page language until the student picks a different one.
  const language = chosenLanguage ?? lang

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await register({ fullName, email, password, school: school.trim(), grade, language })
      navigate('/')
    } catch (err) {
      setError(err.message || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell>
      <form className="auth-diag-form" onSubmit={handleSubmit}>
        <h1 className="auth-diag-title">Create your account</h1>

        <label>Full Name*</label>
        <input
          type="text"
          required
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="Your name"
        />

        <label>Email*</label>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="email@example.com"
        />

        <label>Password*</label>
        <input
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="**************"
        />

        <label>School*</label>
        <input
          type="text"
          required
          value={school}
          onChange={(e) => setSchool(e.target.value)}
          placeholder="Your school name"
        />

        <div className="auth-diag-two-col">
          <div>
            <label>Grade*</label>
            <select required value={grade} onChange={(e) => setGrade(e.target.value)}>
              <option value="">Select grade</option>
              <option value="Grade 10">Grade 10</option>
              <option value="Grade 11">Grade 11</option>
            </select>
          </div>
          <div>
            <label>Preferred Language</label>
            <select value={language} onChange={(e) => setChosenLanguage(e.target.value)}>
              {languageOptions.map((l) => (
                <option key={l.code} value={l.code}>{l.label}</option>
              ))}
            </select>
          </div>
        </div>

        {error && <p className="auth-diag-error" style={{ color: '#dc2626', fontSize: 13, margin: '0 0 12px' }}>{error}</p>}

        <button type="submit" className="auth-diag-submit" disabled={loading}>
          {loading ? 'Creating account...' : 'Sign Up'}
        </button>

        <p className="auth-diag-switch">
          Already have an account? <Link to="/login">Log In</Link>
        </p>
      </form>
    </AuthShell>
  )
}
