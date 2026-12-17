export async function up(k) {
  await k.schema
    .createTable('people', (t) => {
      t.string('email').primary()
      t.string('name')
      t.string('role')
      t.string('hash')
      t.boolean('chart').defaultTo(true)
      t.string('severity').defaultTo('All')
    })
    .createTable('sessions', (t) => {
      t.uuid('id').primary()
      t.string('email').references('people.email')
      t.timestamp('expires')
    })
    .createTable('holds', (t) => {
      t.increments()
      t.uuid('key').unique()
      t.string('owner').references('people.email')
      t.string('title')
      t.string('press')
      t.string('month')
      t.integer('sheets')
      t.integer('defects')
      t.jsonb('readings')
      t.jsonb('marks').defaultTo('[]')
      t.string('state').defaultTo('Open')
      t.timestamp('created').defaultTo(k.fn.now())
    })
    .createTable('events', (t) => {
      t.increments()
      t.integer('hold').references('holds.id')
      t.string('actor')
      t.string('action')
      t.timestamp('at').defaultTo(k.fn.now())
      t.string('recipient')
      t.boolean('read').defaultTo(false)
    })
}
export async function down(k) {
  await k.schema.dropTable('events').dropTable('holds').dropTable('sessions').dropTable('people')
}
