import { pool, auth, fold } from '#lib/server/db.mjs'
import { json, error } from '@sveltejs/kit'
import { z } from 'zod'
const fields = 'r.*,m.label'
const join = 'repairs r join models m on m.code=r.model'
const edit = z
  .object({
    model: z.string().regex(/^M\d{3}$/),
    due: z.iso.date().refine((d) => d > '0000-12-31'),
    estimate: z
      .union([z.number(), z.string()])
      .transform(String)
      .pipe(
        z
          .string()
          .regex(/^\d+(\.\d{1,2})?$/)
          .refine((x) => Number(x) <= 9999999.99),
      ),
    ready: z.boolean(),
    notes: z.string().max(500),
  })
  .strict()
  .refine((x) => !x.ready || x.notes.trim().length > 0)
async function staff(headers) {
  const session = await auth.api.getSession({ headers })
  if (!session) error(401, 'Sign in')
  const { name, email } = session.user
  if (!['lead@example.test', 'mechanic@example.test'].includes(email)) error(403, 'Staff only')
  return { role: email.split('@')[0], email, name }
}
async function ticket(id) {
  const result = await pool.query('select ' + fields + ' from ' + join + ' where id=$1', [id])
  return result.rows[0] ?? error(404, 'Unknown ticket')
}
export async function GET({ params: { path }, url, request }) {
  if (path === 'health') {
    await pool.query('select 1')
    return json({ database: 'ok' })
  }
  if (path === 'me' && !request.headers.has('cookie')) return json(null)
  const user = await staff(request.headers)
  if (path === 'me') return json(user)
  const p = url.searchParams,
    q = p.get('q')?.trim() || ''
  if (path === 'models')
    return json(
      (
        await pool.query(
          'select * from models where strpos(lower(label),lower($1))>0 order by code limit 25',
          [q],
        )
      ).rows,
    )
  if (/^tickets\/\d{1,8}$/.test(path)) return json(await ticket(Number(path.split('/')[1])))
  if (path !== 'tickets') error(404)
  const where = " where ($1='' or strpos(search,$1)>0 or id::text=$1) and ($2='' or status=$2)"
  const values = [fold(q.replace(/^#/, '')), p.get('status') || '']
  const count = Number((await pool.query('select count(*) from repairs' + where, values)).rows[0].count)
  const page = Math.min(Math.max(1, Math.trunc(Number(p.get('page'))) || 1), Math.ceil(count / 20) || 1)
  const order = p.get('sort') === 'desc' ? 'desc' : 'asc'
  const { rows } = await pool.query(
    'select ' + fields + ' from ' + join + where + ' order by due ' + order + ',id limit 20 offset $3',
    [...values, (page - 1) * 20],
  )
  return json({ rows, count, page })
}
export async function POST({ request, params: { path }, getClientAddress, url }) {
  if (request.headers.get('origin') !== url.origin) error(403, 'Origin required')
  if (['auth/sign-in/email', 'auth/sign-out'].includes(path)) {
    const headers = new Headers(request.headers)
    headers.set('x-forwarded-for', getClientAddress())
    return auth.handler(new Request(request, { headers }))
  }
  const user = await staff(request.headers)
  const match = path.match(/^tickets\/(\d{1,8})\/(flag|approve|edit)$/)
  if (!match) error(404)
  const [, id, action] = match
  if ((action === 'approve' && user.role !== 'lead') || (action === 'edit' && user.role !== 'mechanic'))
    error(403, 'Wrong role')
  const body = await request.json().catch(() => error(400, 'Invalid JSON'))
  let result
  if (action === 'flag') {
    if (typeof body?.flagged !== 'boolean') error(422)
    result = await pool.query("update repairs set flagged=$2 where id=$1 and status!='Approved'", [
      id,
      body.flagged,
    ])
  } else if (action === 'approve') {
    result = await pool.query("update repairs set status='Approved' where id=$1 and status='Ready'", [
      id,
    ])
  } else {
    const valid = edit.safeParse(body)
    if (!valid.success) error(422, 'Invalid fields')
    const { model, due, estimate, notes, ready } = valid.data
    result = await pool.query(
      "update repairs set model=$2,due=$3,estimate=$4,notes=$5,status=$6 where id=$1 and status='Open' and exists(select from models where code=$2)",
      [id, model, due, estimate, notes, ready ? 'Ready' : 'Open'],
    )
  }
  if (!result.rowCount) error(409, 'Check ticket status and model')
  return json(await ticket(id))
}
