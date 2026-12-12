// Authentication: better-auth with email and password, database sessions in PostgreSQL
// (listed and revoked from the account page), 8 hour idle expiry and a role field.
import { betterAuth } from 'better-auth'
import { pool } from './db.mjs'

const baseURL = process.env.BETTER_AUTH_URL ?? `http://127.0.0.1:${process.env.PORT ?? 4173}`
export const auth = betterAuth({
  baseURL,
  secret: process.env.BETTER_AUTH_SECRET ?? 'dev-only-secret-change-me-0123456789abcdef',
  trustedOrigins: [baseURL, 'http://localhost:4173', 'http://127.0.0.1:4173', 'http://localhost:5173', 'http://127.0.0.1:5173'],
  database: pool,
  emailAndPassword: { enabled: true, disableSignUp: true, minPasswordLength: 8, revokeSessionsOnPasswordReset: true },
  session: { expiresIn: 60 * 60 * 8, updateAge: 60 * 5, cookieCache: { enabled: false } },
  advanced: { defaultCookieAttributes: { httpOnly: true, sameSite: 'lax' }, useSecureCookies: baseURL.startsWith('https://') },
  rateLimit: { enabled: false },
  user: {
    additionalFields: {
      role: { type: 'string', required: true, defaultValue: 'reviewer', input: false },
      locale: { type: 'string', required: false, defaultValue: 'en', input: false }
    }
  }
})
