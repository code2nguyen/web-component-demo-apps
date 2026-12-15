// Starts the local supporting services as plain processes (no containers can be pulled here):
// a disposable PostgreSQL 16 cluster in .data/pg and MailDev from npm. Used by dev.mjs and serve.mjs.
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, chownSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import net from 'node:net'
import { createRequire } from 'node:module'
import '../src/env.js'

const require = createRequire(import.meta.url)
const pkgDir = name => [resolve(dirname(fileURLToPath(import.meta.url)), '../node_modules', name), resolve(dirname(fileURLToPath(import.meta.url)), '../../node_modules', name)].find(existsSync)
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const dataDir = resolve(root, process.env.PG_DATA_DIR ?? '.data/pg')
const runDir = resolve(root, '.data/run')
const pgBin = process.env.PG_BIN ?? '/usr/lib/postgresql/16/bin'
const dbUrl = new URL(process.env.DATABASE_URL)
const pgPort = Number(dbUrl.port || 5432)
const dbName = dbUrl.pathname.slice(1)
const asRoot = process.getuid?.() === 0
const pgUser = process.env.PG_OS_USER ?? 'postgres'

const portOpen = (port, host = '127.0.0.1') => new Promise(done => {
  const socket = net.connect(port, host)
  socket.once('connect', () => { socket.end(); done(true) })
  socket.once('error', () => done(false))
})
const wait = async (check, label, ms = 30000) => {
  const until = Date.now() + ms
  while (Date.now() < until) { if (await check()) return; await new Promise(r => setTimeout(r, 200)) }
  throw new Error(`${label} did not start within ${ms} ms`)
}
// PostgreSQL refuses to run as root, so the cluster belongs to the postgres OS user when we are root.
const runPg = (cmd, args, options = {}) => asRoot
  ? spawnSync('runuser', ['-u', pgUser, '--', join(pgBin, cmd), ...args], { stdio: 'inherit', ...options })
  : spawnSync(join(pgBin, cmd), args, { stdio: 'inherit', ...options })

export async function startPostgres() {
  if (!dbUrl.hostname.match(/^(127\.0\.0\.1|localhost)$/) || process.env.PG_EXTERNAL === '1') return null
  if (await portOpen(pgPort)) { console.log(`[services] PostgreSQL already listening on ${pgPort}`); return null }
  mkdirSync(runDir, { recursive: true })
  if (!existsSync(join(dataDir, 'PG_VERSION'))) {
    mkdirSync(dataDir, { recursive: true })
    if (asRoot) {
      const { uid, gid } = idOf(pgUser)
      chownSync(dataDir, uid, gid); chownSync(runDir, uid, gid)
    }
    const init = runPg('initdb', ['-D', dataDir, '-U', dbUrl.username || 'postgres', '--auth=trust', '--encoding=UTF8', '--locale=C.UTF-8'])
    if (init.status !== 0) throw new Error('initdb failed')
  }
  if (asRoot) { const { uid, gid } = idOf(pgUser); chownSync(runDir, uid, gid) }
  const args = ['-D', dataDir, '-p', String(pgPort), '-k', '', '-c', 'listen_addresses=127.0.0.1', '-c', 'fsync=off', '-c', 'max_connections=60']
  const child = asRoot
    ? spawn('runuser', ['-u', pgUser, '--', join(pgBin, 'postgres'), ...args], { stdio: ['ignore', 'ignore', 'pipe'] })
    : spawn(join(pgBin, 'postgres'), args, { stdio: ['ignore', 'ignore', 'pipe'] })
  child.stderr.on('data', d => { const s = String(d); if (/ERROR|FATAL|PANIC/.test(s)) process.stderr.write(`[postgres] ${s}`) })
  await wait(() => portOpen(pgPort), 'PostgreSQL')
  // Create the database when missing.
  const psql = (sql, db = 'postgres') => runPg('psql', ['-h', '127.0.0.1', '-p', String(pgPort), '-U', dbUrl.username || 'postgres', '-d', db, '-tAc', sql], { stdio: ['ignore', 'pipe', 'inherit'] })
  let ready = false
  for (let i = 0; i < 50 && !ready; i++) { ready = psql('select 1').status === 0; if (!ready) await new Promise(r => setTimeout(r, 200)) }
  const exists = String(psql(`select 1 from pg_database where datname='${dbName}'`).stdout ?? '').trim() === '1'
  if (!exists) psql(`create database "${dbName}"`)
  console.log(`[services] PostgreSQL 16 on 127.0.0.1:${pgPort} (data ${dataDir})`)
  return child
}

function idOf(user) {
  const uid = Number(spawnSync('id', ['-u', user]).stdout)
  const gid = Number(spawnSync('id', ['-g', user]).stdout)
  return { uid, gid }
}

export async function startMaildev() {
  const smtp = Number(process.env.SMTP_PORT ?? 1025)
  const web = Number(process.env.MAILDEV_WEB_PORT ?? 1080)
  if (await portOpen(smtp)) { console.log(`[services] SMTP already listening on ${smtp}`); return null }
  const bin = join(pkgDir('maildev'), 'dist/bin/maildev.js')
  const child = spawn(process.execPath, [bin, '--smtp', String(smtp), '--web', String(web), '--ip', '127.0.0.1', '--silent'], { stdio: 'inherit' })
  await wait(() => portOpen(web), 'MailDev')
  console.log(`[services] MailDev SMTP 127.0.0.1:${smtp}, web and API http://127.0.0.1:${web}`)
  return child
}

export function migrate() {
  const result = spawnSync(process.execPath, [join(pkgDir('node-pg-migrate'), 'bin/node-pg-migrate.js'), 'up', '-m', join(root, 'api/migrations'), '--migration-file-language', 'sql'], { stdio: 'inherit', env: process.env })
  if (result.status !== 0) throw new Error('migrations failed')
}

export function stopAll(children) {
  for (const child of children) if (child && !child.killed) child.kill('SIGINT')
}

export function writePid(name, pid) { mkdirSync(runDir, { recursive: true }); writeFileSync(join(runDir, `${name}.pid`), String(pid)) }
