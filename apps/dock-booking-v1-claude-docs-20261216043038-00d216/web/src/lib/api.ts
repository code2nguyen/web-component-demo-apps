// One fetch wrapper: JSON in and out, typed errors, session-ended and server-unreachable signals for the frame.
export class ApiError extends Error {
  status: number
  code: string
  data: Record<string, any>
  constructor(status: number, code: string, message: string, data: Record<string, any> = {}) {
    super(message)
    this.status = status
    this.code = code
    this.data = data
  }
}

type Listener = (state: { offline: boolean }) => void
const listeners = new Set<Listener>()
let offline = false
export const onConnectivity = (listener: Listener) => { listeners.add(listener); listener({ offline }); return () => { listeners.delete(listener) } }
const setOffline = (next: boolean) => { if (next !== offline) { offline = next; listeners.forEach(l => l({ offline })) } }

let onUnauthenticated: (() => void) | null = null
export const setUnauthenticatedHandler = (handler: () => void) => { onUnauthenticated = handler }

export async function api<T = any>(path: string, options: { method?: string; body?: unknown; signal?: AbortSignal; quiet401?: boolean } = {}): Promise<T> {
  let response: Response
  try {
    response = await fetch(`/api${path}`, {
      method: options.method ?? (options.body === undefined ? 'GET' : 'POST'),
      headers: options.body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      credentials: 'same-origin',
      signal: options.signal
    })
  } catch (error) {
    if ((error as Error).name === 'AbortError') throw error
    setOffline(true)
    throw new ApiError(0, 'unreachable', 'The site server cannot be reached. What you see is kept; try again in a moment.')
  }
  const data = await response.json().catch(() => ({}))
  if (response.ok) { setOffline(false); return data as T }
  if (response.status === 401 && !options.quiet401) onUnauthenticated?.()
  if (response.status >= 502 || data.code === 'unavailable') setOffline(true)
  else if (response.status < 500) setOffline(false)
  throw new ApiError(response.status, data.code ?? 'error', data.error ?? data.message ?? (response.status >= 500 ? 'The site server could not finish that. Nothing was changed; try again.' : 'That did not work.'), data)
}

export const qs = (params: Record<string, string | number | null | undefined>) => {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) if (value !== null && value !== undefined && value !== '') search.set(key, String(value))
  const text = search.toString()
  return text ? `?${text}` : ''
}

export type Booking = {
  id: number; ref: string; carrierId: number; carrierName: string; direction: 'inbound' | 'outbound'; loadType: 'ambient' | 'chilled' | 'frozen'; status: string; door: number | null
  startAt: string; endAt: string; pallets: number; weightKg: number | null; containerNo: string | null; plate: string | null; po: string | null; description: string; notes?: string
  attributes?: { name: string; value: string }[]; declineReason?: string | null; arrivedAt: string | null; atDoorAt: string | null; completedAt: string | null; version: number; updatedAt: string
  updatedByName?: string | null; checklist?: { id: number; label: string; done: boolean }[]; can?: Record<string, boolean>; charge?: { amount: number; hoursOver: number; settledAt: string | null } | null
  stage?: string; freeUntil?: string | null; minutesLate?: number; lastMessage?: string | null; messageCount?: number; activityAt?: string; unread?: number
}
