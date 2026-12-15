// Thin fetch wrapper: JSON, the CSRF header on writes, AbortSignal support and one error shape
// ({ status, message, fields }) that screens turn into c2 error states.
let csrfToken = null
let lastActivity = Date.now()

export class ApiError extends Error {
  constructor(status, body) {
    super(body?.message ?? `Request failed (${status})`)
    this.status = status
    this.code = body?.error
    this.fields = body?.fields ?? null
    this.details = body
  }
}

async function csrf() {
  if (!csrfToken) {
    const response = await fetch('/api/csrf', { credentials: 'same-origin' })
    csrfToken = (await response.json()).token
  }
  return csrfToken
}

export const onUnauthenticated = { handler: null }
export const activity = { get last() { return lastActivity } }

export async function api(path, { method = 'GET', body, signal, retryCsrf = true } = {}) {
  const headers = { accept: 'application/json' }
  if (body !== undefined) headers['content-type'] = 'application/json'
  if (method !== 'GET') headers['x-csrf-token'] = await csrf()
  let response
  try {
    response = await fetch(path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal, credentials: 'same-origin' })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new ApiError(0, { error: 'network', message: 'The server could not be reached. Check your connection and try again.' })
  }
  lastActivity = Date.now()
  const text = await response.text()
  let data = null
  try { data = text ? JSON.parse(text) : null } catch { data = { message: text } }
  if (response.status === 403 && data?.error === 'csrf' && retryCsrf) { csrfToken = null; return api(path, { method, body, signal, retryCsrf: false }) }
  if (response.status === 401 && !path.startsWith('/api/auth/')) onUnauthenticated.handler?.()
  if (!response.ok) throw new ApiError(response.status, data)
  return data
}

export const resetCsrf = () => { csrfToken = null }
export const isAbort = error => error?.name === 'AbortError'

// One request at a time per key: a newer call aborts the older one, so stale responses never land.
export function latest() {
  let controller = null
  return (path, options = {}) => {
    controller?.abort()
    controller = new AbortController()
    return api(path, { ...options, signal: controller.signal })
  }
}
