import { auth, log, origin, pool } from '#lib/server/db.js'
import { routes, allowed } from '#lib/constants.js'
import { RateLimiterMemory } from 'rate-limiter-flexible'
import helmet from 'helmet'
import { redirect, json } from '@sveltejs/kit'
const limit = new RateLimiterMemory({ points: 150, duration: 60 })
const headers = helmet({
  contentSecurityPolicy: false,
  strictTransportSecurity: false,
})
export async function handle({ event, resolve }) {
  const { pathname } = event.url
  const path = pathname.slice(1)
  if (
    event.request.method === 'POST' &&
    event.request.headers.get('origin') !== origin
  )
    return json({ message: 'Invalid origin' }, { status: 403 })
  if (path.startsWith('api/auth/')) {
    if (path.includes('sign-in'))
      try {
        await limit.consume(event.getClientAddress())
      } catch {
        return json({ message: 'Try again in one minute' }, { status: 429 })
      }
    return auth.handler(event.request)
  }
  if (path === 'favicon.ico') return new Response(null, { status: 204 })
  if (!path) redirect(303, '/home')
  const session =
    path === 'api/health'
      ? null
      : await auth.api.getSession({ headers: event.request.headers })
  event.locals.user = session?.user
  if (!session && path !== 'login' && !path.startsWith('api/'))
    redirect(
      303,
      '/login?next=' + encodeURIComponent(pathname + event.url.search),
    )
  let status = 200
  if (!path.startsWith('api/')) {
    if (!Object.hasOwn(routes, path)) status = 404
    else if (!allowed(path, session?.user.role)) status = 403
  }
  if (path === 'requests' && event.url.searchParams.has('id')) {
    const id = Number(event.url.searchParams.get('id'))
    const item = (
      await pool.query('select owner from requests where id=$1', [
        Number.isSafeInteger(id) ? id : 0,
      ])
    ).rows[0]
    if (!item) status = 404
    else if (
      session?.user.role === 'learner' &&
      item.owner !== session.user.email
    )
      status = 403
  }
  event.locals.status = status
  const response = await resolve(event)
  const h = new Headers(response.headers)
  headers(
    {},
    { setHeader: (k, v) => h.set(k, v), removeHeader: (k) => h.delete(k) },
    () => {},
  )
  h.set('cache-control', 'no-store')
  return new Response(response.body, {
    status: status === 200 || event.isDataRequest ? response.status : status,
    headers: h,
  })
}
export function handleError({ error }) {
  log.error({ err: error })
  return { message: 'Cedar is temporarily unavailable.' }
}
