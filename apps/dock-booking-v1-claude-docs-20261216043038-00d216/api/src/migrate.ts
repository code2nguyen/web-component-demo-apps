// Applies the versioned SQL migrations in api/migrations with node-pg-migrate, using the same configuration as the API.
import { runner } from 'node-pg-migrate'
import { env } from './env.ts'

await runner({
  databaseUrl: env.databaseUrl,
  dir: new URL('../migrations', import.meta.url).pathname,
  direction: 'up',
  migrationsTable: 'pgmigrations',
  log: message => console.log(message)
})
