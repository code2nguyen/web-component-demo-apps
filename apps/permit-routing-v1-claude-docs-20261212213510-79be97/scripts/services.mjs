// Starts the supporting services as local processes: PostgreSQL (scripts/db.mjs) and MailDev.
import { spawn } from 'node:child_process'
import net from 'node:net'
import path from 'node:path'
import { MAILDEV_WEB_PORT, SMTP_PORT, root } from './env.mjs'
import { startDb, migrate } from './db.mjs'

const portOpen = port => new Promise(resolve => {
  const socket = net.connect(port, '127.0.0.1')
  socket.once('connect', () => { socket.end(); resolve(true) })
  socket.once('error', () => resolve(false))
})

export async function startServices() {
  await startDb()
  migrate()
  const children = []
  if (!(await portOpen(SMTP_PORT))) {
    const maildev = spawn(path.join(root, 'node_modules/.bin/maildev'), ['--smtp', String(SMTP_PORT), '--web', String(MAILDEV_WEB_PORT), '--ip', '127.0.0.1', '--web-ip', '127.0.0.1', '--silent'], { stdio: 'inherit' })
    children.push(maildev)
    for (let i = 0; i < 50 && !(await portOpen(SMTP_PORT)); i++) await new Promise(r => setTimeout(r, 100))
    console.log(`MailDev: SMTP 127.0.0.1:${SMTP_PORT}, web and API http://127.0.0.1:${MAILDEV_WEB_PORT}`)
  }
  return children
}

export function runUntilExit(children) {
  const stop = () => { for (const c of children) c.kill('SIGTERM'); process.exit(0) }
  process.on('SIGINT', stop)
  process.on('SIGTERM', stop)
  for (const c of children) c.on('exit', code => { if (code && code !== 0) { console.error(`${c.spawnfile} exited with ${code}`); stop() } })
}
