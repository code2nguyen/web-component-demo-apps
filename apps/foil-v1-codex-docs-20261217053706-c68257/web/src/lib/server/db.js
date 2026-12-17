import knex from 'knex'
export const db = knex({
  client: 'pg',
  connection: process.env.DATABASE_URL || 'postgres://postgres:foil@127.0.0.1:55472/postgres',
})
