// Shared configuration for the local scripts: every value comes from the environment
// with a local default (see .env.example).
import { fileURLToPath } from 'node:url'
import path from 'node:path'

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
export const PGPORT = Number(process.env.PGPORT ?? 54329)
export const PGDATA = path.resolve(root, process.env.PGDATA ?? '.data/pg')
export const PGBIN = process.env.PGBIN ?? '/usr/lib/postgresql/16/bin'
export const DATABASE_URL = process.env.DATABASE_URL ?? `postgres://postgres@127.0.0.1:${PGPORT}/permits`
export const SMTP_PORT = Number(process.env.SMTP_PORT ?? 1025)
export const MAILDEV_WEB_PORT = Number(process.env.MAILDEV_WEB_PORT ?? 1080)
process.env.DATABASE_URL = DATABASE_URL
