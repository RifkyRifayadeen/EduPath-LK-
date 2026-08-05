import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import AuthShell from '../components/AuthShell'

export default function Register() {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const { register } = useAuth()
  const navigate = useNavigate()

  function handleSubmit(e) {
    e.preventDefault()
    register(fullName, email, password)
    navigate('/')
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

        <button type="submit" className="auth-diag-submit">Sign Up</button>

        <p className="auth-diag-switch">
          Already have an account? <Link to="/login">Log In</Link>
        </p>
      </form>
    </AuthShell>
  )
}
