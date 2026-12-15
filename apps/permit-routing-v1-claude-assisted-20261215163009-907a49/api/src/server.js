// Fastify API: better-auth sessions, JSON-schema validation, security headers, rate limiting,
// CSRF protection and the built frontend. The domain routes live in routes.js.
import Fastify from 'fastify'
import helmet from '@fastify/helmet'
import rateLimit from '@fastify/rate-limit'
import fastifyStatic from '@fastify/static'
import cookie from '@fastify/cookie'
import csrf from '@fastify/csrf-protection'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { fromNodeHeaders } from 'better-auth/node'
import { appRoot } from './env.js'
import { auth } from './auth.js'
import { pool } from './db.js'
import { registerRoutes } from './routes.js'
import { mailer } from './mail.js'

export async function buildServer() {
  const app = Fastify({
    logger: { level: process.env.LOG_LEVEL ?? 'info', redact: ['req.headers.cookie', 'req.headers.authorization'] },
    trustProxy: false,
    bodyLimit: 2 * 1024 * 1024
  })

  await app.register(helmet, {
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        imgSrc: ["'self'", 'data:', 'blob:'],
        styleSrc: ["'self'", "'unsafe-inline'"],
        scriptSrc: ["'self'"],
        connectSrc: ["'self'"],
        fontSrc: ["'self'", 'data:'],
        workerSrc: ["'self'", 'blob:']
      }
    },
    crossOriginEmbedderPolicy: false
  })
  await app.register(cookie)
  await app.register(csrf, { cookieOpts: { signed: false, httpOnly: true, sameSite: 'lax', path: '/' }, getToken: req => req.headers['x-csrf-token'] })
  await app.register(rateLimit, { global: false })

  // One error path: every failure becomes { error, message, fields? } that the UI shows in a c2 error state.
  app.setErrorHandler((error, request, reply) => {
    const status = error.statusCode ?? 500
    if (status >= 500) request.log.error({ err: error }, 'request failed')
    else request.log.info({ status, message: error.message }, 'request refused')
    const body = { error: error.code ?? (status >= 500 ? 'server_error' : 'bad_request'), message: status >= 500 ? 'Something went wrong on the server. Try again.' : error.message }
    if (error.validation) body.fields = Object.fromEntries(error.validation.map(v => [String(v.instancePath || v.params?.missingProperty || '').replace(/^\//, ''), v.message]))
    if (error.fields) body.fields = error.fields
    reply.status(status).send(body)
  })

  // better-auth handles /api/auth/* (sign-in, sign-out, sessions, password change).
  const authLimit = Number(process.env.SIGNIN_RATE_LIMIT ?? 20)
  app.route({
    method: ['GET', 'POST'],
    url: '/api/auth/*',
    onRequest: app.rateLimit({ max: authLimit, timeWindow: '1 minute', allowList: req => !req.url.includes('/sign-in') }),
    async handler(request, reply) {
      const url = new URL(request.url, process.env.APP_URL)
      const req = new Request(url, { method: request.method, headers: fromNodeHeaders(request.headers), body: request.body ? JSON.stringify(request.body) : undefined })
      const response = await auth.handler(req)
      reply.status(response.status)
      for (const [key, value] of response.headers) if (key !== 'set-cookie') reply.header(key, value)
      const cookies = response.headers.getSetCookie()
      if (cookies.length) reply.header('set-cookie', cookies)
      return reply.send(response.body ? await response.text() : null)
    }
  })

  app.get('/api/health', async (request, reply) => {
    const checks = { database: 'down', email: 'down' }
    try { await pool.query('select 1'); checks.database = 'up' } catch {}
    try { await mailer.verify(); checks.email = 'up' } catch {}
    const ok = Object.values(checks).every(v => v === 'up')
    return reply.status(ok ? 200 : 503).send({ status: ok ? 'ok' : 'degraded', checks })
  })

  app.get('/api/csrf', async (request, reply) => ({ token: reply.generateCsrf() }))

  await registerRoutes(app)

  const dist = resolve(appRoot, 'web/dist')
  if (existsSync(dist)) {
    await app.register(fastifyStatic, { root: dist, maxAge: '1h' })
    app.setNotFoundHandler((request, reply) => {
      if (request.url.startsWith('/api/') || request.url.startsWith('/assets/')) return reply.status(404).send({ error: 'not_found', message: 'No such endpoint' })
      return reply.type('text/html').sendFile('index.html', { maxAge: 0 })
    })
  }
  return app
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const app = await buildServer()
  await app.listen({ port: Number(process.env.PORT ?? 4173), host: process.env.HOST ?? '127.0.0.1' })
}
