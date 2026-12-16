import pg from 'pg'
import pino from 'pino'
import { env } from './env.ts'

export const log = pino({ level: env.logLevel })

// numeric and bigint as numbers; timestamps stay Date objects and serialise to ISO strings in JSON.
pg.types.setTypeParser(1700, value => Number(value))
pg.types.setTypeParser(20, value => Number(value))

export const pool = new pg.Pool({ connectionString: env.databaseUrl, max: 12, connectionTimeoutMillis: 3000 })
pool.on('error', error => log.error({ err: error }, 'database pool error'))

export type Db = { query: (text: string, params?: unknown[]) => Promise<pg.QueryResult<any>> }

export const q = async <T = any>(text: string, params: unknown[] = [], db: Db = pool): Promise<T[]> => (await db.query(text, params)).rows
export const one = async <T = any>(text: string, params: unknown[] = [], db: Db = pool): Promise<T | undefined> => (await db.query(text, params)).rows[0]

export async function tx<T>(work: (db: pg.PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const result = await work(client)
    await client.query('COMMIT')
    return result
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {})
    throw error
  } finally {
    client.release()
  }
}
