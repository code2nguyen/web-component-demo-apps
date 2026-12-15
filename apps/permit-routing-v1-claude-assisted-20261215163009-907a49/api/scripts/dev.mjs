// npm run dev: PostgreSQL + MailDev as local processes, migrations, seed when empty, the API on PORT
// (serving web/dist if built) and the Vite dev server with /api proxied to it.
import { spawn } from 'node:child_process'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { startPostgres, startMaildev, migrate, stopAll } from './services.mjs'
import pg from 'pg'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const children = []
const shutdown = () => { stopAll(children); setTimeout(() => process.exit(0), 300) }
process.on('SIGINT', shutdown); process.on('SIGTERM', shutdown)

children.push(await startPostgres(), await startMaildev())
migrate()
const client = new pg.Client(process.env.DATABASE_URL); await client.connect()
const { rows: [{ n }] } = await client.query('select count(*)::int as n from permit_type'); await client.end()
if (!n) await new Promise((ok, fail) => spawn(process.execPath, [resolve(root, 'api/scripts/seed.mjs'), '--no-migrate'], { stdio: 'inherit' }).on('exit', c => c ? fail(new Error('seed failed')) : ok()))
const api = spawn(process.execPath, ['--watch-path', resolve(root, 'api/src'), resolve(root, 'api/src/server.js')], { stdio: 'inherit', env: { ...process.env, PORT: process.env.API_PORT ?? '3001' } })
children.push(api)
if (!process.argv.includes('--no-web')) children.push(spawn('npx', ['vite', '--host', '127.0.0.1', '--port', '5173'], { cwd: resolve(root, 'web'), stdio: 'inherit', env: { ...process.env, API_TARGET: `http://127.0.0.1:${process.env.API_PORT ?? '3001'}` } }))
console.log('[dev] app http://127.0.0.1:5173 · API http://127.0.0.1:' + (process.env.API_PORT ?? '3001') + ' · MailDev http://127.0.0.1:' + (process.env.MAILDEV_WEB_PORT ?? 1080))
