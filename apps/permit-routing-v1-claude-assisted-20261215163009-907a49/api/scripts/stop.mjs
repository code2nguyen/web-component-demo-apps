// npm run stop: stops the local PostgreSQL cluster and MailDev started by dev/serve scripts.
import { spawnSync } from 'node:child_process'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import '../src/env.js'
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const dataDir = resolve(root, process.env.PG_DATA_DIR ?? '.data/pg')
const pgCtl = resolve(process.env.PG_BIN ?? '/usr/lib/postgresql/16/bin', 'pg_ctl')
const asRoot = process.getuid?.() === 0
const r = asRoot ? spawnSync('runuser', ['-u', 'postgres', '--', pgCtl, '-D', dataDir, 'stop', '-m', 'fast'], { stdio: 'inherit' }) : spawnSync(pgCtl, ['-D', dataDir, 'stop', '-m', 'fast'], { stdio: 'inherit' })
spawnSync('pkill', ['-f', 'maildev/dist/bin/maildev.js'], { stdio: 'inherit' })
process.exit(r.status ?? 0)
