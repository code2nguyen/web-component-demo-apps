import { db, auth, origin, log } from '../../../../db.js'
import { json, error } from '@sveltejs/kit'
import { access, constants } from 'node:fs/promises'
import { z } from 'zod'
import { RateLimiterMemory } from 'rate-limiter-flexible'
const limit = new RateLimiterMemory({ points: 8, duration: 60 })
const id = z.number().int().positive()
const text = z.string().trim().min(1).max(500)
const schemas = {
  edit: z.object({
    id,
    version: id,
    destination: z.string().regex(/^Depot ([1-9]\d?|[12]\d\d|300)$/),
    note: z.string().max(800),
  }),
  flag: z.object({ ids: z.array(id).max(100), flagged: z.boolean() }),
  duties: z
    .array(
      z.object({
        id: text,
        label: text,
        done: z.boolean().optional(),
        note: z.string().optional(),
        archived: z.boolean().optional(),
        dropped: z.boolean().optional(),
      }),
    )
    .max(50),
  account: z.object({
    theme: z.enum(['system', 'light', 'dark']),
    portrait: z
      .string()
      .max(300000)
      .regex(/^(data:image\/png;base64,iVBOR[\w+/=]+)?$/),
  }),
  shifts: z
    .array(
      z
        .object({
          id: z.uuid(),
          title: text,
          date: z.iso.date(),
          start: z.iso.time(),
          end: z.union([z.iso.time(), z.literal('24:00')]),
        })
        .refine((v) => v.end > v.start),
    )
    .max(500),
  chat: z.object({ id: z.uuid(), body: text }),
  like: z.object({ id: z.uuid() }),
  sheet: z
    .array(
      z.array(z.union([z.string().max(200), z.number(), z.null()])).max(20),
    )
    .max(100),
  config: z.object({
    depot: text,
    site: z.string().regex(/^\d{4}$/),
    labels: z.record(text, z.string().max(200)),
  }),
}
async function route({ request, params, url, getClientAddress }) {
  const p = params.path,
    write = request.method === 'POST',
    headers = request.headers
  if (
    write &&
    (headers.get('origin') !== origin ||
      !headers.get('content-type')?.startsWith('application/json'))
  )
    error(403, 'Check request origin')
  if (p === 'health') {
    await db.raw('select 1')
    await access('.data', constants.W_OK)
    return json({ database: 'ok', outbox: 'ok' })
  }
  if (p.startsWith('auth/')) {
    if (p === 'auth/sign-in/email') {
      const { email } = await request.clone().json()
      const key = getClientAddress() + String(email).toLowerCase()
      try {
        await limit.consume(key)
      } catch {
        error(429, 'Try again in one minute')
      }
      const result = await auth.handler(request)
      if (result.ok) await limit.delete(key)
      return result
    }
    return auth.handler(request)
  }
  const session = await auth.api.getSession({ headers })
  if (!session && p === 'session' && !write) return json(null)
  if (!session) error(401, 'Sign in again')
  const { id: uid, email } = session.user
  const role = (await db('roles').where({ uid }).first())?.role || 'viewer'
  if (
    (p === 'config' && role !== 'admin') ||
    (write && role === 'viewer' && p !== 'account')
  )
    error(403, 'Permission denied')
  const key = ['duties', 'account'].includes(p) ? p + uid : p
  if (!write) {
    if (p === 'me' || p === 'session')
      return json({
        role,
        email,
        preferences: (
          await db('settings')
            .where({ key: 'account' + uid })
            .first()
        )?.value,
      })
    if (p === 'loads') {
      const q = url.searchParams
      const query = db('loads')
      if (q.get('state')) query.where({ state: q.get('state') })
      if (q.get('q'))
        query.whereRaw('strpos(search_name, ?) > 0', [
          q
            .get('q')
            .normalize('NFD')
            .replace(/\p{M}/gu, '')
            .toLowerCase()
            .slice(0, 200),
        ])
      const dir = q.get('sort') === 'desc' ? 'desc' : 'asc'
      const total = query.clone().count().first()
      if (q.get('sort')) query.orderBy('weight', dir)
      const [counts, rows] = await Promise.all([
        total,
        query
          .select(
            'id',
            'consignee',
            'state',
            'weight',
            'destination',
            'note',
            'pickup',
            'flagged',
            'version',
          )
          .orderBy('id', dir)
          .limit(q.has('list') ? 1000 : 10)
          .offset(Math.max(0, Number(q.get('offset')) || 0)),
      ])
      return json({ rows, total: Number(counts.count) })
    }
    if (p === 'chat')
      return json(
        (await db('messages').orderBy('created', 'desc').limit(30)).reverse(),
      )
    if (p === 'history')
      return json(await db('history').orderBy('id', 'desc').limit(20))
    if (p === 'insights')
      return json(
        (
          await db.raw(
            `select current_date-pickup as days,count(*)::int as count from loads where state='open' and pickup<current_date group by 1 order by 1`,
          )
        ).rows,
      )
    if (Object.hasOwn(schemas, p))
      return json((await db('settings').where({ key }).first())?.value ?? null)
    error(404)
  }
  if (!Object.hasOwn(schemas, p)) error(404)
  const parsed = schemas[p].safeParse(await request.json())
  if (!parsed.success) error(400, 'Check the required values')
  const v = parsed.data
  if (p === 'edit')
    await db.transaction(async (trx) => {
      const before = await trx('loads').where({ id: v.id }).forUpdate().first()
      if (before?.version !== v.version)
        error(409, 'This load changed. Reopen to review the latest version.')
      const [after] = await trx('loads')
        .where({ id: v.id })
        .update({ ...v, version: v.version + 1 })
        .returning('*')
      await trx('history').insert({ before, after, actor: email })
    })
  else if (p === 'flag')
    await db('loads').whereIn('id', v.ids).update({ flagged: v.flagged })
  else if (p === 'chat')
    await db('messages')
      .insert({ ...v, actor: email })
      .onConflict()
      .ignore()
  else if (p === 'like')
    await db('messages')
      .where({ id: v.id })
      .update({
        likes: db.raw('array_append(array_remove(likes,?::text),?::text)', [
          uid,
          uid,
        ]),
      })
  else
    await db('settings')
      .insert({ key, value: JSON.stringify(v) })
      .onConflict('key')
      .merge()
  log.info({ p, role }, 'Saved')
  return json({ ok: true })
}
export { route as GET, route as POST }
