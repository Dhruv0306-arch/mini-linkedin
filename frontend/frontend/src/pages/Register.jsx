import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import AuthCard from '../components/AuthCard'
import { Alert, Spinner } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useTitle } from '../lib/useTitle'
import { btnPrimary, input, label } from '../styles'

// The backend allows passwords of 6 to 72 characters.
const MIN_PASSWORD = 6
const MAX_PASSWORD = 72

export default function Register() {
  useTitle('Join now')
  const { user, register } = useAuth()

  const [form, setForm] = useState({ fullName: '', email: '', password: '', confirm: '' })
  const [errors, setErrors] = useState({})
  const [apiError, setApiError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (user) return <Navigate to="/jobs" replace />

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setApiError('')

    const found = {}
    if (!form.fullName.trim()) found.fullName = 'Please enter your name'
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) found.email = 'Enter a valid email address'
    if (form.password.length < MIN_PASSWORD) found.password = `Use at least ${MIN_PASSWORD} characters`
    else if (form.password.length > MAX_PASSWORD) found.password = `Use at most ${MAX_PASSWORD} characters`
    if (form.confirm !== form.password) found.confirm = 'Passwords do not match'
    setErrors(found)
    if (Object.keys(found).length > 0) return

    setSubmitting(true)
    try {
      await register({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        password: form.password,
      })
    } catch (err) {
      setApiError(err.message)
      setSubmitting(false)
    }
  }

  const fieldError = (name) =>
    errors[name] ? <p className="mt-1 text-xs text-red-600">{errors[name]}</p> : null

  return (
    <AuthCard
      title="Join MiniLinked"
      subtitle="Create an account to apply for jobs and post openings."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-brand-600 hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Alert>{apiError}</Alert>

        <div>
          <label htmlFor="fullName" className={label}>
            Full name
          </label>
          <input
            id="fullName"
            autoComplete="name"
            className={input}
            value={form.fullName}
            onChange={set('fullName')}
            autoFocus
          />
          {fieldError('fullName')}
        </div>
        <div>
          <label htmlFor="email" className={label}>
            Email
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            className={input}
            value={form.email}
            onChange={set('email')}
          />
          {fieldError('email')}
        </div>
        <div>
          <label htmlFor="password" className={label}>
            Password
          </label>
          <input
            id="password"
            type="password"
            autoComplete="new-password"
            className={input}
            value={form.password}
            onChange={set('password')}
          />
          {fieldError('password')}
          {!errors.password && (
            <p className="mt-1 text-xs text-slate-400">{MIN_PASSWORD}–{MAX_PASSWORD} characters</p>
          )}
        </div>
        <div>
          <label htmlFor="confirm" className={label}>
            Confirm password
          </label>
          <input
            id="confirm"
            type="password"
            autoComplete="new-password"
            className={input}
            value={form.confirm}
            onChange={set('confirm')}
          />
          {fieldError('confirm')}
        </div>

        <button type="submit" className={`${btnPrimary} w-full`} disabled={submitting}>
          {submitting && <Spinner className="h-4 w-4" />}
          Agree and join
        </button>
      </form>
    </AuthCard>
  )
}
