import { betterAuth } from 'better-auth'
import { pool } from './db.js'
import './env.js'

const appUrl = process.env.APP_URL
export const auth = betterAuth({
  appName: 'Permit routing studio',
  baseURL: appUrl,
  basePath: '/api/auth',
  secret: process.env.BETTER_AUTH_SECRET,
  database: pool,
  trustedOrigins: [appUrl, 'http://127.0.0.1:4173', 'http://localhost:4173', 'http://127.0.0.1:5173', 'http://localhost:5173'],
  emailAndPassword: { enabled: true, disableSignUp: true, minPasswordLength: 8, maxPasswordLength: 128 },
  // 8 hour idle expiry: every request older than 5 minutes slides the expiry forward.
  session: { expiresIn: 60 * 60 * 8, updateAge: 60 * 5 },
  user: { additionalFields: { role: { type: 'string', required: false, input: false, defaultValue: 'reviewer' } } },
  rateLimit: { enabled: true, window: 60, max: 200, storage: 'memory', customRules: { '/sign-in/email': { window: 60, max: Number(process.env.SIGNIN_RATE_LIMIT ?? 20) } } },
  advanced: {
    useSecureCookies: appUrl.startsWith('https://'),
    defaultCookieAttributes: { httpOnly: true, sameSite: 'lax' }
  }
})
