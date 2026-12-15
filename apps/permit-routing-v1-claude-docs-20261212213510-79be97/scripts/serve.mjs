// serve:e2e: the whole app on http://127.0.0.1:4173 from the production build. Resets the
// database to the seed first unless SEED_MODE=keep (seed:perf data is kept for perf runs).
import { spawn, execFileSync } from 'node:child_process'
import path from 'node:path'
import { root } from './env.mjs'
import { startServices, runUntilExit } from './services.mjs'
import { resetDb, migrate } from './db.mjs'

const children = await startServices()
const mode = process.env.SEED_MODE ?? 'reset'
if (mode === 'reset') { await resetDb(); migrate() }
execFileSync(process.execPath, [path.join(root, 'scripts/seed.mjs'), ...(mode === 'perf' ? ['--perf'] : [])], { stdio: 'inherit' })
children.push(spawn(process.execPath, [path.join(root, 'server/index.mjs')], { stdio: 'inherit', cwd: root, env: { ...process.env, PORT: '4173', SIGNIN_RATE_LIMIT: process.env.SIGNIN_RATE_LIMIT ?? '1000', LOG_LEVEL: process.env.LOG_LEVEL ?? 'warn' } }))
runUntilExit(children)
