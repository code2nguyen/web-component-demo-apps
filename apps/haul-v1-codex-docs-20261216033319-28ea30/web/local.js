import EmbeddedPostgres from 'embedded-postgres'
import { existsSync, mkdirSync } from 'node:fs'
import { getMigrations } from 'better-auth/db/migration'
import { faker, fakerJA } from '@faker-js/faker'
import { db, pool, auth, log, origin } from './db.js'
mkdirSync('.data', { recursive: true })
const cluster =
  !process.env.DATABASE_URL &&
  new EmbeddedPostgres({
    databaseDir: process.cwd() + '/.data/pg',
    password: 'haul',
    user: 'postgres',
    port: 55439,
    persistent: true,
  })
async function stop(code) {
  await db.destroy()
  await pool.end()
  if (cluster) await cluster.stop()
  process.exit(code)
}
try {
  if (cluster) {
    if (!existsSync('.data/pg/PG_VERSION')) await cluster.initialise()
    await cluster.start()
  }
  await db.migrate.latest({
    directory: './migrations',
    loadExtensions: ['.cjs'],
  })
  await (await getMigrations(auth.options)).runMigrations()
  for (const name of ['admin', 'viewer', 'dispatcher']) {
    const email = name + '@example.test'
    if (!(await db('user').where({ email }).first())) {
      const { user } = await auth.api.signUpEmail({
        body: { email, password: 'Depot-local-123!', name },
      })
      await db('roles').insert({ uid: user.id, role: name })
    }
  }
  if (!(await db('loads').where({ id: 100000 }).first())) {
    faker.seed(87)
    fakerJA.seed(91)
    const names = [
      'Café Saigon 東京 ' + 'Warehouse'.repeat(16),
      'شحن الرياض',
      '<script> & "Harbor"',
      'Café Express 1',
      'Café Express 2',
      'Hà Nội 🚚',
      ...Array.from({ length: 94 }, (_, i) =>
        (i % 7 ? faker : fakerJA).company.name(),
      ),
    ]
    await db.raw(
      `insert into loads(id,consignee,state,weight,destination,pickup)
 select n,(?::text[])[1+(n-1)%100]||' · '||n,case when n%3=0 then 'closed' else 'open' end,
 case n%100 when 1 then 0 when 2 then 999999 else n*733%40000 end,
 'Depot '||(1+n%200),case when n%100=0 then date '2024-02-29' else current_date-(n%60) end from generate_series(1,100000)n on conflict do nothing`,
      [names],
    )
    await db.raw('analyze loads')
  }
  if (process.argv[2] === 'seed') await stop(0)
  Object.assign(process.env, {
    HOST: process.env.HOST || '127.0.0.1',
    PORT: process.env.PORT || '4173',
    ORIGIN: origin,
  })
  for (const s of ['SIGINT', 'SIGTERM']) process.once(s, () => stop(0))
  await import('./build/index.js')
} catch (err) {
  log.error(err)
  await stop(1)
}
