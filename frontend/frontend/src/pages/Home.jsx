import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api/client'
import JobCard from '../components/JobCard'
import { Alert, JobCardSkeleton } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useTitle } from '../lib/useTitle'
import { btnOutline, btnPrimary, input } from '../styles'

export default function Home() {
  useTitle('')
  const { user } = useAuth()
  const navigate = useNavigate()

  const [q, setQ] = useState('')
  const [place, setPlace] = useState('')
  const [latest, setLatest] = useState({ status: 'loading', jobs: [], total: 0, error: '' })

  useEffect(() => {
    let cancelled = false
    api
      .listJobs({ page_size: 6, sort: 'newest' })
      .then((data) => {
        if (!cancelled) setLatest({ status: 'ready', jobs: data.results, total: data.total, error: '' })
      })
      .catch((err) => {
        if (!cancelled) setLatest({ status: 'error', jobs: [], total: 0, error: err.message })
      })
    return () => {
      cancelled = true
    }
  }, [])

  const handleSearch = (e) => {
    e.preventDefault()
    const params = new URLSearchParams()
    if (q.trim()) params.set('q', q.trim())
    if (place.trim()) params.set('location', place.trim())
    const qs = params.toString()
    navigate(qs ? `/jobs?${qs}` : '/jobs')
  }

  return (
    <>
      <section className="border-b border-slate-200 bg-gradient-to-b from-white to-brand-50">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <h1 className="text-4xl font-bold leading-tight tracking-tight text-slate-900 sm:text-5xl">
              Find the role that moves your career{' '}
              <span className="text-brand-600">forward</span>
            </h1>
            <p className="mt-4 max-w-xl text-lg text-slate-600">
              Search openings by skill, location and salary, apply in a click, and post your own
              jobs when you are hiring.
            </p>

            <form
              onSubmit={handleSearch}
              className="mt-8 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:flex-row"
            >
              <label className="sr-only" htmlFor="home-q">
                Job title, skill or company
              </label>
              <input
                id="home-q"
                className={`${input} sm:flex-[1.4]`}
                placeholder="Job title, skill or keyword"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
              <label className="sr-only" htmlFor="home-loc">
                Location
              </label>
              <input
                id="home-loc"
                className={`${input} sm:flex-1`}
                placeholder="City or location"
                value={place}
                onChange={(e) => setPlace(e.target.value)}
              />
              <button type="submit" className={btnPrimary}>
                Search
              </button>
            </form>

            {!user && (
              <p className="mt-5 text-sm text-slate-600">
                New here?{' '}
                <Link to="/register" className="font-semibold text-brand-600 hover:underline">
                  Create a free account
                </Link>{' '}
                to apply and post jobs.
              </p>
            )}
          </div>

          <div className="hidden gap-4 lg:grid">
            {[
              ['Smart search', 'Phrases, OR and -exclude work in the search box.'],
              ['Skill filters', 'Match all or any of the skills you care about.'],
              ['One-click apply', 'Add a cover note and track every application.'],
            ].map(([title, text]) => (
              <div key={title} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <p className="font-semibold text-slate-900">{title}</p>
                <p className="mt-1 text-sm text-slate-500">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        <div className="mb-6 flex items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Latest jobs</h2>
            {latest.status === 'ready' && (
              <p className="mt-1 text-sm text-slate-500">
                {latest.total} open {latest.total === 1 ? 'position' : 'positions'}
              </p>
            )}
          </div>
          <Link to="/jobs" className={btnOutline}>
            View all jobs
          </Link>
        </div>

        {latest.status === 'error' && <Alert>{latest.error}</Alert>}

        <div className="grid gap-4 md:grid-cols-2">
          {latest.status === 'loading' &&
            Array.from({ length: 4 }, (_, i) => <JobCardSkeleton key={i} />)}
          {latest.jobs.map((job) => (
            <JobCard key={job.id} job={job} />
          ))}
        </div>

        {latest.status === 'ready' && latest.jobs.length === 0 && (
          <p className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center text-sm text-slate-500">
            No jobs have been posted yet.{' '}
            <Link to={user ? '/jobs/new' : '/register'} className="font-semibold text-brand-600 hover:underline">
              {user ? 'Post the first one' : 'Join and post the first one'}
            </Link>
            .
          </p>
        )}
      </section>
    </>
  )
}
