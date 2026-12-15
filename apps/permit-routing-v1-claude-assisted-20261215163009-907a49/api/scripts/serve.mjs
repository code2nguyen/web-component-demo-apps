// npm run serve:e2e: services, migrations, a fresh seed and the API serving the built frontend on 4173.
import { spawn, spawnSync } from 'node:child_process'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { startPostgres, startMaildev, migrate, stopAll } from './services.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const children = []
const shutdown = () => { stopAll(children); setTimeout(() => process.exit(0), 300) }
process.on('SIGINT', shutdown); process.on('SIGTERM', shutdown)
children.push(await startPostgres(), await startMaildev())
migrate()
if (!process.argv.includes('--keep-data')) {
  const seed = spawnSync(process.execPath, [resolve(root, 'api/scripts/seed.mjs'), '--no-migrate', process.argv.includes('--perf') ? '--perf' : '--reset'], { stdio: 'inherit' })
  if (seed.status !== 0) process.exit(1)
}
children.push(spawn(process.execPath, [resolve(root, 'api/src/server.js')], { stdio: 'inherit', env: { ...process.env, SIGNIN_RATE_LIMIT: process.env.SIGNIN_RATE_LIMIT ?? '600', LOG_LEVEL: process.env.LOG_LEVEL ?? 'warn' } }))
