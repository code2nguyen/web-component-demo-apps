import { betterAuth } from 'better-auth'
import { env } from './env.ts'
import { pool } from './db.ts'

// One better-auth instance: email and password, sessions stored in PostgreSQL, 12-hour sliding expiry,
// revocation effective at once (no cookie cache). No self-registration: the seed
// script builds its own instance with sign-up enabled.
export const createAuth = ({ allowSignUp = false } = {}) => betterAuth({
  baseURL: env.appUrl,
  secret: env.authSecret,
  database: pool,
  trustedOrigins: [env.appUrl, 'http://127.0.0.1:5173', 'http://localhost:5173', 'http://localhost:4173'],
  emailAndPassword: { enabled: true, disableSignUp: !allowSignUp, minPasswordLength: 8 },
  user: {
    additionalFields: {
      role: { type: 'string', required: true, input: allowSignUp },
      carrierId: { type: 'number', required: false, input: allowSignUp }
    }
  },
  session: { expiresIn: 60 * 60 * 12, updateAge: 60 * 15, cookieCache: { enabled: false } },
  advanced: { defaultCookieAttributes: { sameSite: 'lax', httpOnly: true }, useSecureCookies: env.appUrl.startsWith('https://') },
  // Sign-in attempts are limited per account in server.ts (rate-limiter-flexible); better-auth's own limiter
  // counts every request of an address, which would also lock out a whole gatehouse behind one router.
  rateLimit: { enabled: false },
  // An account keeps its 20 most recent sessions; signing in on a 21st device signs the oldest one out.
  // (The session list in Account would otherwise grow without end and stop showing the device in use.)
  databaseHooks: {
    session: {
      create: {
        after: async session => {
          await pool.query('delete from "session" where "userId" = $1 and id not in (select id from "session" where "userId" = $1 order by "createdAt" desc limit 20)', [session.userId])
        }
      }
    }
  }
})

export const auth = createAuth()

export type SessionUser = { id: string; name: string; email: string; image?: string | null; role: 'scheduler' | 'carrier'; carrierId: number | null }
