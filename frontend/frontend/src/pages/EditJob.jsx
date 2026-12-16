import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../api/client'
import JobForm from '../components/JobForm'
import Page from '../components/Page'
import { Alert, EmptyState, PageSpinner } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useTitle } from '../lib/useTitle'
import { btnOutline } from '../styles'

export default function EditJob() {
  useTitle('Edit job')
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [state, setState] = useState({ status: 'loading', job: null, error: '', code: 0 })

  useEffect(() => {
    let cancelled = false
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

  if (state.status === 'loading') return <PageSpinner label="Loading job…" />

  if (state.status === 'error') {
    return (
      <Page narrow>
        <EmptyState
          title={state.code === 404 ? 'Job not found' : 'Could not load this job'}
          message={state.code === 404 ? 'It may have been deleted.' : state.error}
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

  // The backend enforces this too; checking here just gives a friendlier screen.
  if (job.posted_by !== user.id) {
    return (
      <Page narrow>
        <EmptyState
          title="You can't edit this job"
          message="Only the person who posted a job can change it."
          action={
            <Link to={`/jobs/${job.id}`} className={btnOutline}>
              Back to the job
            </Link>
          }
        />
      </Page>
    )
  }

  const handleSubmit = async (payload) => {
    await api.updateJob(job.id, payload)
    navigate(`/jobs/${job.id}`)
  }

  return (
    <Page narrow title="Edit job" subtitle={`${job.title} · ${job.company_name}`}>
      {(job.salary_min !== null || job.salary_max !== null) && (
        <Alert type="info" className="mb-4">
          Salary values can be changed here but not removed, because the API ignores empty fields when updating.
        </Alert>
      )}
      <JobForm job={job} submitLabel="Save changes" onSubmit={handleSubmit} onCancel={() => navigate(`/jobs/${job.id}`)} />
    </Page>
  )
}
