import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../api/client'
import JobCard from '../components/JobCard'
import Page from '../components/Page'
import Pagination from '../components/Pagination'
import { Alert, EmptyState, JobCardSkeleton } from '../components/ui'
import { useTitle } from '../lib/useTitle'
import { btnGhost, btnOutline, btnPrimary, card, input, label } from '../styles'

const PAGE_SIZE = 10
const FILTER_KEYS = ['location', 'company', 'skill', 'match', 'remote', 'salary_min', 'salary_max']

const SORTS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'relevance', label: 'Most relevant' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'salary_high', label: 'Salary: high to low' },
  { value: 'salary_low', label: 'Salary: low to high' },
]

// The backend rejects sort=relevance without a search term, so we pick a safe sort here.
function effectiveSort(p) {
  const q = (p.get('q') || '').trim()
  const sort = p.get('sort') || ''
  if (sort === 'relevance') return q ? 'relevance' : 'newest'
  if (sort) return sort
  return q ? 'relevance' : 'newest'
}

function pageOf(p) {
  return Math.max(1, parseInt(p.get('page') || '1', 10) || 1)
}

// Turns the URL query string into the parameters the API understands.
function buildRequest(p) {
  const skill = (p.get('skill') || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .join(',')
  return {
    q: (p.get('q') || '').trim(),
    location: p.get('location') || '',
    company: p.get('company') || '',
    skill,
    match: skill ? p.get('match') || 'all' : '',
    remote: p.get('remote') || '',
    salary_min: p.get('salary_min') || '',
    salary_max: p.get('salary_max') || '',
    sort: effectiveSort(p),
    page: pageOf(p),
    page_size: PAGE_SIZE,
  }
}

function SearchBar({ initial, onSearch }) {
  const [q, setQ] = useState(initial)
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        onSearch(q.trim())
      }}
      className={`${card} flex flex-col gap-3 p-3 sm:flex-row`}
      role="search"
    >
      <label htmlFor="search-q" className="sr-only">
        Search jobs
      </label>
      <input
        id="search-q"
        className={input}
        placeholder='Search title, company or description. Try "backend engineer", python OR java, -intern'
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      <button type="submit" className={btnPrimary}>
        Search
      </button>
    </form>
  )
}

function Filters({ initial, onApply, onClear, hasFilters }) {
  const [f, setF] = useState(initial)
  const set = (field) => (e) => setF((prev) => ({ ...prev, [field]: e.target.value }))

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        onApply(f)
      }}
      className={`${card} space-y-4 p-5`}
    >
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-900">Filters</h2>
        {hasFilters && (
          <button type="button" onClick={onClear} className="text-xs font-medium text-brand-600 hover:underline">
            Clear all
          </button>
        )}
      </div>

      <div>
        <label htmlFor="f-location" className={label}>
          Location
        </label>
        <input id="f-location" className={input} value={f.location} onChange={set('location')} placeholder="e.g. Delhi" />
      </div>

      <div>
        <label htmlFor="f-company" className={label}>
          Company
        </label>
        <input id="f-company" className={input} value={f.company} onChange={set('company')} placeholder="e.g. Acme" />
      </div>

      <div>
        <label htmlFor="f-skill" className={label}>
          Skills
        </label>
        <input id="f-skill" className={input} value={f.skill} onChange={set('skill')} placeholder="python, docker" />
        <p className="mt-1 text-xs text-slate-400">Separate skills with commas</p>
        <select
          aria-label="Skill matching"
          className={`${input} mt-2`}
          value={f.match}
          onChange={set('match')}
        >
          <option value="all">Must have all skills</option>
          <option value="any">Any of these skills</option>
        </select>
      </div>

      <div>
        <label htmlFor="f-remote" className={label}>
          Work type
        </label>
        <select id="f-remote" className={input} value={f.remote} onChange={set('remote')}>
          <option value="">Any</option>
          <option value="true">Remote only</option>
          <option value="false">On-site only</option>
        </select>
      </div>

      <div>
        <span className={label}>Salary range</span>
        <div className="flex items-center gap-2">
          <input
            aria-label="Minimum salary"
            type="number"
            min="0"
            className={input}
            placeholder="Min"
            value={f.salary_min}
            onChange={set('salary_min')}
          />
          <span className="text-slate-400">–</span>
          <input
            aria-label="Maximum salary"
            type="number"
            min="0"
            className={input}
            placeholder="Max"
            value={f.salary_max}
            onChange={set('salary_max')}
          />
        </div>
        <p className="mt-1 text-xs text-slate-400">Jobs without a salary are hidden when this is set</p>
      </div>

      <button type="submit" className={`${btnPrimary} w-full`}>
        Apply filters
      </button>
    </form>
  )
}

export default function Jobs() {
  useTitle('Jobs')
  const [params, setParams] = useSearchParams()
  const [showFilters, setShowFilters] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [state, setState] = useState({ status: 'loading', data: null, error: '' })

  const key = params.toString()
  const q = (params.get('q') || '').trim()
  const sort = effectiveSort(params)
  const hasFilters = FILTER_KEYS.some((k) => params.get(k))

  useEffect(() => {
    let cancelled = false
    setState((s) => ({ ...s, status: 'loading', error: '' }))
    api
      .listJobs(buildRequest(new URLSearchParams(key)))
      .then((data) => {
        if (!cancelled) setState({ status: 'ready', data, error: '' })
      })
      .catch((err) => {
        if (!cancelled) setState({ status: 'error', data: null, error: err.message })
      })
    return () => {
      cancelled = true
    }
  }, [key, reloadKey])

  // Merge changes into the URL. Empty values are removed; anything except a page change resets to page 1.
  const update = (patch) => {
    const next = new URLSearchParams(params)
    Object.entries(patch).forEach(([k, v]) => {
      if (v === '' || v === null || v === undefined) next.delete(k)
      else next.set(k, String(v))
    })
    if (!('page' in patch)) next.delete('page')
    setParams(next)
  }

  const applyFilters = (f) => {
    update({
      location: f.location.trim(),
      company: f.company.trim(),
      skill: f.skill
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .join(','),
      match: f.match === 'any' ? 'any' : '',
      remote: f.remote,
      salary_min: f.salary_min,
      salary_max: f.salary_max,
    })
    setShowFilters(false)
  }

  const clearFilters = () => {
    const blank = Object.fromEntries(FILTER_KEYS.map((k) => [k, '']))
    update(blank)
  }

  const changePage = (p) => {
    update({ page: p === 1 ? '' : p })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const data = state.data
  const initialFilters = {
    location: params.get('location') || '',
    company: params.get('company') || '',
    skill: params.get('skill') || '',
    match: params.get('match') === 'any' ? 'any' : 'all',
    remote: params.get('remote') || '',
    salary_min: params.get('salary_min') || '',
    salary_max: params.get('salary_max') || '',
  }

  return (
    <Page title="Find jobs">
      <SearchBar key={`q-${q}`} initial={q} onSearch={(value) => update({ q: value })} />

      <div className="mt-6 grid gap-6 lg:grid-cols-[280px_1fr]">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <button
            type="button"
            className={`${btnOutline} mb-3 w-full lg:hidden`}
            onClick={() => setShowFilters((s) => !s)}
            aria-expanded={showFilters}
          >
            {showFilters ? 'Hide filters' : 'Show filters'}
          </button>
          <div className={`${showFilters ? 'block' : 'hidden'} lg:block`}>
            <Filters
              key={`f-${key}`}
              initial={initialFilters}
              onApply={applyFilters}
              onClear={clearFilters}
              hasFilters={hasFilters}
            />
          </div>
        </aside>

        <section aria-live="polite">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-600">
              {state.status === 'ready' && data ? (
                <>
                  <span className="font-semibold text-slate-900">{data.total}</span>{' '}
                  {data.total === 1 ? 'job' : 'jobs'} found
                  {q && (
                    <>
                      {' '}
                      for “<span className="font-medium">{q}</span>”
                    </>
                  )}
                </>
              ) : (
                ' '
              )}
            </p>
            <div className="flex items-center gap-2">
              <label htmlFor="sort" className="whitespace-nowrap text-sm text-slate-500">
                Sort by
              </label>
              <select
                id="sort"
                className={`${input} w-auto`}
                value={sort}
                onChange={(e) => update({ sort: e.target.value })}
              >
                {SORTS.filter((s) => s.value !== 'relevance' || q).map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {state.status === 'error' && (
            <div className="space-y-3">
              <Alert>{state.error}</Alert>
              <button type="button" className={btnGhost} onClick={() => setReloadKey((k) => k + 1)}>
                Try again
              </button>
            </div>
          )}

          {state.status === 'loading' && (
            <div className="space-y-4">
              {Array.from({ length: 4 }, (_, i) => (
                <JobCardSkeleton key={i} />
              ))}
            </div>
          )}

          {state.status === 'ready' && data && data.results.length === 0 && (
            <EmptyState
              title="No jobs match your search"
              message="Try different keywords or remove some filters."
              action={
                (q || hasFilters) && (
                  <Link to="/jobs" className={btnOutline}>
                    Reset search
                  </Link>
                )
              }
            />
          )}

          {state.status === 'ready' && data && data.results.length > 0 && (
            <>
              <div className="space-y-4">
                {data.results.map((job) => (
                  <JobCard key={job.id} job={job} />
                ))}
              </div>
              <Pagination page={data.page} totalPages={data.total_pages} onChange={changePage} />
            </>
          )}
        </section>
      </div>
    </Page>
  )
}
