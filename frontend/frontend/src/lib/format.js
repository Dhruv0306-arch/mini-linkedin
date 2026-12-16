// Small formatting helpers used across the UI.

// The API may return datetimes without a timezone suffix. Treat those as UTC
// so "posted 3 hours ago" doesn't drift by the viewer's offset.
function parseDate(iso) {
  if (!iso) return null
  const hasZone = /[zZ]|[+-]\d\d:?\d\d$/.test(iso)
  const d = new Date(hasZone ? iso : `${iso}Z`)
  return Number.isNaN(d.getTime()) ? null : d
}

export function timeAgo(iso) {
  const d = parseDate(iso)
  if (!d) return ''
  const seconds = Math.max(0, Math.floor((Date.now() - d.getTime()) / 1000))
  if (seconds < 60) return 'Just now'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days}d ago`
  const months = Math.floor(days / 30)
  if (months < 12) return `${months}mo ago`
  return `${Math.floor(months / 12)}y ago`
}

export function formatDate(iso) {
  const d = parseDate(iso)
  if (!d) return ''
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

const num = (n) => Number(n).toLocaleString('en-IN')

// The API stores plain integers with no currency, so we show them as-is.
export function formatSalary(min, max) {
  const hasMin = min !== null && min !== undefined
  const hasMax = max !== null && max !== undefined
  if (hasMin && hasMax) return min === max ? num(min) : `${num(min)} – ${num(max)}`
  if (hasMin) return `From ${num(min)}`
  if (hasMax) return `Up to ${num(max)}`
  return null
}

export function initials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0][0].toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

const AVATAR_COLORS = [
  'bg-sky-600',
  'bg-emerald-600',
  'bg-violet-600',
  'bg-amber-600',
  'bg-rose-600',
  'bg-teal-600',
  'bg-indigo-600',
  'bg-orange-600',
]

// Same company name always gets the same colour.
export function avatarColor(text = '') {
  let hash = 0
  for (let i = 0; i < text.length; i += 1) hash = (hash * 31 + text.charCodeAt(i)) | 0
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length]
}
