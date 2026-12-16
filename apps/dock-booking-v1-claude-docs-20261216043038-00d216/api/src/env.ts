// Configuration from environment variables; defaults are the local development values in .env.example.
import { existsSync } from 'node:fs'

// A .env file beside package.json overrides the defaults; variables already set in the shell win over the file.
const file = new URL('../../.env', import.meta.url).pathname
if (existsSync(file)) process.loadEnvFile(file)
const e = process.env
export const env = {
  databaseUrl: e.DATABASE_URL ?? 'postgres://bayline:bayline@127.0.0.1:54329/bayline',
  port: Number(e.PORT ?? 4173),
  host: e.HOST ?? '127.0.0.1',
  appUrl: e.APP_URL ?? 'http://127.0.0.1:4173',
  authSecret: e.BETTER_AUTH_SECRET ?? 'dev-only-secret-change-me-0123456789abcdef',
  smtpHost: e.SMTP_HOST ?? '127.0.0.1',
  smtpPort: Number(e.SMTP_PORT ?? 10259),
  mailFrom: e.MAIL_FROM ?? 'Bayline <dock@waalhaven.test>',
  mailpitApi: e.MAILPIT_API ?? 'http://127.0.0.1:18025',
  siteTz: e.SITE_TZ ?? 'Europe/Amsterdam',
  logLevel: e.LOG_LEVEL ?? 'info',
  seedPassword: e.SEED_PASSWORD ?? 'Bayline-dock-2026',
  signInMax: Number(e.SIGN_IN_MAX_PER_MINUTE ?? 10),
  webDist: e.WEB_DIST ?? new URL('../../web/dist', import.meta.url).pathname
}
