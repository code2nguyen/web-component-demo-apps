import { pool, auth, options } from './src/lib/server/db.js'
import { getMigrations } from 'better-auth/db/migration'
import { runner } from 'node-pg-migrate'
import { faker } from '@faker-js/faker'
import { courses } from './src/lib/constants.js'
import { fileURLToPath } from 'node:url'
await (await getMigrations(options)).runMigrations()
await runner({
  databaseUrl: pool.options.connectionString,
  dir: fileURLToPath(new URL('./migrations', import.meta.url)),
  direction: 'up',
  migrationsTable: 'migrations',
})
const query = (sql, args) => pool.query(sql, args)
for (const [name, role] of [
  ['Iris Chen', 'learner'],
  ['Luca Marin', 'learner'],
  ['Noor Ali', 'tutor'],
  ['Ana Costa', 'admin'],
]) {
  const email = name.split(' ')[0].toLowerCase() + '@cedar.test'
  if (
    !(await query('select id from "user" where email=$1', [email])).rowCount
  ) {
    await auth.api.signUpEmail({
      body: { email, password: 'StudyCedar!42', name },
    })
    await query('update "user" set role=$1 where email=$2', [role, email])
  }
}
const n = Number(process.argv[2] || 5000)
const start = Number(
  (await query('select count(*) as n from requests where id<0')).rows[0].n,
)
if (start < n) {
  faker.seed(341)
  const people = Array.from({ length: 750 }, () => faker.person.fullName())
  const titles = [
    'Factoring cubic equations before finals',
    'Café survey confidence intervals',
    'Balancing redox reactions in acid',
    'Finding limits from a graph',
    'Proof by induction for sums',
    'Cafe survey confidence intervals',
    '東京 • Solving linear systems',
    'المعادلات • Algebra',
    'Using "<em>" in citations',
    'Checking ' + 'polynomialfactorisation'.repeat(7),
  ]
  const topics = [
    'Graphing quadratics',
    'Comparing slopes',
    'Finding residuals',
    'Testing convergence',
    'Balancing forces',
    'Explaining derivatives',
    'Interpreting scatter plots',
    'Estimating error',
    'Constructing a proof',
    'Exploring vectors',
    'Reading box plots',
    'Finding common factors',
    'Solving simultaneous equations',
    'Choosing a substitution',
    'Comparing sample means',
  ]
  const contexts = [
    'before the midterm',
    'for the lab report',
    'using a graph',
    'in a study group',
    'with worked examples',
    'without a calculator',
    'from lecture notes',
    'for the final',
    'in a design project',
    'using class survey data',
  ]
  const variants = topics.flatMap((t) => contexts.map((c) => t + ' ' + c))
  const client = await pool.connect()
  await client.query('begin')
  await client.query(
    `insert into requests(id,owner,title,search,course,minutes,preferred,detail,stage,created,notes)
select -i,case when i<=6 then 'iris@cedar.test' else 'campus'||i%750 end,t,lower(unaccent(t)),case when i%3=0 then ($4::text[])[1+i%300] else 'Algebra 101' end,
(array[15,30,45,120])[1+i%4],to_char(current_date+i%14,'YYYY-MM-DD')||'T14:00',case when i%4>0 then 'Review "'||t||'" with worked examples.' end,
case when i%100<10 then 'Requested' when i%100<18 then 'Booked' when i%100<20 then 'Teaching' else 'Complete' end,
case when i%401=0 then date_trunc('month',now())-interval '1 month' else now()-interval '1 day'*(case when i%100<20 then i%14 else 2+((i*37)%360) end)-interval '1 minute'*(i%540) end,
case when i%100>=20 then 'Reviewed the method and checked each step.' else '' end
from generate_series($1::int+1,$2::int) i cross join lateral (select left(($3::text[])[case when i<=10 or i%7=0 then 1+i%10 else 11+(i*17)%150 end],150) t) x`,
    [start, n, [...titles, ...variants], courses],
  )
  await client.query(
    `insert into history(request,actor,action,at) select id,case when s=1 then case when owner='iris@cedar.test' then 'Iris Chen' else ($2::text[])[1+(-id)%750] end else 'Noor Ali' end,st,created+interval '10 minutes'*(s-1) from requests cross join unnest(array['Requested','Booked','Teaching','Complete']) with ordinality as x(st,s) where id < -($1::int) and s<=array_position(array['Requested','Booked','Teaching','Complete'],stage)`,
    [start, people],
  )
  if (!start)
    await client.query(
      `insert into inbox(recipient,request,message) select email,id2,'New request · '||title from "user" cross join (select id id2,title from requests where id between -6 and -1) t where role!='learner'`,
    )
  // Allocate non-overlapping two-hour windows over three rooms.
  await client.query(
    `with slots as (
select id,minutes,(-id/100)*10+(-id%100)-10 k from requests
where id < -($1::int) and stage in ('Booked','Teaching')
), assigned as (
select id,minutes,(array['Maple','Birch','Elm'])[1+k%3] room,
current_date+(k/15)+time '08:00'+(k/3%5)*interval '2 hours' as starts from slots)
insert into bookings select id,room,starts,starts+minutes*interval '1 minute' from assigned on conflict do nothing`,
    [start],
  )
  await client.query(
    `update requests r set preferred=to_char(b.starts,'YYYY-MM-DD"T"HH24:MI') from bookings b where r.id=b.request and r.id < -($1::int)`,
    [start],
  )
  await client.query('commit')
  client.release()
}
console.log('Seeded', n)
await pool.end()
