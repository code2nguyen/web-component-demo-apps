import crypto from 'node:crypto'
// Fastify JSON API: sessions from better-auth, role rules, JSON-schema request validation,
// security headers, CSRF and sign-in rate limiting. Domain logic stays in SQL and graph.mjs.
import Fastify from 'fastify'
import helmet from '@fastify/helmet'
import rateLimit from '@fastify/rate-limit'
import cookie from '@fastify/cookie'
import csrf from '@fastify/csrf-protection'
import fastifyStatic from '@fastify/static'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fromNodeHeaders } from 'better-auth/node'
import { auth } from './auth.mjs'
import { pool, q, tx } from './db.mjs'
import { dueFor, firstStep, outgoing, validateGraph, stepDepths } from './graph.mjs'
import { sendMail, smtpReachable } from './mail.mjs'
import { root } from '../scripts/env.mjs'

class HttpError extends Error { constructor(status, message, details) { super(message); this.statusCode = status; this.details = details } }
const fail = (status, message, details) => { throw new HttpError(status, message, details) }
const appUrl = () => process.env.APP_URL ?? process.env.BETTER_AUTH_URL ?? `http://127.0.0.1:${process.env.PORT ?? 4173}`

export async function buildApp({ logger = true } = {}) {
  const app = Fastify({ logger: logger ? { level: process.env.LOG_LEVEL ?? 'info' } : false, bodyLimit: 4 * 1024 * 1024, trustProxy: true })

  await app.register(helmet, {
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"], scriptSrc: ["'self'"], styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'blob:'], connectSrc: ["'self'"], fontSrc: ["'self'", 'data:'], workerSrc: ["'self'", 'blob:'], upgradeInsecureRequests: null
      }
    },
    crossOriginEmbedderPolicy: false,
    hsts: false
  })
  await app.register(cookie, { secret: process.env.COOKIE_SECRET ?? 'dev-only-cookie-secret-0123456789' })
  await app.register(csrf, { cookieOpts: { signed: true, httpOnly: true, sameSite: 'lax', path: '/' }, getToken: req => req.headers['x-csrf-token'] })

  app.setErrorHandler((error, req, reply) => {
    const status = error.statusCode ?? 500
    if (status >= 500) req.log.error({ err: error }, 'request failed')
    else req.log.info({ status, message: error.message }, 'request refused')
    const body = { error: status >= 500 ? 'Server error' : error.code === 'FST_ERR_VALIDATION' ? 'Invalid input' : error.message, message: status >= 500 ? 'Something went wrong on the server. Try again.' : error.message }
    if (error.validation) body.details = error.validation.map(v => ({ field: (v.instancePath || v.params?.missingProperty || '').replace(/^\//, ''), message: v.message }))
    if (error.details) body.details = error.details
    if (error.code === 'FST_CSRF_INVALID_TOKEN' || error.code === 'FST_CSRF_MISSING_SECRET') { body.error = 'Invalid CSRF token'; body.message = 'Your page is out of date. Reload and try again.' }
    reply.status(status).send(body)
  })

  // ---------- better-auth ----------
  // Rate limiting (brute force): only sign-in attempts count, per client IP.
  await app.register(rateLimit, {
    max: Number(process.env.SIGNIN_RATE_LIMIT ?? 20), timeWindow: '1 minute',
    allowList: req => !(req.method === 'POST' && req.url.startsWith('/api/auth/sign-in')),
    errorResponseBuilder: () => ({ statusCode: 429, error: 'Too many attempts', message: 'Too many sign-in attempts. Wait a minute and try again.' })
  })
  app.route({
    method: ['GET', 'POST'],
    url: '/api/auth/*',
    async handler(req, reply) {
      const url = new URL(req.url, appUrl())
      const request = new Request(url, { method: req.method, headers: fromNodeHeaders(req.headers), body: req.method === 'POST' && req.body !== undefined ? JSON.stringify(req.body) : undefined })
      const response = await auth.handler(request)
      reply.status(response.status)
      response.headers.forEach((value, key) => { if (key !== 'set-cookie') reply.header(key, value) })
      const cookies = response.headers.getSetCookie?.() ?? []
      if (cookies.length) reply.header('set-cookie', cookies)
      const text = await response.text()
      reply.send(text || null)
    }
  })
  // ---------- session and roles ----------
  const PUBLIC = new Set(['/api/health', '/api/csrf'])
  app.decorateRequest('user', null)
  app.addHook('preHandler', async (req, reply) => {
    if (!req.url.startsWith('/api/') || req.url.startsWith('/api/auth/')) return
    const pathOnly = req.url.split('?')[0]
    if (PUBLIC.has(pathOnly)) return
    const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) })
    if (!session) return reply.status(401).send({ error: 'Unauthorized', message: 'Sign in to continue.' })
    req.user = session.user
    req.session = session.session
    const role = req.routeOptions.config?.role
    if (role && req.user.role !== role) return reply.status(403).send({ error: 'Forbidden', message: role === 'designer' ? 'Only designers can change routing, step settings, document lists and handbooks.' : 'Only reviewers can register, assign and route applications.' })
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) await new Promise((resolve, reject) => app.csrfProtection(req, reply, err => err ? reject(err) : resolve()))
  })
  const designer = { config: { role: 'designer' } }
  const reviewer = { config: { role: 'reviewer' } }

  // Idempotent writes: the client sends one key per user action; a repeat returns the first result.
  async function once(req, key, work) {
    if (!key) return work()
    const k = `${req.user.id}:${key}`
    const prior = await q('select response from idempotency_keys where key = $1', [k])
    if (prior.rowCount && prior.rows[0].response) return prior.rows[0].response
    const claimed = await q('insert into idempotency_keys(key, user_id) values ($1,$2) on conflict do nothing returning key', [k, req.user.id])
    if (!claimed.rowCount) {
      for (let i = 0; i < 50; i++) {
        await new Promise(r => setTimeout(r, 100))
        const again = await q('select response from idempotency_keys where key = $1', [k])
        if (again.rows[0]?.response) return again.rows[0].response
      }
      fail(409, 'This action is already being processed.')
    }
    try {
      const result = await work()
      await q('update idempotency_keys set response = $2::jsonb where key = $1', [k, JSON.stringify(result ?? null)])
      return result
    } catch (error) {
      await q('delete from idempotency_keys where key = $1', [k])
      throw error
    }
  }

  // ---------- health, csrf, me ----------
  app.get('/api/health', async (req, reply) => {
    let database = false
    try { await q('select 1'); database = true } catch {}
    const email = await smtpReachable()
    reply.status(database ? 200 : 503).send({ status: database && email ? 'ok' : 'degraded', database, email })
  })
  app.get('/api/csrf', async (req, reply) => ({ token: reply.generateCsrf() }))

  const meRow = async id => (await q('select id, name, email, image, role, locale, notify from "user" where id = $1', [id])).rows[0]
  // Active sessions, newest first (better-auth's list-sessions returns the oldest 100 in insertion order).
  app.get('/api/me/sessions', async req => {
    const { rows } = await q(`select id, token, "userAgent", "ipAddress", "createdAt", "updatedAt" from session
      where "userId" = $1 and "expiresAt" > now() order by (id = $2) desc, "updatedAt" desc limit 50`, [req.user.id, req.session.id])
    const { rows: [{ total }] } = await q('select count(*)::int total from session where "userId" = $1 and "expiresAt" > now()', [req.user.id])
    return { sessions: rows, total, currentId: req.session.id }
  })
  app.get('/api/me', async req => ({ user: await meRow(req.user.id), session: { expiresAt: req.session.expiresAt, id: req.session.id } }))
  const notifySchema = { type: 'object', additionalProperties: false, properties: Object.fromEntries(['publication', 'assignment'].map(k => [k, { type: 'object', additionalProperties: false, required: ['email', 'inbox'], properties: { email: { type: 'boolean' }, inbox: { type: 'boolean' } } }])) }
  app.patch('/api/me/preferences', { schema: { body: { type: 'object', additionalProperties: false, properties: { locale: { type: 'string', enum: ['en', 'fr', 'vi', 'ja'] }, notify: notifySchema } } } }, async req => {
    const { locale, notify } = req.body
    await q('update "user" set locale = coalesce($2, locale), notify = coalesce($3, notify), "updatedAt" = now() where id = $1', [req.user.id, locale ?? null, notify ? JSON.stringify(notify) : null])
    return { user: await meRow(req.user.id) }
  })
  app.patch('/api/me/profile', { schema: { body: { type: 'object', additionalProperties: false, properties: { name: { type: 'string', minLength: 1, maxLength: 200 }, image: { type: ['string', 'null'], maxLength: 2_000_000, pattern: '^(data:image/(png|jpeg|webp|gif);base64,|$)' } } } } }, async req => {
    const { name, image } = req.body
    await q('update "user" set name = coalesce($2, name), image = case when $4 then $3 else image end, "updatedAt" = now() where id = $1', [req.user.id, name?.trim() ?? null, image || null, image !== undefined])
    return { user: await meRow(req.user.id) }
  })

  // ---------- reference data ----------
  const search = (table, extra = '') => async req => {
    const term = String(req.query.q ?? '').trim()
    const ids = String(req.query.ids ?? '').split(',').map(Number).filter(Boolean)
    if (ids.length) return (await q(`select id, name from ${table} where id = any($1::int[])`, [ids])).rows
    // Every word typed must appear (accent- and case-insensitive): "north resid" finds "North District – Residential 3".
    const words = term.split(/\s+/).filter(Boolean).slice(0, 8)
    const { rows } = await q(`select id, name from ${table} ${extra} where f_unaccent(lower(name)) like all (select '%' || f_unaccent(lower(w)) || '%' from unnest($3::text[]) w)
      order by (f_unaccent(lower(name)) like f_unaccent(lower($1)) || '%') desc, length(name), name limit $2`, [term, Math.min(100, Number(req.query.limit ?? 50)), words.length ? words : ['']])
    return rows
  }
  app.get('/api/teams', search('teams'))
  app.get('/api/districts', search('districts'))
  app.get('/api/reviewers', async req => {
    const term = String(req.query.q ?? '')
    return (await q(`select id, name, email from "user" where role = 'reviewer' and f_unaccent(lower(name || ' ' || email)) like '%' || f_unaccent(lower($1)) || '%' order by name limit 50`, [term])).rows
  })
  app.get('/api/step-kinds', async () => (await q('select kind, label, schema from step_kinds order by kind')).rows)
  app.put('/api/step-kinds/:kind', { ...designer, schema: { body: { type: 'object', required: ['schema'], properties: { schema: { type: 'object', required: ['type', 'properties'], properties: { type: { const: 'object' }, properties: { type: 'object' } } } } } } }, async req => {
    const { rows } = await q('update step_kinds set schema = $2, updated_at = now() where kind = $1 returning kind, label, schema', [req.params.kind, req.body.schema])
    if (!rows.length) fail(404, 'Unknown step kind.')
    return rows[0]
  })

  // ---------- permit types ----------
  const typeRow = async id => {
    const { rows } = await q('select * from permit_types where id = $1', [id])
    if (!rows.length) fail(404, 'This permit type does not exist.')
    return rows[0]
  }
  const stepCounts = async typeId => {
    const { rows } = await q(`select step_id, count(*)::int waiting, count(*) filter (where due_at < now())::int overdue from applications where permit_type_id = $1 and decided_at is null group by step_id`, [typeId])
    return Object.fromEntries(rows.map(r => [r.step_id, { waiting: r.waiting, overdue: r.overdue }]))
  }
  const graphTeams = async graph => {
    const ids = [...new Set(graph.nodes.map(n => n.teamId).filter(Boolean))]
    if (!ids.length) return {}
    return Object.fromEntries((await q('select id, name from teams where id = any($1::int[])', [ids])).rows.map(t => [t.id, t.name]))
  }
  app.get('/api/permit-types', async () => {
    const { rows } = await q(`select pt.id, pt.code, pt.name, pt.published_version, pt.handbook_version, pt.draft_saved_at, pt.handbook_saved_at,
      jsonb_array_length(pt.draft_graph->'nodes') steps,
      (pt.published_version = 0 or pt.draft_graph is distinct from (select graph from routing_versions rv where rv.permit_type_id = pt.id and rv.version = pt.published_version)) routing_draft_changed,
      (pt.handbook_draft is not null and pt.handbook_draft is distinct from (select content from handbook_versions hv where hv.permit_type_id = pt.id and hv.version = pt.handbook_version)) handbook_draft_changed,
      (select count(*)::int from applications a where a.permit_type_id = pt.id and a.decided_at is null) open
      from permit_types pt order by pt.code`)
    return rows
  })
  app.post('/api/permit-types', { ...designer, schema: { body: { type: 'object', required: ['name'], additionalProperties: false, properties: { name: { type: 'string', minLength: 1, maxLength: 200 }, description: { type: 'string', maxLength: 2000 }, key: { type: 'string' } } } } }, async req => once(req, req.body.key, async () => {
    const { rows: [{ n }] } = await q('select count(*)::int + 1 n from permit_types')
    const { rows } = await q('insert into permit_types(code, name, description) values ($1,$2,$3) returning id, code, name', [`PT-${String(n).padStart(2, '0')}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`, req.body.name.trim(), req.body.description ?? null])
    return rows[0]
  }))
  app.patch('/api/permit-types/:id', { ...designer, schema: { body: { type: 'object', additionalProperties: false, properties: { name: { type: 'string', minLength: 1, maxLength: 200 }, description: { type: ['string', 'null'], maxLength: 2000 } } } } }, async req => {
    await typeRow(req.params.id)
    const { rows } = await q('update permit_types set name = coalesce($2, name), description = case when $4 then $3 else description end where id = $1 returning id, code, name, description', [req.params.id, req.body.name?.trim() ?? null, req.body.description ?? null, 'description' in req.body])
    return rows[0]
  })
  app.get('/api/permit-types/:id', async req => {
    const pt = await typeRow(req.params.id)
    const published = pt.published_version ? (await q('select graph, published_at from routing_versions where permit_type_id = $1 and version = $2', [pt.id, pt.published_version])).rows[0] : null
    const isDesigner = req.user.role === 'designer'
    const graph = isDesigner ? pt.draft_graph : published?.graph ?? { nodes: [], edges: [] }
    return {
      id: pt.id, code: pt.code, name: pt.name, description: pt.description,
      graph, draftRev: isDesigner ? pt.draft_rev : null, draftSavedAt: isDesigner ? pt.draft_saved_at : null,
      publishedVersion: pt.published_version, publishedAt: published?.published_at ?? null,
      draftChanged: isDesigner ? JSON.stringify(pt.draft_graph) !== JSON.stringify(published?.graph ?? null) : false,
      counts: await stepCounts(pt.id), teams: await graphTeams(graph),
      handbookVersion: pt.handbook_version
    }
  })
  app.get('/api/permit-types/:id/versions/:version', async req => {
    const pt = await typeRow(req.params.id)
    const { rows } = await q('select version, graph, published_at from routing_versions where permit_type_id = $1 and version = $2', [pt.id, req.params.version])
    if (!rows.length) fail(404, 'This routing version does not exist.')
    return { id: pt.id, name: pt.name, code: pt.code, version: rows[0].version, graph: rows[0].graph, publishedAt: rows[0].published_at, latest: pt.published_version, counts: await stepCounts(pt.id), teams: await graphTeams(rows[0].graph) }
  })
  const nodeSchema = { type: 'object', required: ['id', 'label', 'kind'], properties: { id: { type: 'string', minLength: 1, maxLength: 64 }, label: { type: 'string', minLength: 1, maxLength: 200 }, kind: { type: 'string', enum: ['intake', 'review', 'inspection', 'public_notice', 'decision'] }, position: { type: ['object', 'null'], properties: { x: { type: 'number' }, y: { type: 'number' } } }, teamId: { type: ['integer', 'null'] }, slaDays: { type: ['integer', 'null'], minimum: 0, maximum: 365 }, handbookSection: { type: ['string', 'null'], maxLength: 200 }, settings: { type: 'object' } } }
  const graphSchema = { type: 'object', required: ['nodes', 'edges'], properties: { nodes: { type: 'array', maxItems: 200, items: nodeSchema }, edges: { type: 'array', maxItems: 600, items: { type: 'object', required: ['source', 'target'], properties: { source: { type: 'string' }, target: { type: 'string' }, label: { type: 'string', maxLength: 120 }, sourceSide: { type: 'string' }, targetSide: { type: 'string' } } } } } }
  app.put('/api/permit-types/:id/draft', { ...designer, schema: { body: { type: 'object', required: ['graph'], properties: { graph: graphSchema, baseRev: { type: 'integer' } } } } }, async req => {
    await typeRow(req.params.id)
    const ids = new Set(req.body.graph.nodes.map(n => n.id))
    if (ids.size !== req.body.graph.nodes.length) fail(400, 'Two steps share the same id.')
    if (req.body.graph.edges.some(e => !ids.has(e.source) || !ids.has(e.target))) fail(400, 'A transition points at a missing step.')
    const { rows } = await q('update permit_types set draft_graph = $2, draft_rev = draft_rev + 1, draft_saved_at = now() where id = $1 returning draft_rev, draft_saved_at', [req.params.id, req.body.graph])
    return { draftRev: rows[0].draft_rev, draftSavedAt: rows[0].draft_saved_at, problems: validateGraph(req.body.graph) }
  })
  app.post('/api/permit-types/:id/validate', designer, async req => ({ problems: validateGraph((await typeRow(req.params.id)).draft_graph) }))

  async function notifyReviewers(log, kind, { title, body, href, subject, text }, only) {
    const { rows } = await q(`select id, email, notify from "user" where role = 'reviewer' ${only ? 'and id = $1' : ''}`, only ? [only] : [])
    for (const u of rows) {
      const pref = u.notify?.[kind] ?? { email: true, inbox: true }
      if (pref.inbox) await q('insert into notifications(user_id, kind, title, body, href) values ($1,$2,$3,$4,$5)', [u.id, kind, title, body, href])
      if (pref.email) sendMail(log, { to: u.email, subject, text })
    }
  }
  app.post('/api/permit-types/:id/publish', { ...designer, schema: { body: { type: 'object', properties: { key: { type: 'string' } } } } }, async req => once(req, req.body?.key, async () => {
    const result = await tx(async c => {
      const { rows: [pt] } = await c.query('select * from permit_types where id = $1 for update', [req.params.id])
      if (!pt) fail(404, 'This permit type does not exist.')
      const problems = validateGraph(pt.draft_graph)
      if (problems.length) fail(422, 'Fix the routing problems before publishing.', problems)
      const version = pt.published_version + 1
      await c.query('insert into routing_versions(permit_type_id, version, graph, published_by) values ($1,$2,$3,$4)', [pt.id, version, pt.draft_graph, req.user.id])
      await c.query('update permit_types set published_version = $2 where id = $1', [pt.id, version])
      return { id: pt.id, name: pt.name, version }
    })
    const link = `${appUrl()}/routing/${result.id}/v/${result.version}`
    await notifyReviewers(req.log, 'publication', { title: `Routing v${result.version} published: ${result.name}`, body: `The routing of ${result.name} was published as version ${result.version}.`, href: `/routing/${result.id}/v/${result.version}`, subject: `Routing published: ${result.name} – version ${result.version}`, text: `The routing of the permit type "${result.name}" was published as version ${result.version}.\n\nOpen it: ${link}\n` })
    return { version: result.version, link: `/routing/${result.id}/v/${result.version}` }
  }))

  // ---------- handbook ----------
  app.get('/api/permit-types/:id/handbook', async req => {
    const pt = await typeRow(req.params.id)
    const pub = pt.handbook_version ? (await q('select content, published_at from handbook_versions where permit_type_id = $1 and version = $2', [pt.id, pt.handbook_version])).rows[0] : null
    const isDesigner = req.user.role === 'designer'
    return { id: pt.id, name: pt.name, code: pt.code, published: pub?.content ?? null, publishedAt: pub?.published_at ?? null, version: pt.handbook_version, draft: isDesigner ? pt.handbook_draft : null, rev: isDesigner ? pt.handbook_rev : null, savedAt: isDesigner ? pt.handbook_saved_at : null }
  })
  app.put('/api/permit-types/:id/handbook', { ...designer, schema: { body: { type: 'object', required: ['content'], properties: { content: { type: 'string', maxLength: 2_000_000 } } } } }, async req => {
    await typeRow(req.params.id)
    const { rows } = await q('update permit_types set handbook_draft = $2, handbook_rev = handbook_rev + 1, handbook_saved_at = now() where id = $1 returning handbook_rev, handbook_saved_at', [req.params.id, req.body.content])
    return { rev: rows[0].handbook_rev, savedAt: rows[0].handbook_saved_at }
  })
  app.post('/api/permit-types/:id/handbook/publish', { ...designer, schema: { body: { type: 'object', properties: { key: { type: 'string' } } } } }, async req => once(req, req.body?.key, async () => {
    const result = await tx(async c => {
      const { rows: [pt] } = await c.query('select * from permit_types where id = $1 for update', [req.params.id])
      if (!pt) fail(404, 'This permit type does not exist.')
      if (!pt.handbook_draft?.trim()) fail(422, 'Write the handbook before publishing it.')
      const version = pt.handbook_version + 1
      await c.query('insert into handbook_versions(permit_type_id, version, content, published_by) values ($1,$2,$3,$4)', [pt.id, version, pt.handbook_draft, req.user.id])
      await c.query('update permit_types set handbook_version = $2 where id = $1', [pt.id, version])
      return { id: pt.id, name: pt.name, version }
    })
    await notifyReviewers(req.log, 'publication', { title: `Handbook v${result.version} published: ${result.name}`, body: `The review handbook of ${result.name} was published as version ${result.version}.`, href: `/handbook/${result.id}`, subject: `Handbook published: ${result.name} – version ${result.version}`, text: `The review handbook of the permit type "${result.name}" was published as version ${result.version}.\n\nOpen it: ${appUrl()}/handbook/${result.id}\n` })
    return { version: result.version }
  }))

  // ---------- required documents ----------
  const docs = async id => (await q('select id, name, position from required_documents where permit_type_id = $1 order by position, id', [id])).rows
  app.get('/api/permit-types/:id/documents', async req => { await typeRow(req.params.id); return docs(req.params.id) })
  app.post('/api/permit-types/:id/documents', { ...designer, schema: { body: { type: 'object', required: ['name'], properties: { name: { type: 'string', minLength: 1, maxLength: 200 }, key: { type: 'string' } } } } }, async req => once(req, req.body.key, async () => {
    await typeRow(req.params.id)
    await q('insert into required_documents(permit_type_id, name, position) select $1, $2, coalesce(max(position) + 1, 0) from required_documents where permit_type_id = $1', [req.params.id, req.body.name.trim()])
    await q('insert into application_documents(application_id, document_id) select a.id, d.id from applications a join required_documents d on d.permit_type_id = a.permit_type_id where a.permit_type_id = $1 on conflict do nothing', [req.params.id])
    return docs(req.params.id)
  }))
  app.patch('/api/permit-types/:id/documents/:docId', { ...designer, schema: { body: { type: 'object', required: ['name'], properties: { name: { type: 'string', minLength: 1, maxLength: 200 } } } } }, async req => {
    const { rowCount } = await q('update required_documents set name = $3 where id = $2 and permit_type_id = $1', [req.params.id, req.params.docId, req.body.name.trim()])
    if (!rowCount) fail(404, 'This document is not on the list.')
    return docs(req.params.id)
  })
  app.delete('/api/permit-types/:id/documents/:docId', designer, async req => {
    await q('delete from required_documents where id = $2 and permit_type_id = $1', [req.params.id, req.params.docId])
    return docs(req.params.id)
  })
  app.put('/api/permit-types/:id/documents/order', { ...designer, schema: { body: { type: 'object', required: ['ids'], properties: { ids: { type: 'array', items: { type: 'integer' } } } } } }, async req => {
    await tx(async c => { for (const [i, id] of req.body.ids.entries()) await c.query('update required_documents set position = $3 where id = $2 and permit_type_id = $1', [req.params.id, id, i]) })
    return docs(req.params.id)
  })

  // ---------- applications ----------
  const queueSql = `select a.id, a.reference, a.permit_type_id, pt.name permit_type, a.step_id, a.step_label, a.applicant_name, a.address_text, d.name district, a.district_id,
      a.received_at, a.due_at, a.decided_at, a.project_value_cents, u.name assignee, a.updated_at
    from applications a join permit_types pt on pt.id = a.permit_type_id left join districts d on d.id = a.district_id left join "user" u on u.id = a.assignee_id`
  function queueFilter(query) {
    const where = []
    const params = []
    const term = String(query.q ?? '').trim()
    if (term) { params.push(term); where.push(`a.search_norm like '%' || f_unaccent(lower($${params.length})) || '%'`) }
    if (query.type) { params.push(Number(query.type)); where.push(`a.permit_type_id = $${params.length}`) }
    if (query.district) { params.push(Number(query.district)); where.push(`a.district_id = $${params.length}`) }
    if (query.overdue === '1' || query.overdue === 'true') where.push('a.due_at < now() and a.decided_at is null')
    if (query.from) { params.push(query.from); where.push(`a.received_at >= $${params.length}::date`) }
    if (query.to) { params.push(query.to); where.push(`a.received_at < $${params.length}::date + 1`) }
    return { where: where.length ? `where ${where.join(' and ')}` : '', params }
  }
  app.get('/api/applications', async req => {
    const { where, params } = queueFilter(req.query)
    const { rows } = await q(`${queueSql} ${where} order by a.received_at desc, a.id desc limit 10000`, params)
    // Transitions leaving each (permit type, step) of the published routings, for bulk routing.
    const typeIds = [...new Set(rows.map(r => r.permit_type_id))]
    const transitions = {}
    const ranks = {}
    if (typeIds.length) {
      const { rows: graphs } = await q('select pt.id, rv.graph from permit_types pt join routing_versions rv on rv.permit_type_id = pt.id and rv.version = pt.published_version where pt.id = any($1::int[])', [typeIds])
      for (const { id, graph } of graphs) {
        const depth = stepDepths(graph)
        for (const n of graph.nodes) {
          transitions[`${id}:${n.id}`] = outgoing(graph, n.id).map(t => ({ label: t.label, refusal: t.refusal, target: t.targetLabel }))
          ranks[n.label] = Math.min(ranks[n.label] ?? Infinity, n.kind === 'decision' ? 1000 : depth.get(n.id) ?? 500)
        }
      }
    }
    return { rows, transitions, ranks, serverTime: new Date().toISOString() }
  })
  const appDetail = async (id, role) => {
    const { rows: [a] } = await q(`select a.*, pt.name permit_type, pt.code permit_code, d.name district, u.name assignee, u.email assignee_email from applications a join permit_types pt on pt.id = a.permit_type_id left join districts d on d.id = a.district_id left join "user" u on u.id = a.assignee_id where a.id = $1`, [id])
    if (!a) fail(404, 'This application does not exist or was removed.')
    const { rows: [rv] } = await q('select graph from routing_versions where permit_type_id = $1 and version = (select published_version from permit_types where id = $1)', [a.permit_type_id])
    const graph = rv?.graph ?? { nodes: [], edges: [] }
    const node = graph.nodes.find(n => n.id === a.step_id)
    const checklist = (await q('select d.id, d.name, d.position, coalesce(ad.checked, false) checked from required_documents d left join application_documents ad on ad.document_id = d.id and ad.application_id = $1 where d.permit_type_id = $2 order by d.position, d.id', [a.id, a.permit_type_id])).rows
    const activity = (await q('select ac.id, ac.action, ac.before, ac.after, ac.note, ac.at, u.name actor from activity ac left join "user" u on u.id = ac.actor_id where application_id = $1 order by ac.at desc, ac.id desc', [a.id])).rows
    const { search_norm, ...rest } = a
    return { ...rest, transitions: node ? outgoing(graph, node.id) : [], handbookSection: node?.handbookSection ?? null, stepKind: node?.kind ?? null, checklist, activity, canRoute: role === 'reviewer' }
  }
  app.get('/api/applications/:id', async req => appDetail(Number(req.params.id), req.user.role))

  const appSchema = { type: 'object', required: ['permitTypeId', 'applicantName', 'address', 'districtId', 'paperDate', 'key'], additionalProperties: false, properties: {
    key: { type: 'string', minLength: 8 }, permitTypeId: { type: 'integer' }, applicantName: { type: 'string', minLength: 1, maxLength: 200 },
    applicantEmail: { type: ['string', 'null'], maxLength: 200, anyOf: [{ format: 'email' }, { maxLength: 0 }] }, applicantPhone: { type: ['string', 'null'], pattern: '^(\\+[1-9][0-9]{6,14})?$' },
    address: { type: 'object', required: ['line1', 'city', 'country'], properties: { line1: { type: 'string', minLength: 1, maxLength: 200 }, line2: { type: 'string', maxLength: 200 }, city: { type: 'string', minLength: 1, maxLength: 120 }, postalCode: { type: 'string', maxLength: 20 }, region: { type: 'string', maxLength: 120 }, country: { type: 'string', minLength: 2, maxLength: 2 } } },
    districtId: { type: 'integer' }, paperDate: { type: 'string', format: 'date' },
    projectValueCents: { type: ['integer', 'null'], minimum: 0, maximum: 1_000_000_000_000 }, description: { type: ['string', 'null'], maxLength: 5000 }
  } }
  app.post('/api/applications', { ...reviewer, schema: { body: appSchema } }, async req => once(req, req.body.key, async () => {
    const b = req.body
    if (b.paperDate > new Date().toISOString().slice(0, 10)) fail(400, 'The paper form date cannot be in the future.', [{ field: 'paperDate', message: 'The paper form date cannot be in the future.' }])
    const { rows: [pt] } = await q('select pt.id, pt.name, rv.graph, rv.version from permit_types pt join routing_versions rv on rv.permit_type_id = pt.id and rv.version = pt.published_version where pt.id = $1', [b.permitTypeId])
    if (!pt) fail(422, 'This permit type has no published routing yet.', [{ field: 'permitTypeId', message: 'Choose a permit type with a published routing.' }])
    const start = firstStep(pt.graph)
    if (!start) fail(422, 'The published routing has no intake step.')
    const now = new Date()
    const id = await tx(async c => {
      const { rows: [{ seq }] } = await c.query("select coalesce(max(substring(reference from '[0-9]+$')::int), 0) + 1 seq from applications")
      const reference = `BP-${now.getUTCFullYear()}-${String(seq).padStart(5, '0')}`
      const addressText = [b.address.line1, b.address.line2, b.address.postalCode, b.address.city].filter(Boolean).join(' ')
      const { rows: [a] } = await c.query(`insert into applications(reference, permit_type_id, routing_version, step_id, step_label, step_entered_at, due_at, applicant_name, applicant_email, applicant_phone, address, address_text, district_id, paper_date, project_value_cents, description, received_at)
        values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$6) returning id`, [reference, pt.id, pt.version, start.id, start.label, now, dueFor(start, now), b.applicantName.trim(), b.applicantEmail || null, b.applicantPhone || null, b.address, addressText, b.districtId, b.paperDate, b.projectValueCents ?? null, b.description ?? null])
      await c.query('insert into application_documents(application_id, document_id) select $1, id from required_documents where permit_type_id = $2', [a.id, pt.id])
      await c.query('insert into activity(application_id, actor_id, action, after) values ($1,$2,$3,$4)', [a.id, req.user.id, 'registered', { step: start.label }])
      return a.id
    })
    return { id, reference: (await q('select reference from applications where id = $1', [id])).rows[0].reference }
  }))
  app.patch('/api/applications/:id/documents/:docId', { ...reviewer, schema: { body: { type: 'object', required: ['checked'], properties: { checked: { type: 'boolean' } } } } }, async req => {
    await q('insert into application_documents(application_id, document_id, checked, checked_at) values ($1,$2,$3, now()) on conflict (application_id, document_id) do update set checked = $3, checked_at = now()', [req.params.id, req.params.docId, req.body.checked])
    return { ok: true }
  })
  app.patch('/api/applications/:id/assignee', { ...reviewer, schema: { body: { type: 'object', required: ['assigneeId'], properties: { assigneeId: { type: ['string', 'null'] } } } } }, async req => {
    const result = await tx(async c => {
      const { rows: [a] } = await c.query('select a.*, u.name assignee from applications a left join "user" u on u.id = a.assignee_id where a.id = $1 for update of a', [req.params.id])
      if (!a) fail(404, 'This application does not exist.')
      if (a.assignee_id === req.body.assigneeId) return null
      let next = null
      if (req.body.assigneeId) {
        next = (await c.query(`select id, name, email, notify from "user" where id = $1 and role = 'reviewer'`, [req.body.assigneeId])).rows[0]
        if (!next) fail(400, 'Choose a reviewer.')
      }
      await c.query('update applications set assignee_id = $2, updated_at = now() where id = $1', [a.id, next?.id ?? null])
      await c.query('insert into activity(application_id, actor_id, action, before, after) values ($1,$2,$3,$4,$5)', [a.id, req.user.id, 'assigned', { assignee: a.assignee ?? null, step: a.step_label }, { assignee: next?.name ?? null, step: a.step_label }])
      return { a, next }
    })
    if (result?.next) {
      const { a, next } = result
      await notifyReviewers(req.log, 'assignment', { title: `Assigned: ${a.reference} – ${a.applicant_name}`, body: `${a.applicant_name} · ${a.step_label}`, href: `/queue?open=${a.id}`, subject: `Application assigned to you: ${a.reference}`, text: `The application ${a.reference} was assigned to you.\n\nApplicant: ${a.applicant_name}\nCurrent step: ${a.step_label}\n\nOpen it: ${appUrl()}/queue?open=${a.id}\n` }, next.id)
    }
    return appDetail(Number(req.params.id), req.user.role)
  })

  // Moves along a transition of the published routing, for one or several applications at once.
  app.post('/api/applications/move', { ...reviewer, schema: { body: { type: 'object', required: ['ids', 'transition', 'key'], properties: { ids: { type: 'array', minItems: 1, maxItems: 500, items: { type: 'integer' } }, transition: { type: 'string', minLength: 1 }, reason: { type: 'string', maxLength: 2000 }, key: { type: 'string', minLength: 8 } } } } }, async req => once(req, req.body.key, async () => tx(async c => {
    const moves = []
    const graphs = new Map()
    for (const id of req.body.ids) {
      const { rows: [a] } = await c.query('select * from applications where id = $1 for update', [id])
      if (!a) fail(404, `Application ${id} does not exist.`)
      if (!graphs.has(a.permit_type_id)) graphs.set(a.permit_type_id, (await c.query('select graph from routing_versions where permit_type_id = $1 and version = (select published_version from permit_types where id = $1)', [a.permit_type_id])).rows[0]?.graph)
      const graph = graphs.get(a.permit_type_id)
      const edge = graph && outgoing(graph, a.step_id).find(t => t.label === req.body.transition)
      if (!edge) fail(409, `${a.reference} cannot move along “${req.body.transition}” from ${a.step_label}.`)
      if (edge.refusal && !req.body.reason?.trim()) fail(400, 'A refusal needs a reason.', [{ field: 'reason', message: 'Give the reason for the refusal.' }])
      const target = graph.nodes.find(n => n.id === edge.target)
      const now = new Date()
      const decided = target.kind === 'decision'
      await c.query('update applications set step_id = $2, step_label = $3, step_entered_at = $4, due_at = $5, decided_at = $6, decision = $7, refusal_reason = coalesce($8, refusal_reason), updated_at = now() where id = $1',
        [a.id, target.id, target.label, now, decided ? null : dueFor(target, now), decided ? now : null, decided ? (target.settings?.outcome ?? (edge.refusal ? 'refused' : 'approved')) : null, edge.refusal ? req.body.reason.trim() : null])
      const { rows: [act] } = await c.query('insert into activity(application_id, actor_id, action, before, after, note) values ($1,$2,$3,$4,$5,$6) returning id', [a.id, req.user.id, 'routed', { step: a.step_label, stepId: a.step_id, transition: edge.label }, { step: target.label, stepId: target.id }, edge.refusal ? req.body.reason.trim() : null])
      moves.push({ id: a.id, activityId: act.id, from: { stepId: a.step_id, step: a.step_label, enteredAt: a.step_entered_at, dueAt: a.due_at, decidedAt: a.decided_at, decision: a.decision }, to: { stepId: target.id, step: target.label } })
    }
    return { moves }
  })))
  app.post('/api/applications/undo', { ...reviewer, schema: { body: { type: 'object', required: ['activityIds'], properties: { activityIds: { type: 'array', minItems: 1, items: { type: 'integer' } } } } } }, async req => tx(async c => {
    const undone = []
    for (const actId of req.body.activityIds) {
      const { rows: [act] } = await c.query("select * from activity where id = $1 and action = 'routed'", [actId])
      if (!act) continue
      const { rows: [a] } = await c.query('select * from applications where id = $1 for update', [act.application_id])
      if (a.step_id !== act.after.stepId) fail(409, `${a.reference} has moved since; it cannot be undone.`)
      const prevMove = (await c.query("select before from activity where id = $1", [actId])).rows[0].before
      const { rows: [rv] } = await c.query('select graph from routing_versions where permit_type_id = $1 and version = (select published_version from permit_types where id = $1)', [a.permit_type_id])
      const node = rv.graph.nodes.find(n => n.id === prevMove.stepId)
      const now = new Date()
      await c.query('update applications set step_id = $2, step_label = $3, step_entered_at = $4, due_at = $5, decided_at = null, decision = null, updated_at = now() where id = $1', [a.id, prevMove.stepId, prevMove.step, now, dueFor(node, now)])
      await c.query('insert into activity(application_id, actor_id, action, before, after) values ($1,$2,$3,$4,$5)', [a.id, req.user.id, 'move undone', { step: a.step_label }, { step: prevMove.step }])
      undone.push(a.id)
    }
    return { undone }
  }))

  // ---------- insights ----------
  app.get('/api/insights', async req => {
    const to = String(req.query.to ?? new Date().toISOString().slice(0, 10))
    const from = String(req.query.from ?? new Date(Date.now() - 83 * 86400000).toISOString().slice(0, 10))
    if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to) || from > to) fail(400, 'Choose a valid period.')
    const type = req.query.type ? Number(req.query.type) : null
    const tz = 'UTC'
    // ISO weeks starting on Monday; a week spanning the new year stays one bucket.
    const { rows: weeks } = await q(`with w as (select generate_series(date_trunc('week', $1::date), date_trunc('week', $2::date), interval '1 week')::date week)
      select w.week, (select count(*)::int from applications a where date_trunc('week', a.received_at at time zone '${tz}')::date = w.week and ($3::int is null or a.permit_type_id = $3)) received,
        (select count(*)::int from applications a where a.decided_at is not null and date_trunc('week', a.decided_at at time zone '${tz}')::date = w.week and ($3::int is null or a.permit_type_id = $3)) decided
      from w order by w.week`, [from, to, type])
    const days = Math.round((Date.parse(to) - Date.parse(from)) / 86400000) + 1
    const prevTo = new Date(Date.parse(from) - 86400000).toISOString().slice(0, 10)
    const prevFrom = new Date(Date.parse(from) - days * 86400000).toISOString().slice(0, 10)
    const stats = async (f, t) => (await q(`select
        count(*) filter (where a.received_at < $2::date + 1 and (a.decided_at is null or a.decided_at >= $2::date + 1))::int open,
        count(*) filter (where a.received_at < $2::date + 1 and (a.decided_at is null or a.decided_at >= $2::date + 1) and a.due_at < least(now(), $2::date + 1))::int overdue,
        percentile_cont(0.5) within group (order by extract(epoch from a.decided_at - a.received_at) / 86400) filter (where a.decided_at >= $1::date and a.decided_at < $2::date + 1) median_days,
        count(*) filter (where a.received_at >= $1::date and a.received_at < $2::date + 1)::int received
      from applications a where ($3::int is null or a.permit_type_id = $3)`, [f, t, type])).rows[0]
    return { from, to, weeks, current: await stats(from, to), previous: await stats(prevFrom, prevTo), previousPeriod: { from: prevFrom, to: prevTo } }
  })

  // ---------- notifications ----------
  app.get('/api/notifications', async req => {
    const { rows } = await q('select id, kind, title, body, href, created_at, read_at from notifications where user_id = $1 order by created_at desc, id desc limit 100', [req.user.id])
    const { rows: [{ unread }] } = await q('select count(*)::int unread from notifications where user_id = $1 and read_at is null', [req.user.id])
    return { items: rows, unread }
  })
  app.post('/api/notifications/read', { schema: { body: { type: 'object', required: ['ids', 'read'], properties: { ids: { type: 'array', items: { type: 'integer' } }, read: { type: 'boolean' } } } } }, async req => {
    await q('update notifications set read_at = case when $3 then coalesce(read_at, now()) else null end where user_id = $1 and id = any($2::int[])', [req.user.id, req.body.ids, req.body.read])
    return { ok: true }
  })

  // ---------- frontend ----------
  const dist = path.join(root, 'dist')
  if (existsSync(dist)) {
    await app.register(fastifyStatic, { root: dist, maxAge: '1h', immutable: true, index: false })
    const indexHtml = () => readFileSync(path.join(dist, 'index.html'), 'utf8')
    // index: false keeps the static plugin from answering directories (it answers "/" with 403), so the
    // root address serves the app shell explicitly; the router then sends it to /queue or /sign-in.
    app.get('/', (req, reply) => reply.type('text/html').header('cache-control', 'no-cache').send(indexHtml()))
    app.setNotFoundHandler((req, reply) => {
      if (req.method === 'GET' && !req.url.startsWith('/api/')) return reply.type('text/html').header('cache-control', 'no-cache').send(indexHtml())
      reply.status(404).send({ error: 'Not found', message: 'This address does not exist.' })
    })
  }
  app.addHook('onClose', async () => { await pool.end() })
  return app
}
