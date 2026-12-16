import { useState } from 'react'
import { input } from '../styles'

// Type a skill and press Enter or comma to turn it into a chip.
// The backend lowercases skills, so we do the same here to avoid duplicates.
export default function SkillsInput({ value, onChange, id }) {
  const [draft, setDraft] = useState('')

  const add = (raw) => {
    const skill = raw.trim().toLowerCase()
    if (skill && !value.includes(skill)) onChange([...value, skill])
    setDraft('')
  }

  const remove = (skill) => onChange(value.filter((s) => s !== skill))

  const onKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      add(draft)
    } else if (e.key === 'Backspace' && draft === '' && value.length > 0) {
      onChange(value.slice(0, -1))
    }
  }

  return (
    <div>
      {value.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-2">
          {value.map((skill) => (
            <span
              key={skill}
              className="inline-flex items-center gap-1 rounded-full bg-brand-50 py-0.5 pl-3 pr-1.5 text-xs font-medium text-brand-700"
            >
              {skill}
              <button
                type="button"
                onClick={() => remove(skill)}
                className="rounded-full p-0.5 hover:bg-brand-100"
                aria-label={`Remove ${skill}`}
              >
                <svg className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </span>
          ))}
        </div>
      )}
      <input
        id={id}
        className={input}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={onKeyDown}
        onBlur={() => draft.trim() && add(draft)}
        placeholder="Type a skill and press Enter (e.g. python)"
      />
    </div>
  )
}
