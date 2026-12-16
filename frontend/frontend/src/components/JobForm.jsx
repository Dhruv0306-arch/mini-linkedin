import { useState } from 'react'
import { btnGhost, btnPrimary, card, input, label } from '../styles'
import SkillsInput from './SkillsInput'
import { Alert, Spinner } from './ui'

const EMPTY = {
  title: '',
  company_name: '',
  location: '',
  description: '',
  skills: [],
  salary_min: '',
  salary_max: '',
  remote: false,
}

// Turns the API's job object into form state (numbers/nulls become strings).
function toFormState(job) {
  if (!job) return EMPTY
  return {
    title: job.title,
    company_name: job.company_name,
    location: job.location,
    description: job.description,
    skills: job.skills ?? [],
    salary_min: job.salary_min ?? '',
    salary_max: job.salary_max ?? '',
    remote: job.remote,
  }
}

function validate(form) {
  const errors = {}
  if (!form.title.trim()) errors.title = 'Job title is required'
  if (!form.company_name.trim()) errors.company_name = 'Company name is required'
  if (!form.location.trim()) errors.location = 'Location is required'
  if (!form.description.trim()) errors.description = 'Please describe the role'

  const min = form.salary_min === '' ? null : Number(form.salary_min)
  const max = form.salary_max === '' ? null : Number(form.salary_max)
  if (min !== null && (!Number.isFinite(min) || min < 0)) errors.salary_min = 'Enter a valid amount'
  if (max !== null && (!Number.isFinite(max) || max < 0)) errors.salary_max = 'Enter a valid amount'
  if (!errors.salary_min && !errors.salary_max && min !== null && max !== null && min > max) {
    errors.salary_max = 'Maximum must be at least the minimum'
  }
  return errors
}

function FieldError({ message }) {
  return message ? <p className="mt-1 text-xs text-red-600">{message}</p> : null
}

export default function JobForm({ job, submitLabel, onSubmit, onCancel }) {
  const [form, setForm] = useState(() => toFormState(job))
  const [errors, setErrors] = useState({})
  const [apiError, setApiError] = useState('')
  const [saving, setSaving] = useState(false)

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setApiError('')
    const found = validate(form)
    setErrors(found)
    if (Object.keys(found).length > 0) return

    const payload = {
      title: form.title.trim(),
      company_name: form.company_name.trim(),
      location: form.location.trim(),
      description: form.description.trim(),
      skills: form.skills,
      salary_min: form.salary_min === '' ? null : Number(form.salary_min),
      salary_max: form.salary_max === '' ? null : Number(form.salary_max),
      remote: form.remote,
    }

    setSaving(true)
    try {
      await onSubmit(payload)
    } catch (err) {
      setApiError(err.message)
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className={`${card} space-y-5 p-6`}>
      <Alert>{apiError}</Alert>

      <div>
        <label htmlFor="title" className={label}>
          Job title
        </label>
        <input id="title" className={input} value={form.title} onChange={set('title')} placeholder="e.g. Backend Engineer" />
        <FieldError message={errors.title} />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="company" className={label}>
            Company
          </label>
          <input id="company" className={input} value={form.company_name} onChange={set('company_name')} placeholder="e.g. Acme Corp" />
          <FieldError message={errors.company_name} />
        </div>
        <div>
          <label htmlFor="location" className={label}>
            Location
          </label>
          <input id="location" className={input} value={form.location} onChange={set('location')} placeholder="e.g. Bengaluru" />
          <FieldError message={errors.location} />
        </div>
      </div>

      <div>
        <label htmlFor="description" className={label}>
          Description
        </label>
        <textarea
          id="description"
          rows={8}
          className={input}
          value={form.description}
          onChange={set('description')}
          placeholder="What will the person do? What are you looking for?"
        />
        <FieldError message={errors.description} />
      </div>

      <div>
        <label htmlFor="skills" className={label}>
          Skills
        </label>
        <SkillsInput id="skills" value={form.skills} onChange={(skills) => setForm((f) => ({ ...f, skills }))} />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="salary_min" className={label}>
            Minimum salary <span className="font-normal text-slate-400">(optional)</span>
          </label>
          <input id="salary_min" type="number" min="0" className={input} value={form.salary_min} onChange={set('salary_min')} />
          <FieldError message={errors.salary_min} />
        </div>
        <div>
          <label htmlFor="salary_max" className={label}>
            Maximum salary <span className="font-normal text-slate-400">(optional)</span>
          </label>
          <input id="salary_max" type="number" min="0" className={input} value={form.salary_max} onChange={set('salary_max')} />
          <FieldError message={errors.salary_max} />
        </div>
      </div>

      <label className="flex cursor-pointer items-center gap-3 text-sm text-slate-700">
        <input
          type="checkbox"
          className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-600"
          checked={form.remote}
          onChange={(e) => setForm((f) => ({ ...f, remote: e.target.checked }))}
        />
        This is a remote position
      </label>

      <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
        <button type="button" className={btnGhost} onClick={onCancel} disabled={saving}>
          Cancel
        </button>
        <button type="submit" className={btnPrimary} disabled={saving}>
          {saving && <Spinner className="h-4 w-4" />}
          {submitLabel}
        </button>
      </div>
    </form>
  )
}
