import pg from 'pg'
import { betterAuth } from 'better-auth'
import nodemailer from 'nodemailer'
import pino from 'pino'
export const log = pino()
export const pool = new pg.Pool({
  connectionString:
    process.env.DATABASE_URL ||
    'postgres://postgres:cedar@127.0.0.1:55372/postgres',
})
export const mail = nodemailer.createTransport({
  host: '127.0.0.1',
  port: Number(process.env.SMTP_PORT || 11025),
  ignoreTLS: true,
})
export const origin = process.env.ORIGIN || 'http://127.0.0.1:4173'
export const options = {
  database: pool,
  baseURL: origin,
  secret:
    process.env.BETTER_AUTH_SECRET ||
    'local-only-development-secret-H7dLe3gJq1fT',
  session: { expiresIn: 28800, disableSessionRefresh: true },
  advanced: { useSecureCookies: origin.startsWith('https') },
  user: {
    additionalFields: {
      role: { type: 'string', defaultValue: 'learner', input: false },
    },
  },
  emailAndPassword: {
    enabled: true,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      await mail.sendMail({
        from: 'Cedar <help@cedar.test>',
        to: user.email,
        subject: 'Reset your Cedar password',
        text: 'Choose a new password\n' + url,
      })
    },
  },
}
export const auth = betterAuth(options)
