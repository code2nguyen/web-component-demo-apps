import pg from 'pg'
import '../scripts/env.mjs'

// DATE columns stay ISO strings; BIGINT (cents) as numbers (amounts stay below 2^53).
pg.types.setTypeParser(1082, v => v)
pg.types.setTypeParser(20, v => Number(v))
export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 10 })
export const q = (text, params) => pool.query(text, params)
export async function tx(fn) {
  const client = await pool.connect()
  try {
    await client.query('begin')
    const result = await fn(client)
    await client.query('commit')
    return result
  } catch (error) {
    await client.query('rollback').catch(() => {})
    throw error
  } finally { client.release() }
}
