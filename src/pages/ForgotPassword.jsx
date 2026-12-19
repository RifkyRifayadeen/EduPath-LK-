import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import AuthShell from '../components/AuthShell'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { resetPassword } = useAuth()

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await resetPassword(email)
      setSent(true)
    } catch (err) {
      setError(err.message || 'Could not send the email. Please try again')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell>
      <form className="auth-diag-form" onSubmit={handleSubmit}>
        <h1 className="auth-diag-title">Forgot your password?</h1>

        {sent ? (
          <>
            <p className="auth-diag-success">
              If an account exists for <strong>{email.trim()}</strong>, we have sent an email with a link to
              choose a new password. Check your inbox and also your spam folder.
            </p>
            <p className="auth-diag-switch">
              <Link to="/login">Back to Log In</Link>
            </p>
          </>
        ) : (
          <>
            <p className="auth-diag-hint">Enter the email address of your account. We will send you a link to choose a new password.</p>

            <label>Email*</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="email@example.com"
            />

            {error && <p className="auth-diag-error" style={{ color: '#dc2626', fontSize: 13, margin: '0 0 12px' }}>{error}</p>}

            <button type="submit" className="auth-diag-submit" disabled={loading}>
              {loading ? 'Sending...' : 'Send reset link'}
            </button>

            <p className="auth-diag-switch">
              Remembered it? <Link to="/login">Log In</Link>
            </p>
          </>
        )}
      </form>
    </AuthShell>
  )
}
