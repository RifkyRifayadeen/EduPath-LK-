import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import { useLanguage } from '../LanguageContext'
import AuthShell from '../components/AuthShell'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('student')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(true)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const { changeLanguage } = useLanguage()
  const navigate = useNavigate()

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const loggedInUser = await login(email, password)
      if (loggedInUser.language) changeLanguage(loggedInUser.language) // the language saved on the account
      navigate(loggedInUser.role === 'admin' ? '/admin' : '/')
    } catch (err) {
      setError(err.message || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  function fillDemo(demoRole) {
    setRole(demoRole)
    setEmail(demoRole === 'admin' ? 'admin@edupath.lk' : 'student@edupath.lk')
    setPassword('password123')
  }

  return (
    <AuthShell>
      <form className="auth-diag-form" onSubmit={handleSubmit}>
        <h1 className="auth-diag-title">Hi there, great to see you</h1>

        <label>Email*</label>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="email@example.com"
        />

        <label>Password*</label>
        <div className="auth-password-wrapper">
          <input
            type={showPassword ? 'text' : 'password'}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="**************"
          />
          <button
            type="button"
            className="auth-password-toggle"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? 'Hide' : 'Show'}
          </button>
        </div>

        <div className="auth-diag-row">
          <label className="auth-diag-checkbox">
            <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} />
            Remember me
          </label>
          <a className="auth-diag-forgot" onClick={(e) => e.preventDefault()} href="#forgot">Forgot password?</a>
        </div>

        <label className="auth-diag-role-label">Log in as</label>
        <div className="segmented-control auth-diag-segmented">
          <button
            type="button"
            className={'segmented-option' + (role === 'student' ? ' active' : '')}
            onClick={() => setRole('student')}
          >
            Student
          </button>
          <button
            type="button"
            className={'segmented-option' + (role === 'admin' ? ' active' : '')}
            onClick={() => setRole('admin')}
          >
            Administrator
          </button>
        </div>

        {error && <p className="auth-diag-error" style={{ color: '#dc2626', fontSize: 13, margin: '0 0 12px' }}>{error}</p>}

        <button type="submit" className="auth-diag-submit" disabled={loading}>
          {loading ? 'Logging in...' : 'Log In'}
        </button>

        <p className="auth-diag-switch">
          Don't have an account? <Link to="/register">Sign Up</Link>
        </p>

        <div className="auth-diag-demo">
          Demo:{' '}
          <a href="#demo-student" onClick={(e) => { e.preventDefault(); fillDemo('student') }}>student</a>
          {' / '}
          <a href="#demo-admin" onClick={(e) => { e.preventDefault(); fillDemo('admin') }}>admin</a>
        </div>
      </form>
    </AuthShell>
  )
}
