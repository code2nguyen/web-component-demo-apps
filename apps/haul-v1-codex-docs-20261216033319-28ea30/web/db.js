import { betterAuth } from 'better-auth'
import { emailOTP } from 'better-auth/plugins'
import pg from 'pg'
import knex from 'knex'
import nodemailer from 'nodemailer'
import { appendFile } from 'node:fs/promises'
import pino from 'pino'
export const log = pino()
export const connection =
  process.env.DATABASE_URL ||
  'postgres://postgres:haul@127.0.0.1:55439/postgres'
export const db = knex({ client: 'pg', connection })
export const pool = new pg.Pool({ connectionString: connection })
export const origin = process.env.ORIGIN || 'http://127.0.0.1:4173'
const transport = nodemailer.createTransport({ jsonTransport: true })
export const auth = betterAuth({
  database: pool,
  baseURL: origin,
  secret:
    process.env.BETTER_AUTH_SECRET ||
    'local-only-development-secret-haul-1234567890',
  emailAndPassword: { enabled: true, revokeSessionsOnPasswordReset: true },
  rateLimit: {
    enabled: true,
    max: 500,
    customRules: { '/sign-in/email': { window: 60, max: 100 } },
  },
  session: { expiresIn: 28800, disableSessionRefresh: true },
  advanced: { useSecureCookies: origin.startsWith('https') },
  plugins: [
    emailOTP({
      rateLimit: { window: 60, max: 12 },
      expiresIn: 300,
      async sendVerificationOTP({ email, otp, type }) {
        const result = await transport.sendMail({
          from: 'dispatch@example.test',
          to: email,
          subject: type,
          text: otp,
        })
        await appendFile('.data/mail.jsonl', result.message + '\n', {
          mode: 0o600,
        })
      },
    }),
  ],
})
