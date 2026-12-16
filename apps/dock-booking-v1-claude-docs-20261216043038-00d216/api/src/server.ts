// Bayline API process: auth, booking API, live stream, health, and the built web app with its history fallback.
import { readFile } from 'node:fs/promises'
import { serve } from '@hono/node-server'
import { serveStatic } from '@hono/node-server/serve-static'
import { Hono } from 'hono'
import { csrf } from 'hono/csrf'
import { secureHeaders } from 'hono/secure-headers'
import { RateLimiterMemory } from 'rate-limiter-flexible'
import { auth, type SessionUser } from './auth.ts'
import { log, one, pool } from './db.ts'
import { AppError } from './domain.ts'
import { env } from './env.ts'
import { api } from './routes.ts'

const app = new Hono<{ Variables: { user: SessionUser; sessionId: string } }>()

app.use(async (c, next) => {
  const started = performance.now()
  await next()
  const path = new URL(c.req.url).pathname
  if (path.startsWith('/api') || path === '/health') log.info({ method: c.req.method, path, status: c.res.status, ms: Math.round(performance.now() - started) }, 'request')
})
app.use(secureHeaders({
  contentSecurityPolicy: { defaultSrc: ["'self'"], styleSrc: ["'self'", "'unsafe-inline'"], imgSrc: ["'self'", 'data:', 'blob:'], connectSrc: ["'self'"], fontSrc: ["'self'", 'data:'], workerSrc: ["'self'", 'blob:'] }
}))
// State-changing requests must come from the app's own origin (the session cookie is SameSite=Lax as well).
app.use('/api/*', csrf({ origin: origin => [env.appUrl, 'http://127.0.0.1:5173', 'http://localhost:5173', 'http://localhost:4173'].includes(origin) }))

// One error path: every failure becomes { error, code, ... } JSON that the UI turns into a c2n error state.
app.onError((error, c) => {
  if (error instanceof AppError) return c.json({ error: error.message, code: error.code, ...error.extra }, error.status as 400)
  const code = (error as { code?: string }).code
  if (code === 'ECONNREFUSED' || code === '57P01' || code === '08006' || /timeout|terminat|ECONNRESET/i.test(String(error.message))) {
    log.error({ err: error }, 'database unreachable')
    return c.json({ error: 'The site server cannot reach its database. Nothing was changed; try again in a moment.', code: 'unavailable' }, 503)
  }
  log.error({ err: error }, 'unhandled error')
  return c.json({ error: 'The site server could not finish that. Nothing was changed; try again.', code: 'server' }, 500)
})

async function health() {
  const [database, mailbox] = await Promise.all([
    // A database that accepts the connection but never answers (paused, overloaded) counts as down after two seconds.
    Promise.race([pool.query('SELECT 1').then(() => 'up', () => 'down'), new Promise<string>(done => setTimeout(() => done('down'), 2000).unref())]),
    fetch(`${env.mailpitApi}/readyz`, { signal: AbortSignal.timeout(2000) }).then(r => (r.ok ? 'up' : 'down'), () => 'down')
  ])
  return { status: database === 'up' && mailbox === 'up' ? 'ok' : 'degraded', database, mailbox, time: new Date().toISOString() }
}
app.get('/health', async c => { const h = await health(); return c.json(h, h.database === 'up' ? 200 : 503) })
app.get('/api/health', async c => { const h = await health(); return c.json(h, h.database === 'up' ? 200 : 503) })

// Sign-in rate limit: ten failed attempts per account and address in a minute, then 429 until the minute is over.
const signInFailures = new RateLimiterMemory({ points: env.signInMax, duration: 60 })
app.on(['GET', 'POST'], '/api/auth/*', async c => {
  const signIn = c.req.method === 'POST' && new URL(c.req.url).pathname === '/api/auth/sign-in/email'
  if (!signIn) return auth.handler(c.req.raw)
  const body = await c.req.raw.clone().json().catch(() => ({})) as { email?: string }
  const key = `${String(body.email ?? '').trim().toLowerCase()}|${c.req.header('x-forwarded-for') ?? 'local'}`
  const state = await signInFailures.get(key)
  if (state && state.consumedPoints >= env.signInMax) {
    const retry = Math.max(1, Math.ceil(state.msBeforeNext / 1000))
    return c.json({ error: `Too many failed sign-in attempts. Try again in ${retry} seconds.`, code: 'rate-limited', retryAfter: retry }, 429, { 'Retry-After': String(retry) })
  }
  const response = await auth.handler(c.req.raw)
  if (response.status >= 400 && response.status < 500) await signInFailures.consume(key).catch(() => {})
  return response
})

app.use('/api/*', async (c, next) => {
  const session = await auth.api.getSession({ headers: c.req.raw.headers })
  if (!session) return c.json({ error: 'Your session ended. Sign in again to continue.', code: 'unauthenticated' }, 401)
  const u = session.user as unknown as SessionUser
  c.set('user', { id: u.id, name: u.name, email: u.email, image: u.image ?? null, role: u.role, carrierId: u.carrierId ?? null })
  c.set('sessionId', session.session.id)
  await next()
})
app.route('/api', api)
app.all('/api/*', c => c.json({ error: 'No such API route.', code: 'not-found' }, 404))

// The web app. Known screens answer 200; unknown paths and missing bookings answer 404 with the same shell,
// so the app can show its not-found page inside the frame.
app.use('/assets/*', serveStatic({ root: env.webDist, onFound: (_path, c) => { c.header('Cache-Control', 'public, max-age=31536000, immutable') } }))
app.use('/favicon.svg', serveStatic({ root: env.webDist }))
const SCREENS = [/^\/$/, /^\/sign-in$/, /^\/overview$/, /^\/planner$/, /^\/bookings$/, /^\/bookings\/new$/, /^\/messages$/, /^\/detention$/, /^\/turnaround$/, /^\/notifications$/, /^\/settings$/, /^\/account$/]
app.get('*', async c => {
  const path = new URL(c.req.url).pathname.replace(/\/+$/, '') || '/'
  let found = SCREENS.some(pattern => pattern.test(path))
  const day = path.match(/^\/day\/(\d{4})-(\d{2})-(\d{2})$/)
  if (day) found = !Number.isNaN(Date.parse(`${day[1]}-${day[2]}-${day[3]}T00:00:00Z`)) && new Date(`${day[1]}-${day[2]}-${day[3]}T00:00:00Z`).getUTCDate() === Number(day[3])
  const record = path.match(/^\/(?:bookings|messages)\/(\d{1,9})(?:\/edit)?$/)
  if (record) found = Boolean(await one('SELECT 1 FROM bookings WHERE id = $1', [Number(record[1])]).catch(() => true))
  const html = await readFile(`${env.webDist}/index.html`, 'utf8').catch(() => '<!doctype html><title>Bayline</title><p>Build the web app first: npm run build</p>')
  return c.html(html, found ? 200 : 404, { 'Cache-Control': 'no-store' })
})

const server = serve({ fetch: app.fetch, port: env.port, hostname: env.host }, info => log.info({ port: info.port, host: env.host }, 'Bayline listening'))
const stop = () => { server.close(); pool.end().finally(() => process.exit(0)); setTimeout(() => process.exit(0), 1500).unref() }
process.on('SIGINT', stop)
process.on('SIGTERM', stop)
