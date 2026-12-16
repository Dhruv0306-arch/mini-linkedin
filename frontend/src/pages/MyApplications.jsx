import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client'
import Page from '../components/Page'
import { Alert, CompanyAvatar, EmptyState, JobCardSkeleton } from '../components/ui'
import { formatDate } from '../lib/format'
import { useTitle } from '../lib/useTitle'
import { btnPrimary, card } from '../styles'

export default function MyApplications() {
  useTitle('My applications')
  const [state, setState] = useState({ status: 'loading', apps: [], jobs: {}, error: '' })

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const apps = await api.myApplications()
        // Applications only store job_id, so fetch each job to show its title and company.
        const ids = [...new Set(apps.map((a) => a.job_id))]
        const results = await Promise.allSettled(ids.map((jobId) => api.getJob(jobId)))
        const jobs = {}
        results.forEach((r, i) => {
          if (r.status === 'fulfilled') jobs[ids[i]] = r.value
        })
        if (!cancelled) setState({ status: 'ready', apps, jobs, error: '' })
      } catch (err) {
        if (!cancelled) setState({ status: 'error', apps: [], jobs: {}, error: err.message })
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [])

  const { status, apps, jobs, error } = state

  return (
    <Page
      narrow
      title="My applications"
      subtitle={status === 'ready' ? `${apps.length} ${apps.length === 1 ? 'application' : 'applications'}` : undefined}
    >
      {status === 'error' && <Alert>{error}</Alert>}

      {status === 'loading' && (
        <div className="space-y-4">
          {Array.from({ length: 3 }, (_, i) => (
            <JobCardSkeleton key={i} />
          ))}
        </div>
      )}

      {status === 'ready' && apps.length === 0 && (
        <EmptyState
          title="You haven't applied to any jobs yet"
          message="Browse open positions and apply with one click."
          action={
            <Link to="/jobs" className={btnPrimary}>
              Browse jobs
            </Link>
          }
        />
      )}

      {status === 'ready' && apps.length > 0 && (
        <ul className="space-y-4">
          {apps.map((app) => {
            const job = jobs[app.job_id]
            return (
              <li key={app.id} className={`${card} p-5`}>
                <div className="flex gap-4">
                  <CompanyAvatar name={job ? job.company_name : '?'} />
                  <div className="min-w-0 flex-1">
                    {job ? (
                      <>
                        <h2 className="truncate text-base font-semibold text-slate-900">
                          <Link to={`/jobs/${job.id}`} className="hover:text-brand-600 hover:underline">
                            {job.title}
                          </Link>
                        </h2>
                        <p className="text-sm text-slate-700">
                          {job.company_name} · <span className="text-slate-500">{job.location}</span>
                        </p>
                      </>
                    ) : (
                      <>
                        <h2 className="text-base font-semibold text-slate-900">Job no longer available</h2>
                        <p className="text-sm text-slate-500">This posting was removed after you applied.</p>
                      </>
                    )}
                    <p className="mt-1 text-xs text-slate-500">Applied on {formatDate(app.created_at)}</p>
                    {app.cover_note && (
                      <blockquote className="mt-3 whitespace-pre-line border-l-2 border-brand-100 pl-3 text-sm text-slate-600">
                        {app.cover_note}
                      </blockquote>
                    )}
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </Page>
  )
}
