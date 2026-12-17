import { json } from '@sveltejs/kit'
import { db } from '#lib/server/db.js'
import { presses } from '#lib/press.js'
import { z } from 'zod'
import { SignJWT, jwtVerify } from 'jose'
import bcrypt from 'bcryptjs'
import { RateLimiterMemory } from 'rate-limiter-flexible'
import pino from 'pino'
const log = pino(),
  limiter = new RateLimiterMemory({ points: 8, duration: 60 })
const secret = new TextEncoder().encode(
  process.env.SESSION_SECRET || 'local-only-foil-session-signing-key-2026',
)
const id = z.number().int().positive(),
  str = z.string().max(160)
const hold = z.object({
  key: z.uuid(),
  title: str.trim().min(1),
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
  sheets: id.max(1000000),
  defects: id.max(100),
  press: z.enum(presses.map((p) => p.label)),
  readings: z.array(z.object({ key: str, value: str })).max(50),
})
const mark = z.object({
  id: str,
  type: z.enum(['rect', 'arrow', 'line', 'ellipse', 'pen', 'text', 'number', 'blur', 'redact']),
  x: z.number(),
  y: z.number(),
  w: z.number(),
  h: z.number(),
  label: str.optional(),
  color: str,
  stroke: z.number(),
  points: z.array(z.tuple([z.number(), z.number()])).optional(),
  text: str.optional(),
  n: z.number().optional(),
})
const fail = (status, message) => json({ message }, { status })
async function endpoint({ request: r, url, params, cookies, getClientAddress }) {
  const a = params.action
  try {
    if (a === 'health') {
      await db.raw('select 1')
      return json({ database: 'ready' })
    }
    const post = r.method === 'POST'
    if (
      post &&
      (!r.headers.get('content-type')?.startsWith('application/json') ||
        (r.headers.get('origin') && r.headers.get('origin') !== url.origin))
    )
      return fail(403, 'Check the request origin.')
    const b = post ? await r.json() : Object.fromEntries(url.searchParams)
    if (a === 'login' && post) {
      const { email, password } = z.object({ email: z.email(), password: z.string().max(100) }).parse(b)
      const u = await db('people').where({ email }).first()
      const key = getClientAddress() + email
      try {
        await limiter.consume(key)
      } catch {
        return fail(429, 'Too many attempts. Try again in a minute.')
      }
      if (!u || !(await bcrypt.compare(password, u.hash))) return fail(401, 'Check your email and password.')
      await limiter.delete(key)
      const sid = crypto.randomUUID()
      await db('sessions').insert({ id: sid, email, expires: new Date(Date.now() + 28800000) })
      cookies.set(
        'foil',
        await new SignJWT({ sid }).setProtectedHeader({ alg: 'HS256' }).setExpirationTime('8h').sign(secret),
        {
          path: '/',
          httpOnly: true,
          sameSite: 'lax',
          secure: !['localhost', '127.0.0.1'].includes(url.hostname),
          maxAge: 28800,
        },
      )
      return json({ ok: true })
    }
    const token = await jwtVerify(cookies.get('foil') || '', secret, { algorithms: ['HS256'] }).catch(
      () => null,
    )
    const sid = token?.payload.sid
    const user =
      sid &&
      (await db('sessions')
        .join('people', 'people.email', 'sessions.email')
        .where({ id: sid })
        .where('expires', '>', new Date())
        .first('people.email', 'name', 'role', 'chart', 'severity'))
    if (!user) return fail(401, 'Session expired. Sign in again.')
    const { email, role, name } = user,
      lead = role === 'lead',
      forbidden = () => fail(403, 'This hold is outside your permissions.')
    if (post) {
      if (a === 'logout') {
        await db('sessions').where({ id: sid }).delete()
        cookies.delete('foil', { path: '/' })
        return json({ ok: true })
      }
      if (a === 'settings') {
        await db('people')
          .where({ email })
          .update(
            z
              .object({
                chart: z.boolean().optional(),
                severity: z.enum(['All', 'Info', 'Warning', 'Error']).optional(),
              })
              .parse(b),
          )
        return json({ ok: true })
      }
      if (a === 'read') {
        await db('events')
          .where({ recipient: email })
          .whereIn('id', z.array(id).parse(b.ids))
          .update({ read: z.boolean().parse(b.read) })
        return json({ ok: true })
      }
      if (a === 'create') {
        if (lead) return forbidden()
        const data = hold.parse(b)
        return await db.transaction(async (k) => {
          const [row] = await k('holds')
            .insert({ ...data, owner: email, readings: JSON.stringify(data.readings) })
            .onConflict('key')
            .ignore()
            .returning('id')
          if (row)
            await k('events').insert({
              actor: name,
              action: 'Opened',
              hold: row.id,
              recipient: 'jo@foil.test',
            })
          return json(row || (await k('holds').where({ key: data.key, owner: email }).first('id')) || {})
        })
      }
      if (a === 'marks' || a === 'decide') {
        if (lead !== (a === 'decide')) return forbidden()
        return await db.transaction(async (k) => {
          const h = await k('holds')
            .where({ id: id.parse(b.id) })
            .forUpdate()
            .first()
          if (!h || (!lead && h.owner !== email)) return forbidden()
          if (h.state !== 'Open') return fail(409, 'This hold is closed. Refresh for the decision.')
          const action = lead ? z.enum(['Released', 'Rejected']).parse(b.state) : 'Updated proof'
          await k('holds')
            .where({ id: h.id })
            .update(
              lead ? { state: action } : { marks: JSON.stringify(z.array(mark).max(100).parse(b.marks)) },
            )
          await k('events').insert({ hold: h.id, actor: name, action, recipient: lead ? h.owner : null })
          return json({ ok: true })
        })
      }
    } else {
      if (a === 'me') return json(user)
      if (a === 'inbox')
        return json(
          await db('events')
            .join('holds', 'hold', 'holds.id')
            .where({ recipient: email })
            .select('events.*', 'title')
            .orderBy('at', 'desc')
            .limit(100),
        )
      let q = db('holds')
      if (!lead) q.where({ owner: email })
      if (a === 'holds') {
        if (b.q) q.whereRaw('strpos(lower(unaccent(title)), lower(unaccent(?))) > 0', [str.parse(b.q)])
        if (b.press) q.where({ press: str.parse(b.press) })
        const offset = (id.parse(Number(b.page || 1)) - 1) * 10
        const [{ count }, rows] = await Promise.all([
          q.clone().count().first(),
          q
            .select('id', 'title', 'press', 'month', 'sheets', 'defects', 'state', 'created')
            .orderBy('created', 'desc')
            .orderBy('id', 'desc')
            .limit(10)
            .offset(offset),
        ])
        return json({ count: +count, rows })
      }
      if (a === 'detail') {
        if (b.id) q.where({ id: id.parse(+b.id) })
        let h = await q.orderBy('created', 'desc').first()
        if (!h && b.id)
          return (await db('holds').where({ id: b.id }).first()) ? forbidden() : fail(404, 'Hold not found.')
        return json(
          h ? { ...h, history: await db('events').where({ hold: h.id }).orderBy('at', 'desc') } : null,
        )
      }
    }
    return fail(404, 'Route not found.')
  } catch (err) {
    if (err instanceof z.ZodError || err instanceof SyntaxError)
      return fail(400, 'Check all fields and limits.')
    log.error({ err, a })
    return fail(503, 'Press desk offline. Try again.')
  }
}
export const GET = endpoint,
  POST = endpoint
