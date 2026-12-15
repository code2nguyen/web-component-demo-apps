// Domain API. Every route needs a session (401), mutating routes a CSRF token, and role rules
// are enforced here with 403. Bodies are validated by Fastify's JSON schemas.
import { randomUUID } from 'node:crypto'
import { fromNodeHeaders } from 'better-auth/node'
import { auth } from './auth.js'
import { q, tx } from './db.js'
import { validateGraph, startNode, transitionsFrom, isRefusal, sanitizeGraph } from './graph.js'
import { sendMail } from './mail.js'

const httpError = (statusCode, message, extra = {}) => Object.assign(new Error(message), { statusCode, ...extra })
const OPEN = new Set(['/api/health', '/api/csrf'])
const appUrl = () => process.env.APP_URL

async function sessionOf(request) {
  const session = await auth.api.getSession({ headers: fromNodeHeaders(request.headers) })
  return session?.user ? { ...session.user, sessionId: session.session.id } : null
}
const requireRole = role => async request => {
  if (request.user?.role !== role) throw httpError(403, role === 'designer' ? 'Only process designers can do this.' : 'Only reviewers can do this.', { code: 'forbidden' })
}
const designer = { preHandler: requireRole('designer') }
const reviewer = { preHandler: requireRole('reviewer') }

const id = { type: 'integer', minimum: 1 }
const params = { type: 'object', properties: { id }, required: ['id'] }

export async function registerRoutes(app) {
  app.addHook('preHandler', async (request, reply) => {
    const path = request.url.split('?')[0]
    if (!path.startsWith('/api/') || path.startsWith('/api/auth/') || OPEN.has(path)) return
    request.user = await sessionOf(request)
    if (!request.user) throw httpError(401, 'Sign in to continue.', { code: 'unauthenticated' })
    if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method)) {
      await new Promise((resolve, reject) => app.csrfProtection(request, reply, error => error ? reject(httpError(403, 'The page is out of date. Reload and try again.', { code: 'csrf' })) : resolve()))
    }
  })

  // ---- me, preferences, notifications -------------------------------------------------------
  app.get('/api/me', async request => {
    const { rows: [prefs] } = await q('select locale, notify from user_prefs where user_id = $1', [request.user.id])
    const { rows: [{ unread }] } = await q('select count(*)::int as unread from notification where user_id = $1 and read_at is null', [request.user.id])
    const u = request.user
    return { id: u.id, name: u.name, email: u.email, image: u.image, role: u.role, locale: prefs?.locale ?? 'en', notify: prefs?.notify ?? { publication: ['email', 'inbox'], assignment: ['email', 'inbox'] }, unread, sessionExpiresAt: null }
  })

  app.put('/api/me/preferences', {
    schema: { body: { type: 'object', additionalProperties: false, required: ['locale', 'notify'], properties: {
      locale: { enum: ['en', 'fr', 'vi', 'ja'] },
      notify: { type: 'object', additionalProperties: false, properties: {
        publication: { type: 'array', items: { enum: ['email', 'inbox'] }, uniqueItems: true },
        assignment: { type: 'array', items: { enum: ['email', 'inbox'] }, uniqueItems: true } } }
    } } }
  }, async request => {
    const { locale, notify } = request.body
    const value = { publication: notify.publication ?? [], assignment: notify.assignment ?? [] }
    await q(`insert into user_prefs (user_id, locale, notify) values ($1, $2, $3)
             on conflict (user_id) do update set locale = excluded.locale, notify = excluded.notify, updated_at = now()`, [request.user.id, locale, value])
    return { locale, notify: value }
  })

  app.put('/api/me/avatar', { schema: { body: { type: 'object', additionalProperties: false, required: ['image'], properties: { image: { type: ['string', 'null'], maxLength: 400000, pattern: '^data:image/(png|jpeg|webp|gif);base64,' } } } } }, async request => {
    await q('update "user" set image = $2, "updatedAt" = now() where id = $1', [request.user.id, request.body.image])
    return { image: request.body.image }
  })

  app.get('/api/notifications', async request => {
    const { rows } = await q('select id, kind, title, body, href, created_at as time, read_at is not null as read from notification where user_id = $1 order by created_at desc, id desc limit 100', [request.user.id])
    return { items: rows, unread: rows.filter(r => !r.read).length }
  })
  app.post('/api/notifications/read', { schema: { body: { type: 'object', additionalProperties: false, required: ['ids', 'read'], properties: { ids: { type: 'array', items: id, maxItems: 500 }, read: { type: 'boolean' } } } } }, async request => {
    const { ids, read } = request.body
    await q(`update notification set read_at = ${read ? 'coalesce(read_at, now())' : 'null'} where user_id = $1 and id = any($2::int[])`, [request.user.id, ids])
    return { ok: true }
  })

  // ---- reference data -----------------------------------------------------------------------
  app.get('/api/teams', async () => (await q('select id, name from team order by name')).rows)
  app.get('/api/districts', async () => (await q('select id, name from district order by name')).rows)
  app.get('/api/reviewers', async () => (await q(`select id, name, email from "user" where role = 'reviewer' order by name`)).rows)
  app.get('/api/step-kinds', async () => (await q('select kind, label, schema from step_kind order by position')).rows)
  app.put('/api/step-kinds/:kind/schema', { ...designer, schema: { params: { type: 'object', properties: { kind: { type: 'string', maxLength: 40 } } }, body: { type: 'object', required: ['type', 'properties'], properties: { type: { const: 'object' }, properties: { type: 'object' } } } } }, async request => {
    const { rowCount } = await q('update step_kind set schema = $2 where kind = $1', [request.params.kind, request.body])
    if (!rowCount) throw httpError(404, 'No such step kind.')
    return { ok: true }
  })

  // ---- permit types -------------------------------------------------------------------------
  app.get('/api/permit-types', async () => {
    const { rows } = await q(`select p.id, p.code, p.name, p.description, jsonb_array_length(p.required_docs) as doc_count,
        r.revision, r.published_revision, (select max(version) from routing_version v where v.permit_type_id = p.id) as routing_version,
        jsonb_array_length(r.draft->'nodes') as step_count, h.published_version as handbook_version, h.revision as handbook_revision, h.published_revision as handbook_published_revision,
        length(h.draft) as handbook_length,
        (select count(*)::int from application a where a.permit_type_id = p.id and a.decided_at is null) as open_count
      from permit_type p left join routing r on r.permit_type_id = p.id left join handbook h on h.permit_type_id = p.id order by p.name`)
    return rows.map(r => ({ ...r, routingDraftChanged: r.revision !== (r.published_revision ?? -1) && r.step_count > 0, handbookDraftChanged: r.handbook_revision !== (r.handbook_published_revision ?? -1) && r.handbook_length > 0 }))
  })

  app.get('/api/permit-types/:id', { schema: { params } }, async request => {
    const { rows: [type] } = await q('select id, code, name, description, required_docs, updated_at from permit_type where id = $1', [request.params.id])
    if (!type) throw httpError(404, 'This permit type does not exist.', { code: 'not_found' })
    return type
  })

  app.put('/api/permit-types/:id', { ...designer, schema: { params, body: { type: 'object', additionalProperties: false, required: ['name'], properties: { name: { type: 'string', minLength: 1, maxLength: 90 }, description: { type: ['string', 'null'], maxLength: 2000 } } } } }, async request => {
    const { rows: [type] } = await q('update permit_type set name = $2, description = $3, updated_at = now() where id = $1 returning id, code, name, description, required_docs', [request.params.id, request.body.name.trim(), request.body.description ?? null])
    if (!type) throw httpError(404, 'This permit type does not exist.')
    return type
  })

  app.put('/api/permit-types/:id/documents', { ...designer, schema: { params, body: { type: 'object', additionalProperties: false, required: ['documents'], properties: { documents: { type: 'array', maxItems: 100, items: { type: 'object', additionalProperties: false, required: ['id', 'label'], properties: { id: { type: 'string', minLength: 1, maxLength: 64 }, label: { type: 'string', minLength: 1, maxLength: 200 } } } } } } } }, async request => {
    const docs = request.body.documents.map(d => ({ id: d.id, label: d.label.trim() }))
    const { rows: [type] } = await q('update permit_type set required_docs = $2, updated_at = now() where id = $1 returning required_docs', [request.params.id, JSON.stringify(docs)])
    if (!type) throw httpError(404, 'This permit type does not exist.')
    return { documents: type.required_docs }
  })

  // ---- routing ------------------------------------------------------------------------------
  const latestVersion = async (permitTypeId, db = { query: q }) => (await db.query('select version, graph, published_at from routing_version where permit_type_id = $1 order by version desc limit 1', [permitTypeId])).rows[0] ?? null

  app.get('/api/permit-types/:id/routing', { schema: { params } }, async request => {
    const pid = request.params.id
    const { rows: [type] } = await q('select id, name from permit_type where id = $1', [pid])
    if (!type) throw httpError(404, 'This permit type does not exist.', { code: 'not_found' })
    const published = await latestVersion(pid)
    const { rows: counts } = await q(`select step_id, count(*)::int as waiting, count(*) filter (where due_at < now())::int as overdue
      from application where permit_type_id = $1 and decided_at is null group by step_id`, [pid])
    const result = { permitType: type, published, counts: Object.fromEntries(counts.map(c => [c.step_id, { waiting: c.waiting, overdue: c.overdue }])) }
    if (request.user.role === 'designer') {
      const { rows: [routing] } = await q('select draft, revision, published_revision, updated_at from routing where permit_type_id = $1', [pid])
      result.draft = routing ?? { draft: { nodes: [], edges: [] }, revision: 0, published_revision: null, updated_at: null }
    }
    return result
  })

  app.put('/api/permit-types/:id/routing/draft', { ...designer, schema: { params, body: { type: 'object', required: ['graph', 'revision'], properties: { revision: { type: 'integer', minimum: 0 }, graph: { type: 'object', required: ['nodes', 'edges'], properties: { nodes: { type: 'array' }, edges: { type: 'array' } } } } } } }, async request => {
    const graph = sanitizeGraph(request.body.graph)
    return tx(async db => {
      await db.query(`insert into routing (permit_type_id) values ($1) on conflict do nothing`, [request.params.id])
      const { rows: [cur] } = await db.query('select revision from routing where permit_type_id = $1 for update', [request.params.id])
      // Last write wins inside one designer session; the client always sends its latest full graph.
      const { rows: [saved] } = await db.query('update routing set draft = $2, revision = $3, updated_at = now(), updated_by = $4 where permit_type_id = $1 returning revision, updated_at, published_revision',
        [request.params.id, graph, Math.max(cur.revision + 1, request.body.revision), request.user.id])
      return { ...saved, validation: validateGraph(graph) }
    })
  })

  app.post('/api/permit-types/:id/routing/validate', { ...designer, schema: { params } }, async request => {
    const { rows: [routing] } = await q('select draft from routing where permit_type_id = $1', [request.params.id])
    return validateGraph(routing?.draft ?? { nodes: [], edges: [] })
  })

  app.post('/api/permit-types/:id/routing/publish', { ...designer, schema: { params, body: { type: 'object', required: ['revision'], properties: { revision: { type: 'integer', minimum: 0 } } } } }, async request => {
    const pid = request.params.id
    const outcome = await tx(async db => {
      const { rows: [routing] } = await db.query('select draft, revision, published_revision from routing where permit_type_id = $1 for update', [pid])
      if (!routing) throw httpError(404, 'This routing does not exist.')
      if (routing.published_revision === request.body.revision) return { version: (await latestVersion(pid, db)).version, duplicate: true }
      if (routing.revision !== request.body.revision) throw httpError(409, 'The draft changed while publishing. Wait for it to save and publish again.', { code: 'stale' })
      const validation = validateGraph(routing.draft)
      if (!validation.ok) throw httpError(422, 'Fix the routing problems before publishing.', { code: 'invalid_routing', validation })
      const { rows: [{ next }] } = await db.query('select coalesce(max(version), 0) + 1 as next from routing_version where permit_type_id = $1', [pid])
      await db.query('insert into routing_version (permit_type_id, version, graph, published_by) values ($1, $2, $3, $4)', [pid, next, routing.draft, request.user.id])
      await db.query('update routing set published_revision = revision where permit_type_id = $1', [pid])
      return { version: next, duplicate: false }
    })
    if (!outcome.duplicate) {
      const { rows: [type] } = await q('select name from permit_type where id = $1', [pid])
      await notifyReviewers(request, 'publication', {
        title: `Routing v${outcome.version} published: ${type.name}`,
        body: `The routing of “${type.name}” is now at version ${outcome.version}.`,
        href: `/permit-types/${pid}/routing?version=${outcome.version}`,
        subject: `Routing v${outcome.version} published — ${type.name}`,
        lines: [`Permit type: ${type.name}`, `Routing version: ${outcome.version}`, 'Open the published routing:']
      })
    }
    return outcome
  })

  // ---- handbook -----------------------------------------------------------------------------
  app.get('/api/permit-types/:id/handbook', { schema: { params } }, async request => {
    const { rows: [type] } = await q('select id, name from permit_type where id = $1', [request.params.id])
    if (!type) throw httpError(404, 'This permit type does not exist.', { code: 'not_found' })
    const { rows: [h] } = await q('select draft, revision, updated_at, published, published_version, published_revision, published_at from handbook where permit_type_id = $1', [request.params.id])
    const base = { permitType: type, published: h?.published ?? null, publishedVersion: h?.published_version ?? 0, publishedAt: h?.published_at ?? null }
    if (request.user.role !== 'designer') return base
    return { ...base, draft: h?.draft ?? '', revision: h?.revision ?? 0, publishedRevision: h?.published_revision ?? null, updatedAt: h?.updated_at ?? null }
  })

  app.put('/api/permit-types/:id/handbook/draft', { ...designer, schema: { params, body: { type: 'object', additionalProperties: false, required: ['markdown', 'revision'], properties: { markdown: { type: 'string', maxLength: 1500000 }, revision: { type: 'integer', minimum: 0 } } } } }, async request => {
    return tx(async db => {
      await db.query('insert into handbook (permit_type_id) values ($1) on conflict do nothing', [request.params.id])
      const { rows: [cur] } = await db.query('select revision from handbook where permit_type_id = $1 for update', [request.params.id])
      const { rows: [saved] } = await db.query('update handbook set draft = $2, revision = $3, updated_at = now() where permit_type_id = $1 returning revision, updated_at, published_revision',
        [request.params.id, request.body.markdown, Math.max(cur.revision + 1, request.body.revision)])
      return saved
    })
  })

  app.post('/api/permit-types/:id/handbook/publish', { ...designer, schema: { params, body: { type: 'object', required: ['revision'], properties: { revision: { type: 'integer', minimum: 0 } } } } }, async request => {
    const pid = request.params.id
    const outcome = await tx(async db => {
      const { rows: [h] } = await db.query('select draft, revision, published_revision, published_version from handbook where permit_type_id = $1 for update', [pid])
      if (!h || !h.draft.trim()) throw httpError(422, 'Write the handbook before publishing it.')
      if (h.published_revision === request.body.revision) return { version: h.published_version, duplicate: true }
      if (h.revision !== request.body.revision) throw httpError(409, 'The draft changed while publishing. Wait for it to save and publish again.', { code: 'stale' })
      const { rows: [saved] } = await db.query('update handbook set published = draft, published_version = published_version + 1, published_revision = revision, published_at = now() where permit_type_id = $1 returning published_version', [pid])
      return { version: saved.published_version, duplicate: false }
    })
    if (!outcome.duplicate) {
      const { rows: [type] } = await q('select name from permit_type where id = $1', [pid])
      await notifyReviewers(request, 'publication', {
        title: `Handbook v${outcome.version} published: ${type.name}`,
        body: `The review handbook of “${type.name}” is now at version ${outcome.version}.`,
        href: `/permit-types/${pid}/handbook`,
        subject: `Handbook v${outcome.version} published — ${type.name}`,
        lines: [`Permit type: ${type.name}`, `Handbook version: ${outcome.version}`, 'Open the published handbook:']
      })
    }
    return outcome
  })

  // ---- applications -------------------------------------------------------------------------
  const queueColumns = `a.id, a.reference, a.permit_type_id, p.name as permit_type, a.applicant_name, a.address_text, a.district_id, d.name as district,
    a.step_id, a.step_label, a.assignee_id, u.name as assignee, a.received_at, a.due_at, a.decided_at, a.outcome, a.project_value_cents,
    (a.decided_at is null and a.due_at < now()) as overdue`
  app.get('/api/applications', { schema: { querystring: { type: 'object', properties: {
    q: { type: 'string', maxLength: 200 }, type: { type: 'integer' }, district: { type: 'integer' }, overdue: { type: 'boolean' },
    receivedFrom: { type: 'string', format: 'date' }, receivedTo: { type: 'string', format: 'date' }, limit: { type: 'integer', minimum: 1, maximum: 10000 } } } } }, async request => {
    const { q: text, type, district, overdue, receivedFrom, receivedTo, limit = 6000 } = request.query
    const where = []
    const args = []
    const add = (sql, value) => { args.push(value); where.push(sql.replace('?', `$${args.length}`)) }
    if (text?.trim()) add(`a.search_text like '%' || f_unaccent(lower(?)) || '%'`, text.trim().replace(/[%_\\]/g, m => `\\${m}`))
    if (type) add('a.permit_type_id = ?', type)
    if (district) add('a.district_id = ?', district)
    if (overdue) where.push('a.decided_at is null and a.due_at < now()')
    if (receivedFrom) add(`a.received_at >= (?::date)::timestamp at time zone 'Europe/Paris'`, receivedFrom)
    if (receivedTo) add(`a.received_at < ((?::date) + 1)::timestamp at time zone 'Europe/Paris'`, receivedTo)
    args.push(limit)
    const { rows } = await q(`select ${queueColumns} from application a join permit_type p on p.id = a.permit_type_id
      left join district d on d.id = a.district_id left join "user" u on u.id = a.assignee_id
      ${where.length ? `where ${where.join(' and ')}` : ''} order by a.received_at desc, a.id desc limit $${args.length}`, args)
    return { rows, at: new Date().toISOString() }
  })

  app.get('/api/applications/:id', { schema: { params } }, async request => {
    const { rows: [app_] } = await q(`select a.*, p.name as permit_type, p.required_docs, d.name as district, u.name as assignee, (a.decided_at is null and a.due_at < now()) as overdue
      from application a join permit_type p on p.id = a.permit_type_id left join district d on d.id = a.district_id left join "user" u on u.id = a.assignee_id where a.id = $1`, [request.params.id])
    if (!app_) throw httpError(404, 'This application does not exist or was removed.', { code: 'not_found' })
    delete app_.search_text
    const published = await latestVersion(app_.permit_type_id)
    const node = published?.graph.nodes.find(n => n.id === app_.step_id)
    const { rows: activity } = await q(`select ac.id, ac.at, ac.action, ac.from_step, ac.to_step, ac.note, u.name as actor, fa.name as from_assignee, ta.name as to_assignee
      from activity ac left join "user" u on u.id = ac.actor_id left join "user" fa on fa.id = ac.from_assignee left join "user" ta on ta.id = ac.to_assignee
      where ac.application_id = $1 order by ac.at desc, ac.id desc`, [request.params.id])
    const { rows: [h] } = await q('select published, published_version from handbook where permit_type_id = $1', [app_.permit_type_id])
    return {
      ...app_, activity,
      transitions: node ? transitionsFrom(published.graph, node.id) : [],
      routingVersion: published?.version ?? null,
      step: node ? { id: node.id, label: node.label, kind: node.kind, handbookSection: node.handbookSection, slaDays: node.slaDays } : null,
      handbook: h?.published ? { markdown: h.published, version: h.published_version } : null
    }
  })

  const appBody = { type: 'object', additionalProperties: false, required: ['requestId', 'permitTypeId', 'applicantName', 'address', 'paperDate'], properties: {
    requestId: { type: 'string', format: 'uuid' },
    permitTypeId: id,
    applicantName: { type: 'string', minLength: 1, maxLength: 200 },
    applicantEmail: { type: ['string', 'null'], maxLength: 200, anyOf: [{ format: 'email' }, { maxLength: 0 }, { type: 'null' }] },
    applicantPhone: { type: ['string', 'null'], maxLength: 32, anyOf: [{ pattern: '^\\+[1-9][0-9]{6,15}$' }, { maxLength: 0 }, { type: 'null' }] },
    address: { type: 'object', maxProperties: 20, additionalProperties: { type: 'string', maxLength: 300 } },
    districtId: { anyOf: [id, { type: 'null' }] },
    paperDate: { type: 'string', format: 'date' },
    projectValueCents: { anyOf: [{ type: 'integer', minimum: 0, maximum: 1000000000000 }, { type: 'null' }] },
    description: { type: ['string', 'null'], maxLength: 5000 }
  } }
  app.post('/api/applications', { ...reviewer, schema: { body: appBody } }, async (request, reply) => {
    const b = request.body
    const today = new Date().toISOString().slice(0, 10)
    if (b.paperDate > today) throw httpError(400, 'The paper form date cannot be in the future.', { fields: { paperDate: 'The date cannot be in the future.' } })
    const existing = (await q('select id, reference from application where request_id = $1', [b.requestId])).rows[0]
    if (existing) return reply.status(200).send({ ...existing, duplicate: true })
    const published = await latestVersion(b.permitTypeId)
    const start = published && startNode(published.graph)
    if (!start) throw httpError(422, 'This permit type has no published routing yet, so applications cannot enter it.', { code: 'no_routing', fields: { permitTypeId: 'No published routing for this permit type.' } })
    const addressText = ['line1', 'line2', 'postalCode', 'city', 'region', 'country'].map(k => b.address[k]).filter(Boolean).join(', ')
    const created = await tx(async db => {
      const { rows: [{ n }] } = await db.query(`select nextval('application_id_seq') as n`)
      const reference = `PR-${new Date().getFullYear()}-${String(n).padStart(6, '0')}`
      const { rows: [row] } = await db.query(`insert into application (id, reference, request_id, permit_type_id, routing_version, applicant_name, applicant_email, applicant_phone, address, address_text, district_id, paper_date, project_value_cents, description, step_id, step_label, due_at)
        values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16, case when $17::int is null then null else now() + make_interval(days => $17::int) end)
        on conflict (request_id) do nothing returning id, reference`,
        [n, reference, b.requestId, b.permitTypeId, published.version, b.applicantName.trim(), b.applicantEmail || null, b.applicantPhone || null, b.address, addressText, b.districtId ?? null, b.paperDate, b.projectValueCents ?? null, b.description || null, start.id, start.label, start.slaDays ?? null])
      if (!row) return null
      await db.query(`insert into activity (application_id, actor_id, action, to_step, note) values ($1, $2, 'registered', $3, $4)`, [row.id, request.user.id, start.label, 'Paper application registered'])
      return row
    })
    if (!created) return reply.status(200).send({ ...(await q('select id, reference from application where request_id = $1', [b.requestId])).rows[0], duplicate: true })
    return reply.status(201).send({ ...created, step: start.label })
  })

  app.patch('/api/applications/:id', { ...reviewer, schema: { params, body: { type: 'object', additionalProperties: false, properties: { assigneeId: { type: ['string', 'null'], maxLength: 64 }, docsChecked: { type: 'array', maxItems: 100, items: { type: 'string', maxLength: 64 } } } } } }, async request => {
    const { assigneeId, docsChecked } = request.body
    const result = await tx(async db => {
      const { rows: [cur] } = await db.query('select id, reference, applicant_name, step_label, assignee_id from application where id = $1 for update', [request.params.id])
      if (!cur) throw httpError(404, 'This application does not exist.')
      if (docsChecked) await db.query('update application set docs_checked = $2, updated_at = now() where id = $1', [cur.id, JSON.stringify(docsChecked)])
      let assigned = null
      if (assigneeId !== undefined && assigneeId !== cur.assignee_id) {
        if (assigneeId) {
          const { rows: [u] } = await db.query(`select id, name, email from "user" where id = $1 and role = 'reviewer'`, [assigneeId])
          if (!u) throw httpError(400, 'Applications can only be assigned to reviewers.', { fields: { assigneeId: 'Choose a reviewer.' } })
          assigned = u
        }
        await db.query('update application set assignee_id = $2, updated_at = now() where id = $1', [cur.id, assigneeId])
        await db.query(`insert into activity (application_id, actor_id, action, from_step, to_step, from_assignee, to_assignee) values ($1, $2, 'assigned', $3, $3, $4, $5)`, [cur.id, request.user.id, cur.step_label, cur.assignee_id, assigneeId])
      }
      return { cur, assigned }
    })
    if (result.assigned) {
      const { cur, assigned } = result
      await notifyUsers(request, 'assignment', [assigned], {
        title: `Assigned to you: ${cur.reference}`,
        body: `${cur.applicant_name} — ${cur.step_label}`,
        href: `/queue?open=${cur.id}`,
        subject: `Application ${cur.reference} assigned to you`,
        lines: [`Reference: ${cur.reference}`, `Applicant: ${cur.applicant_name}`, `Current step: ${cur.step_label}`, 'Open the application:']
      })
    }
    return { ok: true }
  })

  // Moves one or several applications of the same step along one published transition, in one transaction.
  const moveBody = { type: 'object', additionalProperties: false, required: ['ids', 'fromStep', 'toStep', 'moveId'], properties: {
    ids: { type: 'array', minItems: 1, maxItems: 500, items: id, uniqueItems: true }, fromStep: { type: 'string', maxLength: 64 }, toStep: { type: 'string', maxLength: 64 },
    reason: { type: 'string', maxLength: 2000 }, moveId: { type: 'string', format: 'uuid' } } }
  async function move(request) {
    const { ids, fromStep, toStep, reason, moveId } = request.body
    return tx(async db => {
      const { rows: done } = await db.query('select 1 from activity where move_id = $1', [moveId])
      if (done.length) return { moved: ids.length, duplicate: true }
      const { rows: apps } = await db.query('select id, permit_type_id, step_id, step_label from application where id = any($1::int[]) for update', [ids])
      if (apps.length !== ids.length) throw httpError(404, 'One of the applications no longer exists.')
      if (apps.some(a => a.step_id !== fromStep)) throw httpError(409, 'One of the applications was moved by someone else. The queue has been refreshed.', { code: 'stale' })
      const byType = new Map()
      for (const a of apps) {
        if (!byType.has(a.permit_type_id)) byType.set(a.permit_type_id, (await latestVersion(a.permit_type_id, db))?.graph)
        const graph = byType.get(a.permit_type_id)
        const edge = graph?.edges.find(e => e.source === fromStep && e.target === toStep)
        if (!edge) throw httpError(422, 'This transition is not in the published routing.', { code: 'not_allowed' })
        const target = graph.nodes.find(n => n.id === toStep)
        if (isRefusal(edge, target) && !reason?.trim()) throw httpError(400, 'A refusal needs a reason.', { fields: { reason: 'Give the reason for the refusal.' } })
        const decided = target.kind === 'decision'
        await db.query(`update application set step_id = $2, step_label = $3, step_entered_at = now(),
            due_at = case when $4::int is null then null else now() + make_interval(days => $4::int) end,
            decided_at = case when $5 then now() else null end, outcome = case when $5 then $6 else null end, updated_at = now() where id = $1`,
          [a.id, target.id, target.label, decided ? null : (target.slaDays ?? null), decided, target.settings?.outcome ?? (isRefusal(edge, target) ? 'refused' : 'approved')])
        await db.query(`insert into activity (application_id, actor_id, action, from_step, to_step, note, move_id) values ($1, $2, 'routed', $3, $4, $5, $6)`,
          [a.id, request.user.id, a.step_label, target.label, reason?.trim() || edge.label || null, a === apps[0] ? moveId : null])
      }
      return { moved: apps.length }
    })
  }
  app.post('/api/applications/move', { ...reviewer, schema: { body: moveBody } }, move)
  app.post('/api/applications/bulk-move', { ...reviewer, schema: { body: moveBody } }, move)

  // Undo of a move inside its five-second window: back to the step each application came from.
  app.post('/api/applications/undo', { ...reviewer, schema: { body: { type: 'object', additionalProperties: false, required: ['ids', 'fromStep', 'toStep', 'undoId'], properties: {
    ids: { type: 'array', minItems: 1, maxItems: 500, items: id }, fromStep: { type: 'string' }, toStep: { type: 'string' }, undoId: { type: 'string', format: 'uuid' } } } } }, async request => {
    const { ids, fromStep, toStep, undoId } = request.body
    return tx(async db => {
      if ((await db.query('select 1 from activity where move_id = $1', [undoId])).rows.length) return { undone: ids.length, duplicate: true }
      const { rows: apps } = await db.query('select id, permit_type_id, step_id, step_label from application where id = any($1::int[]) for update', [ids])
      if (apps.some(a => a.step_id !== toStep)) throw httpError(409, 'One of the applications moved again; nothing was undone.', { code: 'stale' })
      for (const a of apps) {
        const graph = (await latestVersion(a.permit_type_id, db))?.graph
        const back = graph?.nodes.find(n => n.id === fromStep)
        if (!back) throw httpError(422, 'The previous step is no longer in the routing.')
        await db.query(`update application set step_id = $2, step_label = $3, step_entered_at = now(),
          due_at = case when $4::int is null then null else now() + make_interval(days => $4::int) end, decided_at = null, outcome = null, updated_at = now() where id = $1`, [a.id, back.id, back.label, back.slaDays ?? null])
        await db.query(`insert into activity (application_id, actor_id, action, from_step, to_step, note, move_id) values ($1, $2, 'undone', $3, $4, 'Move undone', $5)`, [a.id, request.user.id, a.step_label, back.label, a === apps[0] ? undoId : null])
      }
      return { undone: apps.length }
    })
  })

  // ---- insights -----------------------------------------------------------------------------
  app.get('/api/insights', { schema: { querystring: { type: 'object', required: ['from', 'to'], properties: { from: { type: 'string', format: 'date' }, to: { type: 'string', format: 'date' }, type: { type: 'integer' } } } } }, async request => {
    const { from, to, type } = request.query
    if (from > to) throw httpError(400, 'The start of the period is after its end.')
    const days = Math.round((Date.parse(to) - Date.parse(from)) / 86400000) + 1
    if (days > 3700) throw httpError(400, 'Choose a period of at most ten years.')
    const tz = 'Europe/Paris'
    const typeSql = type ? 'and permit_type_id = $3' : ''
    const args = type ? [from, to, type] : [from, to]
    const { rows: weeks } = await q(`with w as (
        select generate_series(date_trunc('week', $1::date), date_trunc('week', $2::date), interval '1 week')::date as week)
      select w.week,
        (select count(*)::int from application where (received_at at time zone '${tz}')::date >= greatest(w.week, $1::date) and (received_at at time zone '${tz}')::date < least(w.week + 7, $2::date + 1) ${typeSql}) as received,
        (select count(*)::int from application where decided_at is not null and (decided_at at time zone '${tz}')::date >= greatest(w.week, $1::date) and (decided_at at time zone '${tz}')::date < least(w.week + 7, $2::date + 1) ${typeSql}) as decided
      from w order by w.week`, args)
    const stats = async (start, end) => {
      const a = type ? [start, end, type] : [start, end]
      const { rows: [s] } = await q(`select
          count(*) filter (where received_at < ($2::date + 1)::timestamp at time zone '${tz}' and (decided_at is null or decided_at >= ($2::date + 1)::timestamp at time zone '${tz}'))::int as open,
          count(*) filter (where received_at < ($2::date + 1)::timestamp at time zone '${tz}' and (decided_at is null or decided_at >= ($2::date + 1)::timestamp at time zone '${tz}') and due_at < least(now(), ($2::date + 1)::timestamp at time zone '${tz}'))::int as overdue,
          percentile_cont(0.5) within group (order by extract(epoch from decided_at - received_at) / 86400)
            filter (where decided_at >= ($1::date)::timestamp at time zone '${tz}' and decided_at < ($2::date + 1)::timestamp at time zone '${tz}') as median_days,
          count(*) filter (where decided_at >= ($1::date)::timestamp at time zone '${tz}' and decided_at < ($2::date + 1)::timestamp at time zone '${tz}')::int as decided_count
        from application where true ${type ? 'and permit_type_id = $3' : ''}`, a)
      return { ...s, median_days: s.median_days == null ? null : Math.round(s.median_days * 10) / 10 }
    }
    const prevEnd = new Date(Date.parse(from) - 86400000).toISOString().slice(0, 10)
    const prevStart = new Date(Date.parse(from) - days * 86400000).toISOString().slice(0, 10)
    const [current, previous] = await Promise.all([stats(from, to), stats(prevStart, prevEnd)])
    return { from, to, previousFrom: prevStart, previousTo: prevEnd, weeks, current, previous }
  })
}

async function recipientsFor(kind, users) {
  const { rows } = await q('select user_id, notify from user_prefs where user_id = any($1::text[])', [users.map(u => u.id)])
  const prefs = new Map(rows.map(r => [r.user_id, r.notify]))
  return users.map(u => ({ ...u, channels: prefs.get(u.id)?.[kind] ?? ['email', 'inbox'] }))
}

async function notifyUsers(request, kind, users, { title, body, href, subject, lines }) {
  const recipients = await recipientsFor(kind, users)
  for (const r of recipients) {
    if (r.channels.includes('inbox')) await q('insert into notification (user_id, kind, title, body, href) values ($1, $2, $3, $4, $5)', [r.id, kind, title, body, href])
    if (r.channels.includes('email')) await sendMail({ to: r.email, subject, lines, link: `${appUrl()}${href}` }, request.log)
  }
}

async function notifyReviewers(request, kind, message) {
  const { rows } = await q(`select id, name, email from "user" where role = 'reviewer'`)
  await notifyUsers(request, kind, rows, message)
}


