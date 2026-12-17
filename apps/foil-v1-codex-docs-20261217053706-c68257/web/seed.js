import { db } from './src/lib/server/db.js'
import { presses } from './src/lib/press.js'
import { faker } from '@faker-js/faker'
import bcrypt from 'bcryptjs'
import { fileURLToPath } from 'node:url'
await db.migrate.latest({ directory: fileURLToPath(new URL('./migrations', import.meta.url)) })
faker.seed(771)
const n = Number(process.argv[2] || 200)
if (process.argv[2] || !(await db('people').first()))
  await db.transaction(async (k) => {
    await k.raw('truncate people,sessions,holds,events restart identity')
    let hash = await bcrypt.hash('Stockroom27!', 10)
    const owner = 'noor@foil.test',
      lead = 'jo@foil.test'
    await k('people').insert(
      ['Noor Park', 'Jo Wells', 'Ana Dias'].map((name, i) => ({
        name,
        role: i === 1 ? 'lead' : 'operator',
        email: [owner, lead, 'ana@foil.test'][i],
        hash,
      })),
    )
    let events = [],
      rows = []
    for (let i = 0; i < n; i++) {
      let state = i % 20 < 4 ? 'Open' : i % 20 < 15 ? 'Released' : i % 20 < 17 ? 'Rejected' : 'Archived'
      let created = new Date(
        Date.now() -
          ((i < 4 ? i : faker.number.int({ min: 1, max: state === 'Open' ? 7 : 92 })) * 86400000 + 3600000),
      )
      while ([0, 6].includes(created.getDay())) created.setDate(created.getDate() - 1)
      let title = [
        'Amber foil creep on tea sleeve',
        'Cobalt ink bleed at seam',
        'Varnish skip on mint wrap',
        'Pear carton die offset',
        'Silver seal pinholes',
      ][i % 5]
      if (i % 13 === 0)
        title = (
          title +
          ' • 抹茶 <foil> – Café Hà Nội / ' +
          'registration drift near the reverse fold and embossed maker’s seal on recycled cotton stock • '.repeat(
            2,
          )
        ).slice(0, 160)
      rows.push({
        owner,
        title,
        press: presses[i % 200].label,
        month: i % 2 ? '2025-12' : '2026-01',
        sheets: i % 17 === 0 ? 1000000 : i % 17 === 1 ? 1 : faker.number.int({ min: 200, max: 35000 }),
        defects: 1 + (i % 19),
        created,
        state,
        readings: JSON.stringify(i % 2 ? [] : [{ key: 'Speed', value: '60 m/min' }]),
      })
      events.push({ hold: i + 1, actor: 'Noor Park', action: 'Opened', at: created, recipient: lead })
      if (state !== 'Open')
        events.push({
          hold: i + 1,
          actor: 'Jo Wells',
          action: state,
          at: new Date(+created + 1800000),
          recipient: owner,
        })
    }
    for (const a of [rows, events])
      for (let i = 0; i < a.length; i += 500)
        await k(a === rows ? 'holds' : 'events').insert(a.slice(i, i + 500))
  })
await db.destroy()
