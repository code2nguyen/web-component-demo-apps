import { randomBytes } from 'node:crypto'
import { betterAuth } from 'better-auth'
import pg from 'pg'
import pino from 'pino'
export const log = pino()
export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL })
pool.on('error', (err) => log.error({ err }))
export const fold = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
export const options = {
  database: pool,
  baseURL: process.env.ORIGIN || 'http://127.0.0.1:4173',
  secret: process.env.BETTER_AUTH_SECRET || randomBytes(40).toString('hex'),
  emailAndPassword: { enabled: true, disableSignUp: true },
  session: { expiresIn: 28800, disableSessionRefresh: true },
  advanced: {
    useSecureCookies: process.env.ORIGIN?.startsWith('https:') ?? false,
    defaultCookieAttributes: { httpOnly: true, sameSite: /** @type {const} */ ('lax') },
  },
  rateLimit: {
    enabled: true,
    window: 60,
    max: 100,
    customRules: { '/sign-in/email': { window: 60, max: 60 } },
  },
}
export const auth = betterAuth(options)
