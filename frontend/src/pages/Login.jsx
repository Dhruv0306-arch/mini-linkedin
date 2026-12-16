import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import AuthCard from '../components/AuthCard'
import { Alert, Spinner } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useTitle } from '../lib/useTitle'
import { btnPrimary, input, label } from '../styles'

export default function Login() {
  useTitle('Sign in')
  const { user, login } = useAuth()
  const location = useLocation()
  const from = location.state?.from?.pathname || '/jobs'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Already signed in (or just signed in): go back to where the visitor was heading.
  if (user) return <Navigate to={from} replace />

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!email.trim() || !password) {
      setError('Please enter your email and password.')
      return
    }
    setSubmitting(true)
    try {
      await login(email.trim(), password)
    } catch (err) {
      setError(err.message)
      setSubmitting(false)
    }
  }

  return (
    <AuthCard
      title="Welcome back"
      subtitle="Sign in to apply for jobs and post openings."
      footer={
        <>
          New to MiniLinked?{' '}
          <Link to="/register" className="font-semibold text-brand-600 hover:underline">
            Join now
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {location.state?.from && !error && <Alert type="info">Please sign in to continue.</Alert>}
        <Alert>{error}</Alert>

        <div>
          <label htmlFor="email" className={label}>
            Email
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            className={input}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoFocus
          />
        </div>
        <div>
          <label htmlFor="password" className={label}>
            Password
          </label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            className={input}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <button type="submit" className={`${btnPrimary} w-full`} disabled={submitting}>
          {submitting && <Spinner className="h-4 w-4" />}
          Sign in
        </button>
      </form>
    </AuthCard>
  )
}
