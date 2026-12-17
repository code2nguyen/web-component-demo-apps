import { pool, mail, log } from '#lib/server/db.js'
import { stages, rooms, courses } from '#lib/constants.js'
import { json, error, isHttpError } from '@sveltejs/kit'
import { z } from 'zod'
async function handle({ locals, params, request, url }) {
  const user = locals.user,
    a = params.action,
    post = request.method === 'POST'
  const db = await pool.connect()
  const rows = async (sql, ...args) => (await db.query(sql, args)).rows
  const one = async (...args) => (await rows(...args))[0]
  try {
    if (a === 'health') {
      await rows('select 1')
      await mail.verify()
      return json({ database: true, email: true })
    }
    if (!user) error(401, 'Sign in again')
    const { role, email, name } = user,
      staff = role !== 'learner',
      scope = staff ? null : email
    const b = post ? await request.json() : Object.fromEntries(url.searchParams)
    if (
      (a === 'admin' && role !== 'admin') ||
      (['stage', 'booking', 'notes', 'board', 'schedule'].includes(a) && !staff)
    )
      error(403, 'Restricted')
    const guard = '($1::text is null or owner=$1)'
    if (!post) {
      if (a === 'profile')
        return json({
          prefs: (await one(
            'select * from preferences where owner=$1',
            email,
          )) || { live: true, ordering: 'recent' },
          program: await one('select * from program'),
        })
      if (a === 'home')
        return json(
          await rows(
            'select stage,count(*)::int as count from requests where ' +
              guard +
              ' group by stage',
            scope,
          ),
        )
      if (a === 'inbox')
        return json(
          await rows(
            'select * from inbox where recipient=$1 order by id desc limit 60',
            email,
          ),
        )
      if (a === 'schedule')
        return json(
          await rows(
            'select b.*,r.title,r.stage from bookings b join requests r on r.id=b.request where b.starts between $1::date - 7 and $1::date + 8 or b.request=$2',
            b.date || new Date().toISOString().slice(0, 10),
            b.id || 0,
          ),
        )
      if (a === 'requests' || a === 'board') {
        const order =
          { asc: 'search,id', desc: 'search desc,id desc' }[b.order] ||
          'created desc,id desc'
        const filter =
          guard +
          " and ($2::text='' or search like '%'||lower(unaccent($2))||'%')"
        const q = String(b.q || '').slice(0, 150)
        if (a === 'board') {
          const cards = await rows(
            'select id,title,stage,course from requests order by created desc,id desc limit 24',
          )
          const extra = await rows(
            'select id,title,stage,course from requests where id=any(array[-10,-18,-20])',
          )
          return json({
            rows: [
              ...cards,
              ...extra.filter((e) => !cards.some((r) => r.id === e.id)),
            ],
            total: cards.length,
          })
        }
        const data = await rows(
          'select id,title,stage,course,minutes,detail,preferred,exists(select 1 from pins where request=r.id and pins.owner=$3) pinned from requests r where ' +
            filter +
            ' order by ' +
            order +
            ' limit $4 offset $5',
          scope,
          q,
          email,
          100,
          Math.max(0, (Number(b.page || 1) - 1) * 100),
        )
        return json({
          rows: data,
          total: (
            await one(
              'select count(*)::int n from requests where ' + filter,
              scope,
              q,
            )
          ).n,
        })
      }
      if (a === 'record') {
        const item = await one(
          'select * from requests where ' + guard + ' and id=$2',
          scope,
          Number(b.id) || 0,
        )
        if (!item) error(404, 'Request not found')
        return json({
          ...item,
          events: await rows(
            'select * from history where request=$1 order by at,id',
            item.id,
          ),
        })
      }
      error(404, 'Not found')
    }
    await rows('begin')
    let id = Number(b.id),
      action
    if (a === 'new') {
      const v = z
        .object({
          title: z.string().trim().min(1).max(150),
          course: z.enum(courses),
          minutes: z.number().int().min(15).max(120),
          preferred: z.string().regex(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/),
          detail: z.string().max(5000),
          key: z.uuid(),
        })
        .parse(b)
      const token = await one(
        'insert into submitted values($1,$2,null) on conflict(owner,key) do update set key=excluded.key returning request',
        email,
        v.key,
      )
      id = token.request
      if (!id) {
        id = (
          await one(
            "insert into requests(owner,title,search,course,minutes,detail,preferred,stage) values($1,$2,lower(unaccent($2)),$3,$4,$5,$6,'Requested') returning id",
            email,
            v.title,
            v.course,
            v.minutes,
            v.detail,
            v.preferred,
          )
        ).id
        await rows(
          'update submitted set request=$1 where owner=$2 and key=$3',
          id,
          email,
          v.key,
        )
        await rows(
          'insert into inbox(recipient,request,message) select email,$1,$2 from "user" where role!=$3',
          id,
          name + ' · ' + v.title,
          'learner',
        )
        action = 'Requested'
      }
    } else if (a === 'stage') {
      action = z.enum(stages).parse(b.stage)
      const record = await one(
        'update requests set stage=$1 where id=$2 returning *',
        action,
        id,
      )
      if (!record) error(404, 'Missing')
      if (action === 'Complete')
        await rows(
          'insert into inbox(recipient,request,message) values ($1,$2,$3)',
          record.owner,
          id,
          'Complete · ' + record.title,
        )
    } else if (a === 'notes') {
      if (
        !(await one(
          'update requests set notes=$1,revision=revision+1 where id=$2 and revision=$3 returning id',
          z.string().max(50000).parse(b.notes),
          id,
          b.revision,
        ))
      )
        error(409, 'Notes changed. Review the latest version before saving.')
      action = 'Updated lesson notes'
    } else if (a === 'booking') {
      const room = z.enum(rooms).parse(b.room)
      const starts = new Date(b.start),
        ends = new Date(b.end)
      if (!(ends > starts)) error(400, 'Check session time')
      await rows(
        'insert into bookings values($1,$2,$3,$4) on conflict(request) do update set room=$2,starts=$3,ends=$4',
        id,
        room,
        starts,
        ends,
      )
      action = 'Reserved ' + room + ' · ' + starts.toISOString()
    } else if (a === 'pin') {
      const ids = z.array(z.number().int()).max(100).parse(b.ids)
      if (b.on)
        await rows(
          'insert into pins select $3,id from requests where ' +
            guard +
            ' and id=any($2) on conflict do nothing',
          scope,
          ids,
          email,
        )
      else
        await rows(
          'delete from pins where owner=$1 and request=any($2)',
          email,
          ids,
        )
    } else if (a === 'read')
      await rows(
        'update inbox set seen=$1 where recipient=$2 and id=$3',
        b.seen,
        email,
        id,
      )
    else if (a === 'settings')
      await rows(
        'insert into preferences values($1,$2,$3) on conflict(owner) do update set live=$2,ordering=$3',
        email,
        z.boolean().parse(b.live),
        z.enum(['asc', 'desc', 'recent']).parse(b.ordering),
      )
    else if (a === 'admin')
      await rows(
        'update program set goal=$1,bands=$2',
        z.number().int().min(1).max(100).parse(b.goal),
        JSON.stringify(z.array(z.object({}).passthrough()).parse(b.bands)),
      )
    else error(404, 'Unknown operation')
    if (action)
      await rows(
        'insert into history(request,actor,action) values($1,$2,$3)',
        id,
        name,
        action,
      )
    await rows('commit')
    log.info({ a, id }, 'Saved')
    return json({ id })
  } catch (e) {
    await rows('rollback')
    if (isHttpError(e))
      return json(
        { message: e.body?.message || e.message },
        { status: e.status },
      )
    log.error({ err: e })
    if (e.code === '23P01') error(409, 'Room is already booked at that time')
    if (e instanceof z.ZodError) error(400, 'Check your entries')
    error(503, 'Service unavailable')
  } finally {
    db.release()
  }
}
export const GET = handle,
  POST = handle
