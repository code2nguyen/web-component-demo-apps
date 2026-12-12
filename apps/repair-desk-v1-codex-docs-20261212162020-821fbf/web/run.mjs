import EmbeddedPostgres from 'embedded-postgres'
import { randomBytes } from 'node:crypto'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { runner } from 'node-pg-migrate'
import { getMigrations } from 'better-auth/db/migration'
import { betterAuth } from 'better-auth'
import { faker } from '@faker-js/faker'

const mode = process.argv[2]
const env = process.env
env.PORT ||= '4173'
env.HOST ||= '127.0.0.1'
env.ORIGIN ||= 'http://127.0.0.1:' + env.PORT
env.BETTER_AUTH_SECRET ||= randomBytes(40).toString('hex')
const databaseDir = resolve('web/node_modules/.workshop')
let db
if (!env.DATABASE_URL) {
  db = new EmbeddedPostgres({
    databaseDir,
    port: 55473,
    user: 'postgres',
    password: 'desk-local',
    persistent: true,
    authMethod: 'scram-sha-256',
    autoRehydrateSymlinks: true,
    postgresFlags: ['-h', '127.0.0.1', '-c', 'unix_socket_directories='],
  })
  if (!existsSync(databaseDir + '/PG_VERSION')) await db.initialise()
  await db.start()
  env.DATABASE_URL = 'postgresql://postgres:desk-local@127.0.0.1:55473/postgres'
}
const { options, pool, fold, log } = await import('./src/lib/server/db.mjs')
async function seed(n) {
  const provision = betterAuth({
    ...options,
    emailAndPassword: { enabled: true },
    rateLimit: { enabled: false },
  })
  for (const role of ['lead', 'mechanic']) {
    const email = role + '@example.test'
    if (!(await pool.query('select 1 from "user" where email=$1', [email])).rowCount)
      await provision.api.signUpEmail({ body: { email, password: 'Repair-local-42', name: role } })
  }
  faker.seed(471)
  const models = Array.from({ length: 520 }, (_, i) => {
    const code = 'M' + String(i + 1).padStart(3, '0')
    return {
      code,
      label:
        code +
        ' · ' +
        ['Alpine', 'Metro', 'Trail', 'Tour'][i % 4] +
        ' ' +
        ((i % 8) + 1) +
        (i % 31 === 0 ? ' ' + 'Endurance Edition '.repeat(5).trim() : ''),
    }
  })
  const tickets = Array.from({ length: n }, (_, i) => {
    const customer =
      [
        'Café Vélo',
        'Nguyễn 🚲',
        '東京',
        'Velodrome ' + 'X'.repeat(60) + ' Racing Association for Bicycle Repair and Touring',
      ][i % 21] ?? faker.person.fullName()
    const status = ['Open', 'Ready', 'Approved'][i % 3]
    return {
      id: i + 1,
      customer,
      search: fold(customer),
      model: models[i % 520].code,
      due:
        i % 24 < 4
          ? '2028-02-29'
          : i % 24 < 6
            ? '2028-12-31'
            : '2028-' +
              String(3 + (i % 9)).padStart(2, '0') +
              '-' +
              String(1 + (i % 28)).padStart(2, '0'),
      estimate: [0, 9999999.99][i % 17] ?? faker.number.int({ min: 1500, max: 90000 }) / 100,
      notes:
        i % 13 === 1
          ? '<script>alert(1)</script>\n"Check chain"'
          : status === 'Open' && i % 2 === 0
            ? ''
            : 'Check tyre pressure and brakes.',
      status,
      flagged: false,
    }
  })
  const client = await pool.connect()
  try {
    await client.query('begin')
    await client.query(
      'insert into models select * from json_populate_recordset(null::models,$1) on conflict do nothing',
      [JSON.stringify(models)],
    )
    await client.query('delete from repairs')
    await client.query('insert into repairs select * from json_populate_recordset(null::repairs,$1)', [
      JSON.stringify(tickets),
    ])
    await client.query('commit')
    log.info({ tickets: n }, 'Seeded')
  } finally {
    client.release()
  }
}
async function stop() {
  await pool.end()
  if (db) await db.stop()
}
try {
  await runner({
    databaseUrl: env.DATABASE_URL,
    dir: 'web/migrations',
    direction: 'up',
    migrationsTable: 'migrations',
  })
  await (await getMigrations(options)).runMigrations()
  if (['seed', 'perf'].includes(mode) || !(await pool.query('select 1 from repairs limit 1')).rowCount)
    await seed(mode === 'perf' ? 5000 : 240)
  if (['serve', 'dev'].includes(mode)) {
    process.chdir('web')
    for (const signal of ['SIGINT', 'SIGTERM'])
      process.once(signal, async () => {
        await stop()
        process.exit()
      })
    if (mode === 'serve') await import('./build/index.js')
    else {
      const server = await (
        await import('vite')
      ).createServer({ server: { host: env.HOST, port: Number(env.PORT), strictPort: true } })
      await server.listen()
      server.printUrls()
    }
  } else await stop()
} catch (err) {
  log.error({ err })
  await stop()
  process.exitCode = 1
}
