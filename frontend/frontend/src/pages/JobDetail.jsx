import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { api } from '../api/client'
import Page from '../components/Page'
import { Alert, CompanyAvatar, ConfirmDialog, EmptyState, PageSpinner, SkillChip, Spinner } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { formatDate, formatSalary, timeAgo } from '../lib/format'
import { useTitle } from '../lib/useTitle'
import { btnDangerOutline, btnOutline, btnPrimary, card, input, label } from '../styles'

function ApplyBox({ jobId, onApplied }) {
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await api.applyToJob(jobId, note.trim())
      onApplied()
    } catch (err) {
      // 400 means the user already applied, so show the applied state instead of an error.
      if (err.status === 400) onApplied()
      else setError(err.message)
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <h2 className="text-base font-semibold text-slate-900">Apply for this job</h2>
      <Alert>{error}</Alert>
      <div>
        <label htmlFor="cover" className={label}>
          Cover note <span className="font-normal text-slate-400">(optional)</span>
        </label>
        <textarea
          id="cover"
          rows={5}
          maxLength={2000}
          className={input}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Tell the hiring team why you are a great fit."
        />
      </div>
      <button type="submit" className={`${btnPrimary} w-full`} disabled={submitting}>
        {submitting && <Spinner className="h-4 w-4" />}
        Submit application
      </button>
    </form>
  )
}

export default function JobDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [state, setState] = useState({ status: 'loading', job: null, error: '', code: 0 })
  const [applied, setApplied] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  useTitle(state.job ? `${state.job.title} at ${state.job.company_name}` : 'Job')

  useEffect(() => {
    let cancelled = false
    setState({ status: 'loading', job: null, error: '', code: 0 })
    api
      .getJob(id)
      .then((job) => {
        if (!cancelled) setState({ status: 'ready', job, error: '', code: 0 })
      })
      .catch((err) => {
        if (!cancelled) setState({ status: 'error', job: null, error: err.message, code: err.status })
      })
    return () => {
      cancelled = true
    }
  }, [id])

  // Work out whether this user already applied, so we can show the right box.
  useEffect(() => {
    if (!user) {
      setApplied(false)
      return undefined
    }
    let cancelled = false
    api
      .myApplications()
      .then((apps) => {
        if (!cancelled) setApplied(apps.some((a) => a.job_id === Number(id)))
      })
      .catch(() => {
        /* not critical: the apply form still works and handles duplicates */
      })
    return () => {
      cancelled = true
    }
  }, [user, id])

  const handleDelete = async () => {
    setDeleting(true)
    setDeleteError('')
    try {
      await api.deleteJob(id)
      navigate('/jobs', { replace: true })
    } catch (err) {
      setDeleteError(err.message)
      setDeleting(false)
      setConfirmOpen(false)
    }
  }

  if (state.status === 'loading') return <PageSpinner label="Loading job…" />

  if (state.status === 'error') {
    return (
      <Page narrow>
        <EmptyState
          title={state.code === 404 ? 'Job not found' : 'Could not load this job'}
          message={
            state.code === 404
              ? 'It may have been removed by the person who posted it.'
              : state.error
          }
          action={
            <Link to="/jobs" className={btnOutline}>
              Browse all jobs
            </Link>
          }
        />
      </Page>
    )
  }

  const { job } = state
  const isOwner = Boolean(user) && job.posted_by === user.id
  const salary = formatSalary(job.salary_min, job.salary_max)

  return (
    <Page>
      <Link to="/jobs" className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:underline">
        ← Back to jobs
      </Link>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <article className={`${card} p-6`}>
            <div className="flex gap-4">
              <CompanyAvatar name={job.company_name} size="h-16 w-16 text-xl" />
              <div className="min-w-0">
                <h1 className="text-2xl font-bold tracking-tight text-slate-900">{job.title}</h1>
                <p className="mt-1 text-base text-slate-700">{job.company_name}</p>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-500">
                  <span>{job.location}</span>
                  {job.remote && (
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                      Remote
                    </span>
                  )}
                  <span>Posted {timeAgo(job.created_at)}</span>
                </div>
              </div>
            </div>

            {salary && (
              <div className="mt-5 rounded-lg bg-slate-50 px-4 py-3">
                <p className="text-xs uppercase tracking-wide text-slate-500">Salary</p>
                <p className="text-lg font-semibold text-slate-900">{salary}</p>
              </div>
            )}

            {job.skills.length > 0 && (
              <div className="mt-6">
                <h2 className="mb-2 text-sm font-semibold text-slate-900">Skills</h2>
                <div className="flex flex-wrap gap-2">
                  {job.skills.map((s) => (
                    <SkillChip key={s}>{s}</SkillChip>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-6 border-t border-slate-100 pt-6">
              <h2 className="mb-2 text-sm font-semibold text-slate-900">About the job</h2>
              <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">{job.description}</p>
            </div>
          </article>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className={`${card} p-5`}>
            {isOwner ? (
              <div className="space-y-3">
                <h2 className="text-base font-semibold text-slate-900">Your posting</h2>
                <p className="text-sm text-slate-500">You posted this job on {formatDate(job.created_at)}.</p>
                <Alert>{deleteError}</Alert>
                <Link to={`/jobs/${job.id}/edit`} className={`${btnPrimary} w-full`}>
                  Edit job
                </Link>
                <button type="button" className={`${btnDangerOutline} w-full`} onClick={() => setConfirmOpen(true)}>
                  Delete job
                </button>
              </div>
            ) : !user ? (
              <div className="space-y-3">
                <h2 className="text-base font-semibold text-slate-900">Interested in this job?</h2>
                <p className="text-sm text-slate-500">Sign in to send your application.</p>
                <Link to="/login" state={{ from: location }} className={`${btnPrimary} w-full`}>
                  Sign in to apply
                </Link>
                <Link to="/register" className={`${btnOutline} w-full`}>
                  Create an account
                </Link>
              </div>
            ) : applied ? (
              <div className="space-y-3">
                <Alert type="success">You have applied to this job. Good luck!</Alert>
                <Link to="/applications" className={`${btnOutline} w-full`}>
                  View my applications
                </Link>
              </div>
            ) : (
              <ApplyBox jobId={job.id} onApplied={() => setApplied(true)} />
            )}
          </div>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Delete this job?"
        message="This permanently removes the posting. This cannot be undone."
        confirmLabel="Delete job"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </Page>
  )
}
