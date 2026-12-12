// npm run dev: PostgreSQL, migrations, seed, MailDev, the API (restarted on change) and the
// Vite dev server (http://127.0.0.1:5173, proxying /api to the API on port 4173).
import { spawn, execFileSync } from 'node:child_process'
import path from 'node:path'
import { root } from './env.mjs'
import { startServices, runUntilExit } from './services.mjs'

const children = await startServices()
execFileSync(process.execPath, [path.join(root, 'scripts/seed.mjs')], { stdio: 'inherit' })
const env = { ...process.env, PORT: process.env.PORT ?? '4173', BETTER_AUTH_URL: process.env.BETTER_AUTH_URL ?? 'http://127.0.0.1:5173' }
children.push(spawn(process.execPath, ['--watch-path=server', path.join(root, 'server/index.mjs')], { stdio: 'inherit', env, cwd: root }))
children.push(spawn(path.join(root, 'node_modules/.bin/vite'), ['--host', '127.0.0.1', '--port', '5173'], { stdio: 'inherit', env, cwd: root }))
runUntilExit(children)
