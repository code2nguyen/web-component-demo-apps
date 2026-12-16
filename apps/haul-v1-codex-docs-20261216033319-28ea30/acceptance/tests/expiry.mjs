import { request, expect } from '@playwright/test'
import { createRequire } from 'node:module'
const local = createRequire(process.env.CLEAN_ROOT + '/web/package.json')
const { Client } = local('pg')
const db = new Client({
  connectionString: 'postgres://postgres:haul@127.0.0.1:55439/postgres',
})
await db.connect()
const baseURL = 'http://127.0.0.1:4173'
const ctx = await request.newContext({
  baseURL,
  extraHTTPHeaders: { origin: baseURL },
})
const email = 'expiry' + Date.now() + '@example.test'
const registered = await ctx.post('/api/auth/sign-up/email', {
  data: { email, password: process.env.ACCEPTANCE_PASSWORD, name: 'Expiry' },
})
expect(registered.status()).toBe(200)
console.log('Viewer before expiry', (await ctx.get('/api/me')).status())
const { rowCount } = await db.query(
  'update session set "expiresAt"=now()-interval \'1 minute\' where "userId"=(select id from "user" where email=$1)',
  [email],
)
expect(rowCount).toBe(1)
console.log('Expired only new local viewer session')
const code = (
  await ctx.post('/api/account', { data: { theme: 'dark', portrait: '' } })
).status()
console.log('Account save result', code)
expect(code).toBe(401)
console.log(
  (
    await db.query(
      "select count(*)::int as records, count(distinct destination)::int as destinations,min(weight),max(weight),count(*) filter (where pickup='2024-02-29') as leap_days from loads",
    )
  ).rows,
)
console.log(
  (
    await db.query(
      'select id,consignee,weight,destination from loads where id<=6 order by id',
    )
  ).rows,
)
console.log(
  (
    await db.query(
      "select key,value from settings where key in ('sheet','shifts')",
    )
  ).rows.map((r) => [r.key, JSON.stringify(r.value).slice(0, 650)]),
)
console.log(
  (
    await db.query(
      'select cardinality(likes) as likes from messages order by created desc limit 1',
    )
  ).rows,
)
console.log('Cloud-independent database readback')
for (const sql of [
  "select count(*) as delays from loads where state='open' and pickup<current_date",
  "select count(*) as duplicate_destination_count from loads where destination='Depot 2'",
  "select id, actor, after->>'destination' as depot, after->>'note' as note from history order by id desc limit 10",
  "select count(*) as profile_photos from settings where key like 'account%' and length(value->>'portrait')>10",
  "select value from settings where key='config' or key like 'duties%'",
  'select id, cardinality(likes) as likes from messages order by created desc limit 4',
])
  console.log(sql, JSON.stringify((await db.query(sql)).rows))
await db.end()
await ctx.dispose()
