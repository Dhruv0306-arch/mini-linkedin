// One place that knows how to talk to the FastAPI backend.

const BASE_URL = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000').replace(/\/$/, '')
const TOKEN_KEY = 'minilinked_token'

// localStorage can throw (private windows, blocked storage), so every access is guarded.
export const tokenStore = {
  get() {
    try {
      return localStorage.getItem(TOKEN_KEY)
    } catch {
      return null
    }
  },
  set(token) {
    try {
      localStorage.setItem(TOKEN_KEY, token)
    } catch {
      /* ignore */
    }
  },
  clear() {
    try {
      localStorage.removeItem(TOKEN_KEY)
    } catch {
      /* ignore */
    }
  },
}

// AuthContext registers a callback here so an expired token logs the user out everywhere.
let unauthorizedHandler = null
export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

// FastAPI sends `detail` as a string for HTTPExceptions and as a list for validation (422) errors.
function messageFromDetail(detail) {
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) {
    return detail
      .map((d) => {
        const field = Array.isArray(d.loc)
          ? d.loc.filter((p) => p !== 'body' && p !== 'query').join('.')
          : ''
        return field ? `${field}: ${d.msg}` : d.msg
      })
      .join('; ')
  }
  return 'Something went wrong. Please try again.'
}

function buildUrl(path, params) {
  let url = BASE_URL + path
  if (params) {
    const qs = new URLSearchParams()
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== '') qs.set(key, String(value))
    }
    const s = qs.toString()
    if (s) url += `?${s}`
  }
  return url
}

async function request(path, { method = 'GET', body, form, params, auth = true } = {}) {
  const headers = {}
  const token = tokenStore.get()
  if (auth && token) headers.Authorization = `Bearer ${token}`

  let payload
  if (form) {
    // OAuth2PasswordRequestForm on the backend expects form-encoded data, not JSON.
    headers['Content-Type'] = 'application/x-www-form-urlencoded'
    payload = new URLSearchParams(form).toString()
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    payload = JSON.stringify(body)
  }

  let res
  try {
    res = await fetch(buildUrl(path, params), { method, headers, body: payload })
  } catch {
    throw new ApiError('Cannot reach the server. Is the backend running?', 0)
  }

  if (res.status === 204) return null

  let data = null
  try {
    data = await res.json()
  } catch {
    /* empty or non-JSON body */
  }

  if (!res.ok) {
    // A 401 on a request that carried a token means the token expired or is invalid.
    if (res.status === 401 && auth && token && unauthorizedHandler) unauthorizedHandler()
    throw new ApiError(messageFromDetail(data?.detail), res.status)
  }
  return data
}

export const api = {
  // auth
  register: (payload) => request('/auth/register', { method: 'POST', body: payload, auth: false }),
  login: (email, password) =>
    request('/auth/login', { method: 'POST', form: { username: email, password }, auth: false }),

  // current user
  me: () => request('/users/me'),
  myApplications: () => request('/users/me/applications'),

  // jobs
  listJobs: (params) => request('/jobs', { params, auth: false }),
  getJob: (id) => request(`/jobs/${id}`, { auth: false }),
  createJob: (payload) => request('/jobs', { method: 'POST', body: payload }),
  updateJob: (id, payload) => request(`/jobs/${id}`, { method: 'PUT', body: payload }),
  deleteJob: (id) => request(`/jobs/${id}`, { method: 'DELETE' }),
  applyToJob: (id, coverNote) =>
    request(`/jobs/${id}/apply`, { method: 'POST', body: { cover_note: coverNote || null } }),
}
