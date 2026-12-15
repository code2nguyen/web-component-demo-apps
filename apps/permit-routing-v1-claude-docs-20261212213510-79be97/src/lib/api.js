// Fetch glue: JSON, CSRF header for writes, cancellation through AbortController and one
// error type that screens turn into c2n error states.
let csrfToken = null

export class ApiError extends Error {
  constructor(status, body) {
    super(body?.message || body?.error || `Request failed (${status})`)
    this.status = status
    this.body = body
    this.details = body?.details ?? []
  }
}

const listeners = new Set()
export const onUnauthorized = fn => listeners.add(fn)

async function token() {
  if (!csrfToken) {
    const res = await fetch('/api/csrf', { credentials: 'same-origin' })
    csrfToken = (await res.json()).token
  }
  return csrfToken
}

export async function api(path, { method = 'GET', body, signal, retryCsrf = true } = {}) {
  const headers = { accept: 'application/json' }
  if (body !== undefined) headers['content-type'] = 'application/json'
  if (method !== 'GET' && !path.startsWith('/api/auth/')) headers['x-csrf-token'] = await token()
  let res
  try {
    res = await fetch(path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal, credentials: 'same-origin' })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new ApiError(0, { message: navigator.onLine ? 'The server could not be reached. Check your connection and try again.' : 'You are offline. Your changes stay on screen; try again when you are back online.' })
  }
  const text = await res.text()
  let data = null
  try { data = text ? JSON.parse(text) : null } catch { data = { message: text } }
  if (res.status === 403 && data?.error === 'Invalid CSRF token' && retryCsrf) {
    csrfToken = null
    return api(path, { method, body, signal, retryCsrf: false })
  }
  if (res.status === 401 && !path.startsWith('/api/auth/')) listeners.forEach(fn => fn())
  if (!res.ok) throw new ApiError(res.status, data)
  return data
}

export const resetCsrf = () => { csrfToken = null }

// Keeps only the newest request of a kind: starting one aborts the previous.
export function latest() {
  let controller = null
  return async (fn) => {
    controller?.abort()
    const mine = controller = new AbortController()
    try {
      return await fn(mine.signal)
    } finally { if (controller === mine) controller = null }
  }
}

export const isAbort = error => error?.name === 'AbortError'
export const newKey = () => crypto.randomUUID()
