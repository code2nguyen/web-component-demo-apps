// Starts a disposable local PostgreSQL 16 cluster in .data/pg (initdb on first use),
// creates the database named in DATABASE_URL and runs the versioned migrations.
// Usage: node scripts/db.mjs [start|stop|reset]
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, rmSync, chownSync } from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import pg from 'pg'
import { DATABASE_URL, PGBIN, PGDATA, PGPORT, root } from './env.mjs'

const isRoot = process.getuid?.() === 0
const pgUser = () => { const out = spawnSync('id', ['-u', 'postgres'], { encoding: 'utf8' }); return { uid: Number(out.stdout), gid: Number(spawnSync('id', ['-g', 'postgres'], { encoding: 'utf8' }).stdout) } }
// PostgreSQL refuses to run as root: run its binaries as the postgres user then.
const run = (bin, args, opts = {}) => isRoot
  ? execFileSync('runuser', ['-u', 'postgres', '--', path.join(PGBIN, bin), ...args], { stdio: 'pipe', encoding: 'utf8', ...opts })
  : execFileSync(path.join(PGBIN, bin), args, { stdio: 'pipe', encoding: 'utf8', ...opts })

const socketDir = path.join(os.tmpdir(), `permits-pg-${PGPORT}`)

export function running() {
  try { run('pg_ctl', ['-D', PGDATA, 'status']); return true } catch { return false }
}

export async function startDb() {
  if (!existsSync(path.join(PGDATA, 'PG_VERSION'))) {
    mkdirSync(PGDATA, { recursive: true })
    if (isRoot) { const { uid, gid } = pgUser(); chownSync(PGDATA, uid, gid); chownSync(path.dirname(PGDATA), uid, gid) }
    run('initdb', ['-D', PGDATA, '-U', 'postgres', '--auth=trust', '-E', 'UTF8', '--locale=C.UTF-8'])
  }
  mkdirSync(socketDir, { recursive: true })
  if (isRoot) { const { uid, gid } = pgUser(); chownSync(socketDir, uid, gid) }
  if (!running()) run('pg_ctl', ['-D', PGDATA, '-l', path.join(PGDATA, 'server.log'), '-o', `-p ${PGPORT} -k ${socketDir} -c listen_addresses=127.0.0.1`, '-w', 'start'])
  const url = new URL(DATABASE_URL)
  const dbName = url.pathname.slice(1)
  const admin = new pg.Client({ connectionString: DATABASE_URL.replace(/\/[^/]*$/, '/postgres') })
  await admin.connect()
  const { rowCount } = await admin.query('select 1 from pg_database where datname = $1', [dbName])
  if (!rowCount) await admin.query(`create database "${dbName.replace(/"/g, '')}"`)
  await admin.end()
}

export function migrate() {
  execFileSync(path.join(root, 'node_modules/.bin/node-pg-migrate'), ['up', '-m', 'migrations', '--migrations-table', 'pgmigrations'], { cwd: root, stdio: 'inherit', env: { ...process.env, DATABASE_URL } })
}

export async function resetDb() {
  const url = new URL(DATABASE_URL)
  const admin = new pg.Client({ connectionString: DATABASE_URL.replace(/\/[^/]*$/, '/postgres') })
  await admin.connect()
  await admin.query(`drop database if exists "${url.pathname.slice(1)}" with (force)`)
  await admin.end()
  await startDb()
}

export function stopDb() { if (running()) run('pg_ctl', ['-D', PGDATA, '-m', 'fast', 'stop']) }

if (import.meta.url === `file://${process.argv[1]}`) {
  const cmd = process.argv[2] ?? 'start'
  if (cmd === 'stop') stopDb()
  else if (cmd === 'reset') { await startDb(); await resetDb(); migrate() }
  else if (cmd === 'destroy') { stopDb(); rmSync(PGDATA, { recursive: true, force: true }) }
  else { await startDb(); migrate() }
  console.log(`PostgreSQL ${cmd} done: ${DATABASE_URL}`)
}
