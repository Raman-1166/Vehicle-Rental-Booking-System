import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { validateEmail, validateMobile } from '../utils/validators'

export function LoginPage() {
  const { login } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [mobile, setMobile] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    const emailErr = validateEmail(email)
    if (emailErr) return setError(emailErr)

    const mobileErr = validateMobile(mobile)
    if (mobileErr) return setError(mobileErr)

    setBusy(true)
    try {
      const user = await login({ email, mobile })
      showToast(`Welcome back, ${user.name}!`)
      navigate('/', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card card">
        <div className="auth-header">
          <div className="brand-mark brand-mark-lg">FF</div>
          <h1>Sign in to FleetFlow</h1>
          <p className="muted">Enter your registered customer email and mobile number.</p>
        </div>

        <form onSubmit={handleSubmit} className="form-stack" noValidate>
          <div className="field">
            <label htmlFor="login-email">Email</label>
            <input
              id="login-email"
              type="email"
              placeholder="alex.morgan@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="login-mobile">Mobile Number</label>
            <input
              id="login-mobile"
              inputMode="numeric"
              placeholder="9876543210"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              required
            />
          </div>

          {error && (
            <div className="alert alert-error" role="alert">
              {error}
            </div>
          )}

          <button type="submit" className="btn btn-primary btn-full" disabled={busy}>
            {busy ? 'Signing in...' : 'Log in'}
          </button>
        </form>

        <p className="auth-footer">
          New customer? <Link to="/register">Create an account</Link>
        </p>
      </div>
    </div>
  )
}
