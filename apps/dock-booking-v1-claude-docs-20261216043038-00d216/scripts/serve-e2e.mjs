// Serves the whole app at http://127.0.0.1:4173 for the workflow tests: PostgreSQL and Mailpit through Docker
// Compose, migrations, a fresh standard seed (the perf profile from `npm run seed:perf` is kept), a production
// build of the web app if there is none, then the API process that also serves the built files.
import { execFileSync, spawn } from 'node:child_process'
import { existsSync } from 'node:fs'

const root = new URL('..', import.meta.url).pathname
const run = (command, args, options = {}) => execFileSync(command, args, { cwd: root, stdio: 'inherit', ...options })
const env = { ...process.env, DATABASE_URL: process.env.DATABASE_URL ?? 'postgres://bayline:bayline@127.0.0.1:54329/bayline', SIGN_IN_MAX_PER_MINUTE: process.env.SIGN_IN_MAX_PER_MINUTE ?? '10' }

run('docker', ['compose', 'up', '-d', '--wait'])
run('npm', ['--prefix', 'api', 'run', 'migrate'], { env })
if (!existsSync(`${root}web/dist/index.html`)) run('npm', ['--prefix', 'web', 'run', 'build'])
run('node', ['api/src/seed.ts', ...(process.env.BAYLINE_KEEP_DATA ? [] : ['--reset']), ...(process.env.BAYLINE_PROFILE === 'perf' ? ['--perf'] : [])], { env })

const server = spawn('node', ['api/src/server.ts'], { cwd: root, stdio: 'inherit', env: { ...env, PORT: '4173', HOST: '127.0.0.1', LOG_LEVEL: process.env.LOG_LEVEL ?? 'warn' } })
const stop = () => { server.kill('SIGTERM') }
process.on('SIGINT', stop)
process.on('SIGTERM', stop)
server.on('exit', code => process.exit(code ?? 0))
