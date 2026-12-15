import pg from 'pg'
import './env.js'

// bigint (project values in cents) and counts come back as JS numbers; values stay below 2^53.
pg.types.setTypeParser(20, v => Number(v))
pg.types.setTypeParser(1700, v => Number(v))
pg.types.setTypeParser(1082, v => v) // date stays YYYY-MM-DD

export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 20 })
export const q = (text, params) => pool.query(text, params)
export async function tx(fn) {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const result = await fn(client)
    await client.query('COMMIT')
    return result
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {})
    throw error
  } finally { client.release() }
}
