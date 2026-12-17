// Both decomposed and precomposed accents share the same search key.
exports.up = (db) =>
  db.raw(`
  alter table loads add column search_name text generated always as (
    lower(regexp_replace(normalize(consignee, NFD), '[\u0300-\u036f]', '', 'g'))
  ) stored
`)
exports.down = (db) =>
  db.schema.alterTable('loads', (table) => table.dropColumn('search_name'))
