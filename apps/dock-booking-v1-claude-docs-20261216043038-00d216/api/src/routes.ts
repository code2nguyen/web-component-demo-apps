// HTTP API. Every route below requires a session; role and company scope are enforced here and in domain.ts.
import { Hono } from 'hono'
import { streamSSE } from 'hono/streaming'
import { zValidator } from '@hono/zod-validator'
import { z } from 'zod'
import { DateTime } from 'luxon'
import { env } from './env.ts'
import { one, pool, q } from './db.ts'
import type { SessionUser } from './auth.ts'
import { subscribe } from './realtime.ts'
import { act, AppError, assertCanSee, assertScheduler, checklistChange, createBooking, FREE_MINUTES, freeDoors, getBooking, liveVisible, loadBooking, postMessage, toApi, updateBooking } from './domain.ts'
import { publish } from './realtime.ts'

type Env = { Variables: { user: SessionUser; sessionId: string } }
export const api = new Hono<Env>()

const valid = <T extends z.ZodType>(target: 'json' | 'query', schema: T) => zValidator(target, schema, result => {
  if (!result.success) {
    const fields: Record<string, string> = {}
    for (const issue of result.error.issues) fields[String(issue.path[0] ?? 'form')] ??= issue.message
    throw new AppError(422, 'validation', 'Some values are not valid.', { fields })
  }
})
const idOf = (value: string) => (/^\d{1,9}$/.test(value) ? Number(value) : -1)
const text = (max: number) => z.string().max(max, `Keep this to ${max} characters.`)
const iso = z.string().refine(v => !Number.isNaN(Date.parse(v)), 'Enter a date and time.')

const bookingSchema = z.object({
  carrierId: z.number().int().positive().optional(),
  direction: z.enum(['inbound', 'outbound'], { message: 'Choose inbound or outbound.' }),
  loadType: z.enum(['ambient', 'chilled', 'frozen'], { message: 'Choose the load type.' }),
  startAt: iso,
  durationMinutes: z.number({ message: 'Enter a duration between 15 minutes and 12 hours.' }).int().min(15, 'Duration is 15 minutes to 12 hours.').max(720, 'Duration is 15 minutes to 12 hours.'),
  pallets: z.number({ message: 'Enter the pallet count, 0 to 9,999.' }).int().min(0, 'Pallets are 0 to 9,999.').max(9999, 'Pallets are 0 to 9,999.'),
  weightKg: z.number().min(0).max(99999999).nullable().optional(),
  containerNo: z.string().regex(/^[A-Z]{4} \d{6} \d$/, 'A container number is four letters, six digits and a check digit, like MSKU 123456 7.').nullable().optional().or(z.literal('')),
  plate: text(20).nullable().optional(),
  po: text(60).nullable().optional(),
  description: text(200).optional(),
  notes: text(2000).optional(),
  attributes: z.array(z.object({ name: z.string().trim().min(1).max(60), value: text(200) })).max(80).optional()
    .refine(list => !list || new Set(list.map(a => a.name.trim().toLowerCase())).size === list.length, 'Each attribute name is used once.'),
  door: z.number().int().min(1).max(12).nullable().optional(),
  clientKey: z.string().max(80).nullable().optional(),
  version: z.number().int().optional()
})

const siteDay = (date: string) => {
  const start = DateTime.fromISO(date, { zone: env.siteTz })
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !start.isValid) throw new AppError(404, 'not-found', `No day ${date}.`)
  return { start: start.toUTC().toISO()!, end: start.plus({ days: 1 }).toUTC().toISO()! }
}
const LIST = `b.id, b.ref, b.carrier_id, c.name AS carrier_name, b.direction, b.load_type, b.status, b.door, b.start_at, b.end_at, b.pallets, b.weight_kg, b.container_no, b.plate, b.po, b.description, b.arrived_at, b.at_door_at, b.completed_at, b.version, b.updated_at`

// ---- session, settings, carriers -------------------------------------------------------------------------
async function unreadCounts(user: SessionUser) {
  const scope = user.role === 'carrier' ? 'AND b.carrier_id = $2' : ''
  const params: unknown[] = user.role === 'carrier' ? [user.id, user.carrierId] : [user.id]
  const messages = await one(`SELECT count(*)::int AS n FROM messages m JOIN bookings b ON b.id = m.booking_id LEFT JOIN conversation_reads r ON r.booking_id = m.booking_id AND r.user_id = $1
    WHERE m.id > coalesce(r.last_read_id, 0) AND m.kind = 'message' AND m.author_id IS DISTINCT FROM $1 AND m.created_at > now() - interval '45 days' ${scope}`, params)
  const notifications = await one(`SELECT count(*)::int AS n FROM notifications WHERE user_id = $1 AND read_at IS NULL`, [user.id])
  return { messages: messages!.n as number, notifications: notifications!.n as number }
}

api.get('/me', async c => {
  const user = c.get('user')
  const settings = await one(`INSERT INTO user_settings (user_id) VALUES ($1) ON CONFLICT (user_id) DO UPDATE SET user_id = EXCLUDED.user_id RETURNING locale, hour12, scheme, emails`, [user.id])
  const carrier = user.carrierId ? await one(`SELECT name FROM carriers WHERE id = $1`, [user.carrierId]) : null
  return c.json({ user: { ...user, carrierName: carrier?.name ?? null }, settings, unread: await unreadCounts(user), siteTz: env.siteTz, sessionId: c.get('sessionId') })
})

api.get('/unread', async c => c.json(await unreadCounts(c.get('user'))))

api.put('/settings', valid('json', z.object({
  locale: z.enum(['en-GB', 'en-US', 'nl-NL', 'de-DE', 'pl-PL', 'tr-TR', 'fr-FR']),
  hour12: z.boolean(),
  scheme: z.enum(['system', 'light', 'dark']),
  emails: z.object({ requested: z.boolean(), confirmed: z.boolean(), declined: z.boolean(), moved: z.boolean() })
})), async c => {
  const s = c.req.valid('json')
  const row = await one(`INSERT INTO user_settings (user_id, locale, hour12, scheme, emails) VALUES ($1,$2,$3,$4,$5)
    ON CONFLICT (user_id) DO UPDATE SET locale = EXCLUDED.locale, hour12 = EXCLUDED.hour12, scheme = EXCLUDED.scheme, emails = EXCLUDED.emails RETURNING locale, hour12, scheme, emails`,
    [c.get('user').id, s.locale, s.hour12, s.scheme, JSON.stringify(s.emails)])
  return c.json(row)
})

api.get('/carriers', async c => {
  const user = c.get('user')
  if (user.role === 'carrier') return c.json(await q(`SELECT id, name, city FROM carriers WHERE id = $1`, [user.carrierId]))
  if (c.req.query('all')) return c.json(await q(`SELECT id, name, city, name_key AS key FROM carriers ORDER BY name_key, id`))
  const term = (c.req.query('q') ?? '').trim()
  const ids = (c.req.query('ids') ?? '').split(',').map(Number).filter(Boolean)
  if (ids.length) return c.json(await q(`SELECT id, name, city FROM carriers WHERE id = ANY($1)`, [ids]))
  return c.json(await q(`SELECT id, name, city FROM carriers WHERE name_key LIKE '%' || search_key($1) || '%' ORDER BY (name_key LIKE search_key($1) || '%') DESC, name_key, id LIMIT 30`, [term]))
})

// ---- bookings --------------------------------------------------------------------------------------------
const listQuery = z.object({
  q: z.string().max(100).optional(), status: z.string().optional(), direction: z.string().optional(), loadType: z.string().optional(), door: z.string().optional(),
  carrierId: z.string().optional(), from: z.string().optional(), to: z.string().optional(), sort: z.enum(['start', 'carrier', 'status']).optional(), dir: z.enum(['asc', 'desc']).optional(),
  page: z.coerce.number().int().min(1).optional(), pageSize: z.coerce.number().int().min(5).max(100).optional(), stage: z.string().optional()
})

api.get('/bookings', valid('query', listQuery), async c => {
  const user = c.get('user'), f = c.req.valid('query')
  const where: string[] = [], params: unknown[] = []
  const add = (sql: string, value: unknown) => { params.push(value); where.push(sql.replace('?', `$${params.length}`)) }
  if (user.role === 'carrier') add('b.carrier_id = ?', user.carrierId)
  if (f.q?.trim()) { params.push(f.q.trim()); where.push(`(b.search LIKE '%' || search_key($${params.length}) || '%' OR c.name_key LIKE '%' || search_key($${params.length}) || '%')`) }
  if (f.status) add('b.status = ANY(?)', f.status.split(','))
  if (f.direction) add('b.direction = ?', f.direction)
  if (f.loadType) add('b.load_type = ?', f.loadType)
  if (f.door === 'none') where.push('b.door IS NULL')
  else if (f.door && /^\d+$/.test(f.door)) add('b.door = ?', Number(f.door))
  if (f.carrierId && /^\d+$/.test(f.carrierId) && user.role === 'scheduler') add('b.carrier_id = ?', Number(f.carrierId))
  if (f.from && /^\d{4}-\d{2}-\d{2}$/.test(f.from)) add('b.start_at >= ?', siteDay(f.from).start)
  if (f.to && /^\d{4}-\d{2}-\d{2}$/.test(f.to)) add('b.start_at < ?', siteDay(f.to).end)
  if (f.stage === 'late') where.push(`b.status = 'confirmed' AND b.start_at < now() - interval '15 minutes'`)
  const dir = f.dir === 'desc' ? 'DESC' : 'ASC'
  const order = f.sort === 'carrier' ? `c.name_key ${dir}, b.start_at, b.id` : f.sort === 'status' ? `b.status ${dir}, b.start_at, b.id` : `b.start_at ${dir}, b.id ${dir}`
  const pageSize = f.pageSize ?? 25
  const cond = where.length ? `WHERE ${where.join(' AND ')}` : ''
  const total = (await one(`SELECT count(*)::int AS n FROM bookings b JOIN carriers c ON c.id = b.carrier_id ${cond}`, params))!.n as number
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const page = Math.min(f.page ?? 1, pages)
  const rows = await q(`SELECT ${LIST} FROM bookings b JOIN carriers c ON c.id = b.carrier_id ${cond} ORDER BY ${order} LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}`, params)
  return c.json({ rows: rows.map(toApi), total, page, pageSize, pages })
})

api.post('/bookings', valid('json', bookingSchema), async c => c.json(await createBooking(c.get('user'), c.req.valid('json')), 201))
api.get('/bookings/:id', async c => c.json(await getBooking(c.get('user'), idOf(c.req.param('id')))))
api.put('/bookings/:id', valid('json', bookingSchema), async c => c.json(await updateBooking(c.get('user'), idOf(c.req.param('id')), c.req.valid('json'))))

api.get('/bookings/:id/history', async c => {
  const row = await loadBooking(idOf(c.req.param('id')), pool)
  assertCanSee(c.get('user'), row)
  const rows = await q(`SELECT id, actor_name, kind, summary, old_value, new_value, created_at FROM booking_history WHERE booking_id = $1 ORDER BY created_at DESC, id DESC LIMIT 300`, [row.id])
  return c.json(rows.map(toApi))
})

api.get('/bookings/:id/free-doors', async c => {
  assertScheduler(c.get('user'))
  const startAt = c.req.query('startAt'), endAt = c.req.query('endAt')
  if (!startAt || !endAt) throw new AppError(422, 'validation', 'Give a window.')
  return c.json({ doors: await freeDoors(idOf(c.req.param('id')), startAt, endAt) })
})

const actionSchema = z.object({ door: z.number().int().min(1).max(12).nullable().optional(), startAt: iso.optional(), endAt: iso.optional(), reason: z.string().max(1000).optional(), force: z.boolean().optional() })
api.post('/bookings/:id/:action{confirm|decline|cancel|move|arrive|to-door|complete|no-show}', valid('json', actionSchema), async c => {
  const user = c.get('user'), action = c.req.param('action')
  if (action !== 'cancel') assertScheduler(user)
  return c.json(await act(user, idOf(c.req.param('id')), action, c.req.valid('json')))
})

api.post('/bookings/:id/checklist', valid('json', z.object({ add: z.string().max(300).optional(), itemId: z.number().int().optional(), label: z.string().max(300).optional(), done: z.boolean().optional(), remove: z.boolean().optional() })), async c =>
  c.json(await checklistChange(c.get('user'), idOf(c.req.param('id')), c.req.valid('json'))))

// ---- planner, day sheet, overview -----------------------------------------------------------------------
api.get('/planner', async c => {
  assertScheduler(c.get('user'))
  const door = c.req.query('door') ?? '1'
  const week = siteDay(c.req.query('week') ?? '')
  const end = DateTime.fromISO(week.start).plus({ days: 7 }).toISO()!
  const rows = door === 'unassigned'
    ? await q(`SELECT ${LIST} FROM bookings b JOIN carriers c ON c.id = b.carrier_id WHERE b.door IS NULL AND b.status = 'requested' AND b.start_at < $2 AND b.end_at > $1 ORDER BY b.start_at, b.id`, [week.start, end])
    : await q(`SELECT ${LIST} FROM bookings b JOIN carriers c ON c.id = b.carrier_id WHERE b.door = $3 AND b.status IN ('confirmed','arrived','at-door','completed') AND b.start_at < $2 AND b.end_at > $1 ORDER BY b.start_at, b.id`, [week.start, end, idOf(door)])
  return c.json({ rows: rows.map(toApi) })
})

async function dayRows(date: string) {
  const day = siteDay(date)
  const today = DateTime.now().setZone(env.siteTz).toISODate() === date
  const rows = await q(`SELECT ${LIST} FROM bookings b JOIN carriers c ON c.id = b.carrier_id
    WHERE (b.start_at >= $1 AND b.start_at < $2 AND b.status IN ('confirmed','arrived','at-door','completed','no-show')) ${today ? `OR b.status IN ('arrived','at-door')` : ''}
    ORDER BY b.start_at, b.id`, [day.start, day.end])
  const now = Date.now()
  return rows.map(row => {
    const base = Math.max(new Date(row.start_at).getTime(), new Date(row.arrived_at ?? row.start_at).getTime())
    const onSite = row.status === 'arrived' || row.status === 'at-door'
    const minutesLate = row.status === 'confirmed' ? Math.floor((now - new Date(row.start_at).getTime()) / 60000) : 0
    return { ...toApi<any>(row), stage: row.status === 'confirmed' ? 'due' : row.status === 'arrived' ? 'yard' : row.status === 'at-door' ? 'door' : 'done', freeUntil: onSite ? new Date(base + FREE_MINUTES * 60000).toISOString() : null, minutesLate: minutesLate > 15 ? minutesLate : 0 }
  })
}

api.get('/day/:date', async c => {
  assertScheduler(c.get('user'))
  return c.json({ rows: await dayRows(c.req.param('date')), now: new Date().toISOString() })
})

api.get('/overview', async c => {
  const user = c.get('user')
  if (user.role === 'carrier') {
    const next = await q(`SELECT ${LIST} FROM bookings b JOIN carriers c ON c.id = b.carrier_id WHERE b.carrier_id = $1 AND (b.status IN ('arrived','at-door') OR (b.status = 'confirmed' AND b.end_at > now())) ORDER BY b.start_at LIMIT 12`, [user.carrierId])
    const waiting = await q(`SELECT ${LIST} FROM bookings b JOIN carriers c ON c.id = b.carrier_id WHERE b.carrier_id = $1 AND b.status = 'requested' ORDER BY b.start_at LIMIT 20`, [user.carrierId])
    const total = (await one(`SELECT count(*)::int AS n FROM bookings WHERE carrier_id = $1`, [user.carrierId]))!.n
    const detention = (await one(`SELECT coalesce(sum(amount),0) AS total FROM charges WHERE carrier_id = $1 AND settled_at IS NULL`, [user.carrierId]))!.total
    return c.json({ role: 'carrier', next: next.map(toApi), waiting: waiting.map(toApi), totalBookings: total, detention })
  }
  const today = DateTime.now().setZone(env.siteTz).toISODate()!
  const rows = await dayRows(today)
  const counts = { due: rows.filter(r => r.stage === 'due').length, yard: rows.filter(r => r.stage === 'yard').length, door: rows.filter(r => r.stage === 'door').length, late: rows.filter(r => r.minutesLate > 0).length }
  const upcoming = await q(`SELECT DISTINCT ON (b.door) ${LIST} FROM bookings b JOIN carriers c ON c.id = b.carrier_id WHERE b.status = 'confirmed' AND b.door IS NOT NULL AND b.end_at > now() ORDER BY b.door, b.start_at`)
  const doors = Array.from({ length: 12 }, (_, i) => {
    const door = i + 1
    const occupied = rows.find(r => r.door === door && r.status === 'at-door')
    const next = upcoming.find(r => r.door === door)
    return { door, cold: door <= 4, state: occupied ? 'occupied' : next ? 'next' : 'free', booking: occupied ?? (next ? toApi(next) : null) }
  })
  const requests = (await one(`SELECT count(*)::int AS n FROM bookings WHERE status = 'requested'`))!.n
  const oldest = await q(`SELECT ${LIST} FROM bookings b JOIN carriers c ON c.id = b.carrier_id WHERE b.status = 'requested' ORDER BY b.start_at LIMIT 6`)
  const detention = await one(`SELECT coalesce(sum(amount),0) AS total, count(*)::int AS n FROM charges WHERE settled_at IS NULL`)
  return c.json({ role: 'scheduler', date: today, counts, doors, requests, oldestRequests: oldest.map(toApi), detention: detention!.total, detentionCount: detention!.n })
})

// ---- conversations ---------------------------------------------------------------------------------------
api.get('/conversations', async c => {
  const user = c.get('user')
  const limit = Math.min(Number(c.req.query('limit') ?? 40), 100)
  const scope = user.role === 'carrier' ? 'b.carrier_id = $2' : 'b.message_count > 0'
  const params: unknown[] = user.role === 'carrier' ? [user.id, user.carrierId] : [user.id]
  const rows = await q(`SELECT ${LIST}, b.last_message, b.message_count, coalesce(b.last_message_at, b.created_at) AS activity_at,
      (SELECT count(*)::int FROM messages m WHERE m.booking_id = b.id AND m.kind = 'message' AND m.author_id IS DISTINCT FROM $1 AND m.id > coalesce(r.last_read_id, 0)) AS unread
    FROM bookings b JOIN carriers c ON c.id = b.carrier_id LEFT JOIN conversation_reads r ON r.booking_id = b.id AND r.user_id = $1
    WHERE ${scope} ORDER BY coalesce(b.last_message_at, b.created_at) DESC, b.id DESC LIMIT ${limit}`, params)
  return c.json({ rows: rows.map(toApi) })
})

api.get('/conversations/:id', async c => {
  const user = c.get('user')
  const row = await loadBooking(idOf(c.req.param('id')), pool)
  assertCanSee(user, row)
  const before = Number(c.req.query('before') ?? 0)
  const limit = 40
  const messages = await q(`SELECT m.id, m.kind, m.author_id, m.author_name, m.author_side, m.body, m.created_at, m.client_id FROM messages m WHERE m.booking_id = $1 ${before ? 'AND m.id < $3' : ''} ORDER BY m.id DESC LIMIT $2`, before ? [row.id, limit + 1, before] : [row.id, limit + 1])
  const hasMore = messages.length > limit
  return c.json({ booking: toApi(row), messages: messages.slice(0, limit).reverse().map(toApi), hasMore })
})

api.post('/conversations/:id/messages', valid('json', z.object({ body: z.string().max(4000), clientId: z.string().max(80).nullable().optional() })), async c => {
  const { body, clientId } = c.req.valid('json')
  if (!body.trim()) throw new AppError(422, 'validation', 'Write a message first.')
  return c.json(await postMessage(c.get('user'), idOf(c.req.param('id')), body, clientId ?? null), 201)
})

api.post('/conversations/:id/read', async c => {
  const user = c.get('user')
  const row = await loadBooking(idOf(c.req.param('id')), pool)
  assertCanSee(user, row)
  await q(`INSERT INTO conversation_reads (user_id, booking_id, last_read_id) VALUES ($1,$2,(SELECT coalesce(max(id),0) FROM messages WHERE booking_id = $2))
    ON CONFLICT (user_id, booking_id) DO UPDATE SET last_read_id = EXCLUDED.last_read_id`, [user.id, row.id])
  await q(`UPDATE notifications SET read_at = now() WHERE user_id = $1 AND booking_id = $2 AND kind = 'message' AND read_at IS NULL`, [user.id, row.id])
  publish({ type: 'read', bookingId: row.id, userId: user.id, carrierId: row.carrier_id })
  return c.json(await unreadCounts(user))
})

// ---- detention -------------------------------------------------------------------------------------------
api.get('/detention', async c => {
  const user = c.get('user')
  const rows = await q(`SELECT ch.id, ch.booking_id, ch.booking_ref, ch.carrier_id, c.name AS carrier, ch.raised_at, ch.hours_over, ch.amount, ch.note
    FROM charges ch JOIN carriers c ON c.id = ch.carrier_id WHERE ch.settled_at IS NULL ${user.role === 'carrier' ? 'AND ch.carrier_id = $1' : ''} ORDER BY ch.raised_at DESC, ch.id`, user.role === 'carrier' ? [user.carrierId] : [])
  return c.json({ rows: rows.map(toApi), asOf: DateTime.now().setZone(env.siteTz).toISODate(), ratePerHour: 60, freeMinutes: FREE_MINUTES })
})

const ids = z.object({ ids: z.array(z.number().int()).min(1).max(500) })
api.post('/detention/settle', valid('json', ids), async c => {
  const user = c.get('user')
  assertScheduler(user)
  const rows = await q(`UPDATE charges SET settled_at = now(), settled_by = $2 WHERE id = ANY($1) AND settled_at IS NULL RETURNING id, booking_id, booking_ref, amount`, [c.req.valid('json').ids, user.name])
  for (const row of rows) if (row.booking_id) await q(`INSERT INTO booking_history (booking_id, actor_id, actor_name, kind, summary, old_value, new_value) VALUES ($1,$2,$3,'settled','Detention charge settled','Outstanding',$4)`, [row.booking_id, user.id, user.name, `€ ${Number(row.amount).toFixed(2)} settled`])
  publish({ type: 'charges', carrierId: null })
  return c.json({ settled: rows.map(r => r.id) })
})
api.post('/detention/unsettle', valid('json', ids), async c => {
  const user = c.get('user')
  assertScheduler(user)
  const rows = await q(`UPDATE charges SET settled_at = NULL, settled_by = NULL WHERE id = ANY($1) AND settled_at IS NOT NULL RETURNING id, booking_id`, [c.req.valid('json').ids])
  for (const row of rows) if (row.booking_id) await q(`INSERT INTO booking_history (booking_id, actor_id, actor_name, kind, summary, old_value, new_value) VALUES ($1,$2,$3,'settled','Settlement undone','Settled','Outstanding')`, [row.booking_id, user.id, user.name])
  publish({ type: 'charges', carrierId: null })
  return c.json({ restored: rows.map(r => r.id) })
})

// ---- turnaround ------------------------------------------------------------------------------------------
const quantile = (sorted: number[], p: number) => {
  const pos = (sorted.length - 1) * p, lo = Math.floor(pos), hi = Math.ceil(pos)
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo)
}
function summarize(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b)
  const q1 = quantile(sorted, 0.25), median = quantile(sorted, 0.5), q3 = quantile(sorted, 0.75), iqr = q3 - q1
  const inside = sorted.filter(v => v >= q1 - 1.5 * iqr && v <= q3 + 1.5 * iqr)
  return { count: sorted.length, min: inside[0] ?? sorted[0], q1, median, q3, max: inside.at(-1) ?? sorted.at(-1)!, outliers: sorted.filter(v => v < q1 - 1.5 * iqr || v > q3 + 1.5 * iqr) }
}

api.get('/turnaround', valid('query', z.object({ from: z.string(), to: z.string(), group: z.enum(['door', 'carrier', 'weekday']).optional() })), async c => {
  assertScheduler(c.get('user'))
  const { from, to, group = 'door' } = c.req.valid('query')
  const start = siteDay(from).start, end = siteDay(to).end
  const load = (a: string, b: string) => q(`SELECT b.id, b.ref, b.door, b.carrier_id, c.name AS carrier, b.arrived_at, b.completed_at, round(extract(epoch FROM (b.completed_at - b.arrived_at)) / 60)::int AS minutes
    FROM bookings b JOIN carriers c ON c.id = b.carrier_id WHERE b.status = 'completed' AND b.arrived_at IS NOT NULL AND b.completed_at >= $1 AND b.completed_at < $2`, [a, b])
  const rows = await load(start, end)
  const span = new Date(end).getTime() - new Date(start).getTime()
  const previous = await load(new Date(new Date(start).getTime() - span).toISOString(), start)
  const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
  const keyOf = (r: any) => group === 'door' ? String(r.door ?? 0) : group === 'carrier' ? String(r.carrier_id) : String(DateTime.fromJSDate(new Date(r.completed_at)).setZone(env.siteTz).weekday)
  const labelOf = (r: any) => group === 'door' ? (r.door ? `Door ${r.door}` : 'No door') : group === 'carrier' ? r.carrier : weekdays[Number(keyOf(r)) - 1]
  const buckets = new Map<string, { key: string; label: string; values: number[]; worst: { ref: string; id: number; minutes: number } }>()
  for (const r of rows) {
    const key = keyOf(r)
    const bucket = buckets.get(key) ?? { key, label: labelOf(r), values: [] as number[], worst: { ref: r.ref, id: r.id, minutes: r.minutes } }
    bucket.values.push(r.minutes)
    if (r.minutes > bucket.worst.minutes) bucket.worst = { ref: r.ref, id: r.id, minutes: r.minutes }
    buckets.set(key, bucket)
  }
  let groups = [...buckets.values()].map(b => ({ key: b.key, label: b.label, worst: b.worst, ...summarize(b.values) }))
  groups = group === 'carrier' ? groups.sort((a, b) => b.count - a.count).slice(0, 10) : groups.sort((a, b) => Number(a.key) - Number(b.key))
  const punctual = await one(`SELECT count(*) FILTER (WHERE arrived_at IS NOT NULL AND arrived_at <= start_at + interval '15 minutes')::int AS on_time,
      count(*) FILTER (WHERE arrived_at > start_at + interval '15 minutes')::int AS late, count(*) FILTER (WHERE status = 'no-show')::int AS no_show
    FROM bookings WHERE start_at >= $1 AND start_at < $2 AND status IN ('completed','arrived','at-door','no-show')`, [start, end])
  const all = rows.map(r => r.minutes), prev = previous.map(r => r.minutes)
  return c.json({ group, groups, total: rows.length, median: all.length ? summarize(all).median : null, previousMedian: prev.length ? summarize(prev).median : null, punctuality: toApi(punctual!) })
})

// ---- notifications ---------------------------------------------------------------------------------------
api.get('/notifications', async c => {
  const rows = await q(`SELECT id, booking_id, kind, title, body, href, actor_name, read_at, created_at FROM notifications WHERE user_id = $1 ORDER BY created_at DESC, id DESC LIMIT 150`, [c.get('user').id])
  return c.json({ rows: rows.map(toApi) })
})
api.post('/notifications/read', valid('json', z.object({ ids: z.array(z.number().int()).max(500), read: z.boolean() })), async c => {
  const { ids, read } = c.req.valid('json'), user = c.get('user')
  await q(`UPDATE notifications SET read_at = ${read ? 'coalesce(read_at, now())' : 'NULL'} WHERE user_id = $1 AND id = ANY($2)`, [user.id, ids])
  return c.json(await unreadCounts(user))
})

// ---- live stream -----------------------------------------------------------------------------------------
api.get('/stream', c => {
  const user = c.get('user')
  return streamSSE(c, async stream => {
    let open = true
    const queue: string[] = []
    let wake: (() => void) | null = null
    const off = subscribe(event => { if (liveVisible(user, event)) { queue.push(JSON.stringify(event)); wake?.() } })
    stream.onAbort(() => { open = false; off(); wake?.() })
    await stream.writeSSE({ event: 'ready', data: '{}' })
    while (open) {
      while (queue.length) await stream.writeSSE({ event: 'live', data: queue.shift()! })
      const pinged = await new Promise<boolean>(resolve => {
        const timer = setTimeout(() => resolve(true), 15000)
        wake = () => { clearTimeout(timer); resolve(false) }
      })
      wake = null
      if (pinged && open) await stream.writeSSE({ event: 'ping', data: '{}' })
    }
    off()
  })
})
