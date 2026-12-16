import { Link } from 'react-router-dom'
import { formatSalary, timeAgo } from '../lib/format'
import { CompanyAvatar, SkillChip } from './ui'

const MAX_SKILLS = 5

export default function JobCard({ job }) {
  const salary = formatSalary(job.salary_min, job.salary_max)
  const extra = job.skills.length - MAX_SKILLS

  return (
    <article className="group relative rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
      <div className="flex gap-4">
        <CompanyAvatar name={job.company_name} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="truncate text-base font-semibold text-slate-900 group-hover:text-brand-600">
                <Link to={`/jobs/${job.id}`} className="after:absolute after:inset-0">
                  {job.title}
                </Link>
              </h3>
              <p className="truncate text-sm text-slate-700">{job.company_name}</p>
            </div>
            <span className="shrink-0 text-xs text-slate-500">{timeAgo(job.created_at)}</span>
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-500">
            <span>{job.location}</span>
            {job.remote && (
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                Remote
              </span>
            )}
            {salary && <span className="font-medium text-slate-700">{salary}</span>}
          </div>

          {job.skills.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {job.skills.slice(0, MAX_SKILLS).map((s) => (
                <SkillChip key={s}>{s}</SkillChip>
              ))}
              {extra > 0 && <span className="self-center text-xs text-slate-500">+{extra} more</span>}
            </div>
          )}
        </div>
      </div>
    </article>
  )
}
