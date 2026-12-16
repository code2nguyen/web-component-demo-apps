// Seed: the five accounts, 640 carriers and six months of bookings, generated from a fixed random seed and
// placed relative to today, with hand-picked edge records mixed in. Idempotent: a seeded database is left
// alone unless --reset is given. --perf loads the 6,000-record profile used by the performance measurements.
import { Faker, de, en, es, fr, nl, pl, tr } from '@faker-js/faker'
import { DateTime } from 'luxon'
import { createAuth } from './auth.ts'
import { log, one, pool, q } from './db.ts'
import { env } from './env.ts'

const args = new Set(process.argv.slice(2))
const perf = args.has('--perf')
const profile = perf ? 'perf' : 'standard'
const TOTAL = perf ? 6150 : 1500

const existing = await one(`SELECT value FROM app_meta WHERE key = 'seed'`).catch(() => undefined)
if (existing && !args.has('--reset') && existing.value === profile) {
  log.info({ profile }, 'already seeded; use --reset to rebuild')
  await pool.end()
  process.exit(0)
}
await q(`TRUNCATE app_meta, notifications, charges, conversation_reads, messages, booking_history, checklist_items, bookings, user_settings, "verification", "account", "session", "user", carriers RESTART IDENTITY CASCADE`)

const faker = new Faker({ locale: [nl, de, pl, tr, fr, es, en] })
faker.seed(20261216)
const rnd = () => faker.number.float({ min: 0, max: 1 })
const int = (min: number, max: number) => faker.number.int({ min, max })
const pick = <T>(list: readonly T[]) => list[int(0, list.length - 1)]
const chance = (p: number) => rnd() < p
const weighted = <T>(items: readonly (readonly [T, number])[]) => {
  let roll = rnd() * items.reduce((sum, [, w]) => sum + w, 0)
  for (const [item, w] of items) { roll -= w; if (roll <= 0) return item }
  return items[items.length - 1][0]
}

async function bulk(table: string, cols: string[], rows: unknown[][]) {
  const size = Math.floor(30000 / cols.length)
  for (let i = 0; i < rows.length; i += size) {
    const chunk = rows.slice(i, i + size)
    const values = chunk.map((_, r) => `(${cols.map((_, c) => `$${r * cols.length + c + 1}`).join(',')})`).join(',')
    await pool.query(`INSERT INTO ${table} (${cols.join(',')}) VALUES ${values}`, chunk.flat())
  }
}

const now = DateTime.now().setZone(env.siteTz)
const today = now.startOf('day')

// ---- carriers --------------------------------------------------------------------------------------------
const LONG = 'Internationale Kühl- und Tiefkühltransportgesellschaft Nordrhein-Westfalen mbH & Co. KG, Niederlassung Venlo'
const LONGEST = 'Société Coopérative des Transporteurs Frigorifiques et Surgelés de la Vallée du Rhône, Établissement Secondaire de Saint-Rambert-d’Albon Nord'
const named = [
  'Kowalczyk Chłodnie Sp. z o.o.', 'De Graaf Koeltransport B.V.', 'Yıldız Lojistik A.Ş.', 'Noordzee Reefer Logistics B.V.', LONG, LONGEST,
  'De Graaf Koel- en Vriestransport B.V.', 'de graaf koeltransport bv', 'De Graaf Koeltransport B.V. 2', 'Vận tải lạnh Hòa Phát', 'Ψυγεία Παπαδόπουλος', '顺丰冷运',
  'Van der Heijden Diepvrieslogistiek en Koelvervoer Rotterdam-Waalhaven B.V., afdeling Internationaal', 'Šťastný & Dvořák Chladírenská Doprava s.r.o.', 'Östergötlands Kyl- och Frystransporter AB'
]
const suffixes: [Faker, string[]][] = [
  [new Faker({ locale: [nl, en] }), ['Koeltransport B.V.', 'Koel- en Vriesvervoer B.V.', 'Transport B.V.', 'Logistiek B.V.', 'Diepvriesvervoer V.O.F.']],
  [new Faker({ locale: [de, en] }), ['Kühllogistik GmbH', 'Tiefkühltransporte GmbH & Co. KG', 'Spedition GmbH', 'Frischedienst e.K.']],
  [new Faker({ locale: [pl, en] }), ['Chłodnie Sp. z o.o.', 'Transport Sp. z o.o.', 'Spedycja S.A.', 'Logistyka Sp. k.']],
  [new Faker({ locale: [tr, en] }), ['Lojistik A.Ş.', 'Nakliyat Ltd. Şti.', 'Soğuk Zincir Taşımacılık A.Ş.']],
  [new Faker({ locale: [fr, en] }), ['Transports Frigorifiques SARL', 'Froid Express SAS', 'Logistique du Frais SA']],
  [new Faker({ locale: [es, en] }), ['Frigoríficos S.L.', 'Transportes Refrigerados S.A.', 'Logística del Frío S.L.']]
]
suffixes.forEach(([f], i) => f.seed(4100 + i))
const names = new Set(named)
while (names.size < 640) {
  const [f, list] = weighted([[suffixes[0], 34], [suffixes[1], 22], [suffixes[2], 16], [suffixes[3], 10], [suffixes[4], 9], [suffixes[5], 9]] as const)
  const family = f.person.lastName()
  names.add(chance(0.12) ? `${family} & ${f.person.lastName()} ${pick(list)}` : chance(0.1) ? `${f.location.city()} ${pick(list)}` : `${family} ${pick(list)}`)
}
const carrierNames = [...names]
await bulk('carriers', ['name', 'phone', 'city'], carrierNames.map((name, i) => [name, i % 7 === 3 ? null : faker.phone.number({ style: 'international' }), i === 0 ? 'Poznań' : i === 1 ? 'Barendrecht' : i === 2 ? 'Gebze' : faker.location.city()]))
const KOWALCZYK = 1, DEGRAAF = 2, YILDIZ = 3, NOORDZEE = 4, LONG_CARRIER = 5
// 340 carriers have bookings, 300 have none. One holds 22% of them; the tail follows a power law.
const active = Array.from({ length: 339 }, (_, i) => i + 4).filter(id => id !== YILDIZ)
const tail = active.map((id, i) => [id, 1 / Math.pow(i + 2, 0.9)] as const)
const pickCarrier = () => (chance(0.22) ? KOWALCZYK : chance(0.045) ? DEGRAAF : weighted(tail))

// ---- people ----------------------------------------------------------------------------------------------
const signUp = createAuth({ allowSignUp: true })
const people = [
  { name: 'Ingrid Vermeulen', email: 'ingrid.vermeulen@waalhaven.test', role: 'scheduler', carrierId: null },
  { name: 'Kwame Mensah', email: 'kwame.mensah@waalhaven.test', role: 'scheduler', carrierId: null },
  { name: 'Zofia Kowalczyk', email: 'zofia@kowalczyk-chlodnie.test', role: 'carrier', carrierId: KOWALCZYK },
  { name: 'Luuk de Graaf', email: 'luuk@degraaf-koeltransport.test', role: 'carrier', carrierId: DEGRAAF },
  { name: 'Mehmet Yıldız', email: 'mehmet@yildiz-lojistik.test', role: 'carrier', carrierId: YILDIZ }
]
const ids: Record<string, string> = {}
for (const person of people) {
  const result = await signUp.api.signUpEmail({ body: { name: person.name, email: person.email, password: env.seedPassword, role: person.role, carrierId: person.carrierId ?? undefined } as never })
  ids[person.name] = result.user.id
}
await q(`DELETE FROM "session"`)
await q(`INSERT INTO user_settings (user_id) SELECT id FROM "user"`)
const INGRID = { id: ids['Ingrid Vermeulen'], name: 'Ingrid Vermeulen' }, KWAME = { id: ids['Kwame Mensah'], name: 'Kwame Mensah' }
const ZOFIA = { id: ids['Zofia Kowalczyk'], name: 'Zofia Kowalczyk' }, LUUK = { id: ids['Luuk de Graaf'], name: 'Luuk de Graaf' }
const dispatcherOf = new Map<number, { id: string | null; name: string }>([[KOWALCZYK, ZOFIA], [DEGRAAF, LUUK]])
const dispatcher = (carrierId: number) => {
  if (!dispatcherOf.has(carrierId)) dispatcherOf.set(carrierId, { id: null, name: faker.person.fullName() })
  return dispatcherOf.get(carrierId)!
}

// ---- vocabulary ------------------------------------------------------------------------------------------
const DESCRIPTIONS: Record<string, string[]> = {
  frozen: ['Frozen pierogi, {p} pallets, Biedronka promo week', 'Frozen pangasius fillets ex Hai Phong, {p} pallets', 'Collection: {p} pallets ice cream, Albert Heijn Zaandam, 2 drops', 'Returned goods, damaged wrap, {p} pallets frozen spinach',
    'Christmas turkeys, {p} pallets, deliver before 06:00', 'Frozen fries for Jumbo DC Veghel, {p} pallets', 'Frozen berry mix, {p} pallets, keep at −18 °C or colder', 'IQF peas and sweetcorn, {p} pallets, Lidl Heerenveen', 'Frozen pizza bases, {p} pallets, Dr. Oetker Leeuwarden', 'Reefer container {c}, frozen pangasius fillets ex Hai Phong'],
  chilled: ['Chilled dairy mixed load for Jumbo DC Breda, {p} pallets', 'Citrus from Valencia, {p} pallets, needs QC probe on arrival', 'Fresh poultry for Plus DC Hendrik-Ido-Ambacht, {p} pallets', 'Yoghurt and quark, {p} pallets, short shelf life',
    'Chilled ready meals, {p} pallets, Picnic hub Utrecht', 'Gouda wheels ex Bodegraven, {p} pallets', 'Fresh salmon ex Bergen, {p} pallets on ice', 'Cut flowers ex Aalsmeer, {p} trolleys booked as pallets', 'Table grapes ex Bari, {p} pallets, QC on arrival'],
  ambient: ['Empty roll cages back to Gebze depot', 'Packaging material, {p} pallets cartons and stretch wrap', 'Empty Euro pallets collection, {p} stacks', 'Dry goods cross-dock for Action DC Zwaagdijk, {p} pallets', 'Canned tomatoes ex Naples, {p} pallets',
    'Returns: {p} pallets mixed non-food', 'Bottled water, {p} pallets, heavy load', 'Empty crates back to Greenyard Bleiswijk, {p} stacks']
}
const CHAT: [string, string][] = [
  ['c', 'Driver is running about 20 minutes late, traffic on the A15 near Botlek.'], ['s', 'Noted. The door stays yours until 30 minutes past the window.'],
  ['c', 'Can we come earlier? The truck is already at Maasvlakte.'], ['s', 'The booked door is the first one free. Come to the gate and we will try to pull you forward.'],
  ['c', 'Driver is Marek, plate as booked. He has the CMR with him.'], ['s', 'Thanks. Gate 2 for dock bookings, report at the gatehouse first.'],
  ['c', 'Reefer is set to −20 °C, seal intact, pallets as booked.'], ['s', 'Two pallets came in with damaged wrap. Photos are with the checklist, CMR signed with a remark.'],
  ['c', 'driver is here 👍🏽'], ['s', 'Unloading is done. Paperwork is waiting at the gatehouse.'],
  ['c', 'Kierowca nie mówi po angielsku, proszę dzwonić do mnie w razie pytań.'], ['s', 'Understood, we will call you. Door and time stay as confirmed.'],
  ['c', 'Purchase order changed on our side, new number follows on the CMR.'], ['s', 'Fine, we book it in on the reference. Send the new number when you have it.'],
  ['c', 'Is there a place to wait if we are early? Driver needs his 45-minute break.'], ['s', 'Yes, yard lanes B1 to B6. Free time starts at the booked start, not before.']
]
const CHECK: Record<string, string[]> = {
  ambient: ['Check seal against paperwork', 'Count pallets against the order', 'Inspect wrap and labels', 'Sign the CMR'],
  chilled: ['Check seal against paperwork', 'Probe product temperature (2–6 °C)', 'Record reefer set point', 'Count pallets against the order', 'Sign the CMR'],
  frozen: ['Check seal against paperwork', 'Probe product temperature (−18 °C or colder)', 'Record reefer set point', 'Door open no longer than 20 minutes', 'Count pallets against the order', 'Sign the CMR']
}
const container = () => `${pick(['MSKU', 'MAEU', 'CMAU', 'HLXU', 'TGHU', 'OOLU'])} ${int(100000, 999999)} ${int(0, 9)}`
const plate = () => weighted([[() => `${faker.string.alpha({ length: 2, casing: 'upper' })}-${int(10, 99)}-${faker.string.alpha({ length: 2, casing: 'upper' })}`, 5], [() => `W${faker.string.alpha({ length: 2, casing: 'upper' })} ${int(1000, 9999)}${faker.string.alpha({ length: 1, casing: 'upper' })}`, 3], [() => `${int(10, 81)} ${faker.string.alpha({ length: 3, casing: 'upper' })} ${int(100, 999)}`, 2]] as const)()
const wt = (start: DateTime, end: DateTime) => `${start.toFormat('ccc d LLL')} ${start.toFormat('HH:mm')}–${end.toFormat('HH:mm')}`

// ---- bookings --------------------------------------------------------------------------------------------
type B = { id: number; ref: string; carrier: number; direction: string; load: string; status: string; door: number | null; start: DateTime; end: DateTime; pallets: number; weight: number | null; container: string | null; plate: string | null; po: string | null
  description: string; notes: string; attributes: { name: string; value: string }[]; decline: string | null; arrived: DateTime | null; atDoor: DateTime | null; completed: DateTime | null; created: DateTime; noChecklist?: boolean; quiet?: boolean }
const bookings: B[] = []
const refs = new Set<string>()
const newRef = () => { for (;;) { const ref = `BK-${int(100000, 999999)}`; if (!refs.has(ref)) { refs.add(ref); return ref } } }
const taken = new Map<string, [number, number][]>()
const free = (door: number, start: DateTime, end: DateTime) => !(taken.get(`${door}`) ?? []).some(([a, b]) => start.toMillis() < b && end.toMillis() > a)
const claim = (door: number, start: DateTime, end: DateTime) => { const list = taken.get(`${door}`) ?? []; list.push([start.toMillis(), end.toMillis()]); taken.set(`${door}`, list) }
const coldDoor = () => weighted([[4, 40], [3, 24], [2, 20], [1, 16]] as const)
const dryDoor = () => weighted([[5, 22], [6, 20], [7, 17], [8, 14], [9, 11], [10, 9], [11, 6.6], [12, 0.4]] as const)

function make(over: Partial<B> & { start: DateTime; status: string }): B {
  const load = over.load ?? weighted([['frozen', 36], ['chilled', 30], ['ambient', 34]] as const)
  const carrier = over.carrier ?? pickCarrier()
  const duration = weighted([[30, 14], [45, 18], [60, 30], [90, 24], [120, 10], [180, 4]] as const)
  const pallets = over.pallets ?? weighted([[int(1, 12), 20], [int(13, 26), 40], [int(27, 33), 34], [int(34, 66), 6]] as const)
  const c = chance(0.18) ? container() : null
  const template = pick(DESCRIPTIONS[load])
  const b: B = {
    id: bookings.length + 1, ref: newRef(), carrier, direction: weighted([["inbound", 62], ["outbound", 38]] as const), load, door: null, end: over.start.plus({ minutes: duration }), pallets,
    weight: chance(0.25) ? null : Math.round(pallets * int(380, 920)), container: template.includes('{c}') ? c ?? container() : c, plate: chance(0.12) ? null : plate(), po: chance(0.3) ? null : `45${int(10000000, 99999999)}`,
    description: '', notes: chance(0.2) ? pick(['Driver must report at the gatehouse with ID.', 'Tail-lift needed.', 'Two drops, this is the first.', 'Call dispatcher 30 minutes before arrival.\nGate code changes at 22:00.', 'Pallets are double-stacked.']) : '',
    attributes: load === 'ambient' || chance(0.5) ? [] : [{ name: 'Set temperature', value: load === 'frozen' ? '-18 °C' : '+4 °C' }, ...(chance(0.6) ? [{ name: 'Seal number', value: `${pick(['PL', 'NL', 'DE', 'TR'])}-${int(1000000, 9999999)}` }] : [])],
    decline: null, arrived: null, atDoor: null, completed: null, created: over.start.minus({ hours: int(20, 150) }), ...Object.fromEntries(Object.entries(over).filter(([, v]) => v !== undefined))
  } as B
  b.description = over.description ?? template.replace('{p}', String(b.pallets)).replace('{c}', b.container ?? '')
  if (b.created > now) b.created = now.minus({ minutes: int(30, 3000) })
  return b
}

function place(b: B, doors?: number[]) {
  const minutes = Math.round(b.end.diff(b.start).as('minutes'))
  for (let attempt = 0; attempt < 14; attempt++) {
    const door = doors ? doors[attempt % doors.length] : b.load === 'ambient' ? dryDoor() : coldDoor()
    if (free(door, b.start, b.end)) { b.door = door; claim(door, b.start, b.end); return true }
    if (!doors) { b.start = b.start.plus({ minutes: 30 * int(1, 6) }); b.end = b.start.plus({ minutes }) }
  }
  return false
}
const startOn = (day: DateTime) => day.plus({ hours: weighted([[int(5, 10), 55], [int(11, 16), 28], [int(17, 22), 12], [int(0, 4), 5]] as const), minutes: pick([0, 0, 15, 30, 30, 45]) })
const add = (b: B) => { bookings.push(b); return b }

function complete(b: B, storm = false) {
  b.arrived = b.start.plus({ minutes: storm ? int(20, 260) : weighted([[int(-25, 10), 70], [int(11, 45), 22], [int(46, 150), 8]] as const) })
  b.atDoor = b.arrived.plus({ minutes: int(4, storm ? 120 : 35) })
  const minutes = Math.round((b.load === 'frozen' ? 55 : 45) * Math.exp((rnd() + rnd() + rnd() - 1.5) * (storm ? 1.5 : 0.95)) + int(5, 25) + (b.door ? b.door * 2 : 0))
  b.completed = b.arrived.plus({ minutes })
}

// Day weights: busy Monday to Thursday, quiet Sundays, slow August, storm week in October, peak before Christmas.
const dayWeight = (day: DateTime) => {
  const week = [0, 1, 1.05, 1.05, 1, 0.8, 0.4, 0.14][day.weekday]
  const august = day.month === 8 ? 0.55 : 1
  const peak = day >= today.minus({ days: 20 }) ? 1.5 : 1
  const recent = 0.75 + 0.5 * (1 - Math.min(1, today.diff(day, 'days').days / 183))
  return week * august * peak * recent
}
const stormStart = DateTime.fromISO(`${today.year}-10-12`, { zone: env.siteTz })
const inStorm = (day: DateTime) => day >= stormStart && day < stormStart.plus({ days: 7 })

const scale = TOTAL / 1500
const pastTarget = Math.round(1172 * scale), pastDays = Array.from({ length: 183 }, (_, i) => today.minus({ days: i + 1 }))
const weightSum = pastDays.reduce((sum, day) => sum + dayWeight(day), 0)
for (const day of pastDays) {
  const count = Math.round((dayWeight(day) / weightSum) * pastTarget + rnd() - 0.5)
  for (let i = 0; i < count; i++) {
    const storm = inStorm(day)
    const status = weighted([['completed', storm ? 60 : 89], ['no-show', storm ? 28 : 3.6], ['cancelled', 5.4], ['declined', 3]] as const)
    const b = make({ start: startOn(day), status })
    if (status === 'completed' || status === 'no-show') { if (!place(b)) { b.status = 'cancelled' } }
    if (b.status === 'completed') complete(b, storm)
    if (b.status === 'declined') b.decline = pick(['No frozen door free that morning; please request the afternoon.', 'Site closed for stock count that day.', 'Outside receiving hours for that customer. Request 05:00–14:00.', 'Booking doubles BK already confirmed for this load.'])
    add(b)
  }
}
// The coming two weeks: confirmed bookings on doors and the open requests.
const ahead = Array.from({ length: 15 }, (_, i) => today.plus({ days: i }))
const aheadSum = ahead.reduce((sum, day) => sum + dayWeight(day), 0)
for (const day of ahead) {
  const share = dayWeight(day) / aheadSum
  for (let i = 0; i < Math.round(share * 178 * scale); i++) {
    const b = make({ start: startOn(day), status: 'confirmed' })
    if (b.start < now.plus({ minutes: 150 })) b.start = now.plus({ minutes: 150 + 30 * int(0, 12) }).startOf('hour'), b.end = b.start.plus({ minutes: 60 })
    if (!place(b)) b.status = 'requested', b.door = null
    add(b)
  }
  for (let i = 0; i < Math.round(share * 88 * scale); i++) {
    const b = make({ start: startOn(day.plus({ days: 1 })), status: 'requested', carrier: chance(0.3) ? KOWALCZYK : undefined })
    if (b.carrier === KOWALCZYK) b.load = 'frozen', b.description = pick(DESCRIPTIONS.frozen).replace('{p}', String(b.pallets)).replace('{c}', container())
    add(b)
  }
  if (chance(0.9)) add(make({ start: startOn(day), status: pick(['cancelled', 'cancelled', 'declined']), decline: 'No door free in that window; request after 14:00.' }))
}

// Today at the gate: due, late and overdue trucks, three in the yard, four at doors, one past its free time.
const gate = (minutes: number, status: string, over: Partial<B> = {}) => {
  const b = make({ start: now.plus({ minutes }).startOf('minute').set({ second: 0 }), status, ...over })
  b.start = b.start.minus({ minutes: b.start.minute % 5 }); b.end = b.start.plus({ minutes: 60 })
  place(b, b.load === 'ambient' ? [5, 6, 7, 8, 9, 10, 11] : [1, 2, 3, 4])
  return add(b)
}
gate(25, 'confirmed', { carrier: KOWALCZYK, load: 'frozen' }); gate(55, 'confirmed', { carrier: DEGRAAF, load: 'chilled' }); gate(80, 'confirmed'); gate(110, 'confirmed', { load: 'ambient' })
gate(-28, 'confirmed', { load: 'ambient' }); gate(-76, 'confirmed', { load: 'ambient' }); gate(-190, 'confirmed', { load: 'ambient' })
for (const [minutes, wait] of [[-40, 30], [-65, 50], [-20, 12]] as const) { const b = gate(minutes, 'arrived', { load: pick(['ambient', 'chilled']) }); b.arrived = now.minus({ minutes: wait }) }
for (const [minutes, wait] of [[-50, 44], [-95, 80], [-30, 25]] as const) { const b = gate(minutes, 'at-door'); b.arrived = now.minus({ minutes: wait }); b.atDoor = b.arrived.plus({ minutes: 8 }) }
const overdue = gate(-290, 'at-door', { carrier: active[5], load: 'ambient', description: 'Bottled water, 26 pallets, heavy load', pallets: 26 })
overdue.arrived = now.minus({ minutes: 275 }); overdue.atDoor = now.minus({ minutes: 250 })
// Two more trucks that outstayed their free time, on other doors.
for (const [minutes, carrier, text] of [[-345, active[6], 'Canned tomatoes, 30 pallets, floor loaded'], [-410, active[7], 'Garden furniture returns, 14 pallets']] as const) { const b = gate(minutes, 'at-door', { carrier, load: 'ambient', description: text }); b.arrived = now.minus({ minutes: -minutes - 15 }); b.atDoor = now.minus({ minutes: -minutes - 40 }) }

// Performance profile: a day sheet with about 120 arrivals and a full week of about 60 blocks on door 4.
if (perf) {
  const fill = (door: number, start: DateTime, load: string) => {
    const end = start.plus({ minutes: 30 })
    if (!free(door, start, end)) return false
    const b = make({ start, status: 'confirmed', load })
    b.end = end; b.door = door; claim(door, start, end); add(b)
    return true
  }
  let arrivals = bookings.filter(b => b.start.hasSame(today, 'day') && ['confirmed', 'arrived', 'at-door'].includes(b.status)).length
  for (let slot = 0; slot < 46 && arrivals < 120; slot++) for (const door of [5, 6, 7, 8, 9, 10, 11, 12]) if (arrivals < 120 && fill(door, today.plus({ minutes: 30 + slot * 30 }), 'ambient')) arrivals++
  const monday = today.startOf('week')
  let blocks = bookings.filter(b => b.door === 4 && b.start >= monday && b.start < monday.plus({ days: 7 })).length
  for (let day = 0; day < 7; day++) for (let slot = 0; slot < 11 && blocks < 60; slot++) if (fill(4, monday.plus({ days: day, minutes: 60 + slot * 120 }), 'frozen')) blocks++
}

// ---- hand-picked edge records ----------------------------------------------------------------------------
const zone = env.siteTz
const at = (isoLocal: string) => DateTime.fromISO(isoLocal, { zone })
const edge = (start: DateTime, minutes: number, status: string, over: Partial<B> = {}) => {
  const b = make({ start, status, ...over }); b.end = start.plus({ minutes })
  if (['confirmed', 'completed', 'arrived', 'at-door'].includes(status) && !b.door) place(b, b.load === 'ambient' ? [11, 10, 9, 8] : [1, 2, 3])
  if (status === 'completed' && !b.completed) complete(b)
  return add(b)
}
const tomorrow = today.plus({ days: 1 })
// Long text, 375px overflow checks: 140-character carrier, 200-character description, 45-character purchase order.
const longBooking = edge(tomorrow.plus({ hours: 10 }), 90, 'confirmed', { carrier: LONG_CARRIER + 1, load: 'frozen', po: 'PO-2026-NRW-VENLO-000000451998-REV-B-FROZEN-77', plate: 'VIE-KT 4471',
  description: 'Tiefkühlware gemischt: 14 Paletten Rahmspinat, 9 Paletten Pommes frites, 6 Paletten Beerenmischung und 4 Paletten Fischstäbchen für REWE Lager Köln-Langel, Anlieferung ausschließlich über Tor 2 nach Voranmeldung' })
edge(today.minus({ days: 3 }).plus({ hours: 9 }), 60, 'completed', { carrier: LONG_CARRIER, load: 'chilled' })
edge(tomorrow.plus({ hours: 13 }), 60, 'requested', { carrier: LONG_CARRIER, load: 'chilled' })
// Unicode carriers and markup-like text.
edge(today.minus({ days: 2 }).plus({ hours: 7 }), 60, 'completed', { carrier: 10, description: 'Cá tra phi lê đông lạnh, 22 pallet, từ Hải Phòng' })
edge(tomorrow.plus({ hours: 8 }), 60, 'confirmed', { carrier: 11, load: 'chilled', description: 'Φέτα και γιαούρτι, 18 παλέτες, για Albert Heijn Zaandam' })
edge(tomorrow.plus({ hours: 15 }), 45, 'requested', { carrier: 12, load: 'frozen', description: '冷冻水饺 24 托盘，鹿特丹转运' })
const markup = edge(tomorrow.plus({ hours: 6 }), 60, 'confirmed', { carrier: KOWALCZYK, load: 'frozen', description: '<script>alert(1)</script> <b>Frozen peas</b> &amp; carrots "A-grade" \\ 12 pallets', pallets: 12,
  notes: '  Leading spaces kept.\nSecond line with <i>markup</i> & an ampersand.\n\'Quotes\' and a back\\slash.  ', attributes: [{ name: 'Seal number', value: '<b>PL-0044817</b>' }, { name: 'Set temperature', value: '-18 °C & colder' }] })
// Extreme numbers.
edge(today.minus({ days: 5 }).plus({ hours: 14 }), 15, 'completed', { carrier: DEGRAAF, load: 'ambient', pallets: 0, weight: 0, description: 'Collecting empties: 0 pallets booked, roll cages only' })
edge(tomorrow.plus({ hours: 11 }), 720, 'confirmed', { carrier: NOORDZEE, load: 'ambient', pallets: 9999, weight: 1250000.555, description: 'Project cargo: 9,999 pallet positions of bottled water for the festival season, staged over one shift' })
const instant = edge(today.minus({ days: 6 }).plus({ hours: 16 }), 30, 'completed', { carrier: active[9], load: 'ambient' }); instant.arrived = instant.start; instant.atDoor = instant.start; instant.completed = instant.start
const abandoned = edge(today.minus({ days: 47 }).plus({ hours: 9 }), 60, 'completed', { carrier: active[14], load: 'ambient', description: 'Trailer with returns: 4 pallets mixed non-food, left in the yard by the haulier' })
abandoned.arrived = abandoned.start.plus({ minutes: 10 }); abandoned.atDoor = abandoned.arrived.plus({ minutes: 30 }); abandoned.completed = abandoned.arrived.plus({ minutes: 53280 })
// Date edges: across midnight, first of the month and year, both clock changes, identical starts, far future, two years old.
edge(today.plus({ days: 6 - ((today.weekday + 6) % 7) }).plus({ hours: 23, minutes: 30 }), 120, 'confirmed', { carrier: KOWALCZYK, load: 'frozen' })
edge(today.minus({ days: 4 }).plus({ hours: 23 }), 120, 'completed', { carrier: DEGRAAF, load: 'chilled' })
edge(today.startOf('month'), 60, today.startOf('month') < today ? 'completed' : 'confirmed', { load: 'ambient' })
edge(today.startOf('year'), 60, 'completed', { load: 'ambient', description: 'New Year stock return, 8 pallets mixed dry goods' })
edge(at(`${today.year}-10-25T02:30`), 60, 'completed', { load: 'ambient', description: 'Night delivery in the repeated hour, 10 pallets cartons' })
edge(at(`${today.year}-03-29T01:30`), 120, 'completed', { load: 'ambient', description: 'Night delivery across the clock change, 12 pallets cartons' })
for (const door of [5, 6, 7]) { const b = make({ start: tomorrow.plus({ hours: 8 }), status: 'confirmed', load: 'ambient' }); b.end = b.start.plus({ minutes: 60 }); if (free(door, b.start, b.end)) { b.door = door; claim(door, b.start, b.end) } else b.status = 'requested'; add(b) }
edge(today.plus({ months: 14 }).plus({ hours: 9 }), 60, 'confirmed', { carrier: active[20], load: 'ambient', door: 12, description: 'Dry goods cross-dock, 20 pallets (date looks mistyped: 14 months ahead)' })
edge(today.minus({ years: 2 }).plus({ hours: 10 }), 60, 'completed', { load: 'ambient' })
// Many related records.
const chatty = edge(tomorrow.plus({ hours: 12 }), 90, 'confirmed', { carrier: KOWALCZYK, load: 'frozen', description: 'Frozen pierogi, 33 pallets, weekly Biedronka run', pallets: 33, quiet: true })
edge(tomorrow.plus({ hours: 16 }), 60, 'confirmed', { carrier: DEGRAAF, load: 'chilled', attributes: Array.from({ length: 60 }, (_, i) => ({ name: `Lot ${String(i + 1).padStart(2, '0')} best before`, value: today.plus({ days: 20 + i }).toISODate()! })) })
const bigList = edge(tomorrow.plus({ hours: 18 }), 120, 'confirmed', { carrier: KOWALCZYK, load: 'frozen', description: 'Mixed frozen order, 120 order lines to check, 31 pallets', pallets: 31 })
const wanderer = edge(today.plus({ days: 2 }).plus({ hours: 9 }), 60, 'confirmed', { carrier: DEGRAAF, load: 'chilled', description: 'Chilled dairy mixed load for Jumbo DC Breda, 26 pallets', pallets: 26 })
// Near-duplicate plates and quiet conversations for the newcomer checks.
edge(tomorrow.plus({ hours: 9, minutes: 30 }), 60, 'confirmed', { carrier: KOWALCZYK, load: 'frozen', plate: 'WGM 5121K' })
edge(tomorrow.plus({ hours: 14 }), 60, 'requested', { carrier: KOWALCZYK, load: 'frozen', plate: 'WGM5121K', quiet: true })

// ---- write bookings and what hangs off them ---------------------------------------------------------------
const iso = (d: DateTime | null) => (d ? d.toUTC().toISO() : null)
await bulk('bookings', ['id', 'ref', 'carrier_id', 'direction', 'load_type', 'status', 'door', 'start_at', 'end_at', 'pallets', 'weight_kg', 'container_no', 'plate', 'po', 'description', 'notes', 'attributes', 'decline_reason', 'arrived_at', 'at_door_at', 'completed_at', 'created_by', 'updated_by_name', 'created_at', 'updated_at'],
  bookings.map(b => [b.id, b.ref, b.carrier, b.direction, b.load, b.status, b.door, iso(b.start), iso(b.end), b.pallets, b.weight, b.container, b.plate, b.po, b.description, b.notes, JSON.stringify(b.attributes), b.decline, iso(b.arrived), iso(b.atDoor), iso(b.completed),
    dispatcher(b.carrier).id, b.status === 'requested' ? dispatcher(b.carrier).name : 'Ingrid Vermeulen', iso(b.created), iso(b.completed ?? b.created)]))
await q(`SELECT setval('bookings_id_seq', (SELECT max(id) FROM bookings))`)

const historyRows: unknown[][] = [], messageRows: unknown[][] = [], checklistRows: unknown[][] = [], chargeRows: unknown[][] = [], notificationRows: unknown[][] = []
const hist = (b: B, actor: { id: string | null; name: string }, kind: string, summary: string, oldValue: string | null, newValue: string | null, when: DateTime) => historyRows.push([b.id, actor.id, actor.name, kind, summary, oldValue, newValue, iso(when)])
const msg = (b: B, kind: string, actor: { id: string | null; name: string }, side: string, body: string, when: DateTime) => messageRows.push([b.id, kind, actor.id, actor.name, side, body, iso(when > now ? now.minus({ minutes: int(1, 600) }) : when)])
const note = (userId: string, b: B, kind: string, title: string, body: string, actor: string, when: DateTime, read: boolean, href?: string) => notificationRows.push([userId, b.id, kind, title, body, href ?? `/bookings/${b.id}`, actor, read ? iso(when.plus({ minutes: 20 })) : null, iso(when)])
const carrierUser = (b: B) => (b.carrier === KOWALCZYK ? ZOFIA.id : b.carrier === DEGRAAF ? LUUK.id : null)
const recent = (when: DateTime) => when > now.minus({ days: 12 }) && when <= now

for (const b of bookings) {
  const who = dispatcher(b.carrier)
  const planner = chance(0.78) ? INGRID : KWAME
  const crew = chance(0.7) ? KWAME : INGRID
  const requestedWindow = `${wt(b.start, b.end)}, No door yet`
  hist(b, who, 'requested', 'Requested', null, requestedWindow, b.created)
  if (recent(b.created) && b.status === 'requested') for (const s of [INGRID, KWAME]) note(s.id, b, 'requested', `${b.ref} requested by ${carrierNames[b.carrier - 1]}`, `${wt(b.start, b.end)}, ${b.load}, ${b.pallets} pallets. Waiting for a door.`, who.name, b.created, s === KWAME || chance(0.55))
  const confirmedAt = b.created.plus({ minutes: int(8, 400) })
  const user = carrierUser(b)
  if (b.door) {
    hist(b, planner, 'confirmed', `Confirmed on door ${b.door}`, requestedWindow, `${wt(b.start, b.end)}, Door ${b.door}`, confirmedAt)
    if (!b.quiet) msg(b, 'event', planner, 'site', `Confirmed: ${wt(b.start, b.end)}, Door ${b.door}`, confirmedAt)
    if (user && recent(confirmedAt)) note(user, b, 'confirmed', `${b.ref} confirmed on door ${b.door}`, `${wt(b.start, b.end)}, door ${b.door}. Status: confirmed.`, planner.name, confirmedAt, chance(0.7))
  }
  if (b.status === 'declined') { hist(b, planner, 'declined', 'Declined', null, b.decline, confirmedAt); msg(b, 'event', planner, 'site', `Declined: ${b.decline}`, confirmedAt) }
  if (b.status === 'cancelled') hist(b, chance(0.6) ? who : planner, 'cancelled', 'Cancelled', requestedWindow, null, confirmedAt.plus({ hours: int(1, 20) }))
  if (b.status === 'no-show') { hist(b, crew, 'no-show', 'Marked no-show', null, null, b.end.plus({ minutes: int(30, 200) })); msg(b, 'event', crew, 'site', 'Marked no-show', b.end.plus({ minutes: 60 })) }
  if (!b.quiet && b.status !== 'requested' && chance(perf ? 0.95 : 0.62)) {
    const from = int(0, CHAT.length / 2 - 1) * 2, lines = perf ? Array.from({ length: chance(0.5) ? 6 : 4 }, (_, i) => CHAT[(from + i) % CHAT.length]) : CHAT.slice(from, from + (chance(0.4) ? 4 : 2))
    lines.forEach(([side, body], i) => msg(b, 'message', side === 'c' ? who : planner, side === 'c' ? 'carrier' : 'site', body, (b.arrived ?? b.start).minus({ minutes: 90 - i * int(4, 12) })))
  }
  if (b.arrived) {
    hist(b, crew, 'arrived', 'Arrived at the gate', null, b.arrived.toFormat('HH:mm'), b.arrived); if (!b.quiet) msg(b, 'event', crew, 'site', `Arrived at the gate ${b.arrived.toFormat('HH:mm')}`, b.arrived)
    if (user && recent(b.arrived)) note(user, b, 'arrived', `${b.ref} arrived at the gate`, `Checked in ${b.arrived.toFormat('HH:mm')} by ${crew.name}.`, crew.name, b.arrived, chance(0.6))
  }
  if (b.atDoor) hist(b, crew, 'at-door', `Sent to door ${b.door}`, null, b.atDoor.toFormat('HH:mm'), b.atDoor)
  const skipList = b.status === 'completed' && b.id % 9 === 0
  if (!skipList) (b === bigList ? Array.from({ length: 120 }, (_, i) => `Order line ${String(i + 1).padStart(3, '0')}: count cartons and check best-before date`) : b === markup ? [...CHECK.frozen, '<script>alert(1)</script> check "pallet 7" & re-wrap'] : CHECK[b.load])
    .forEach((label, i) => checklistRows.push([b.id, label, b.status === 'completed' || (b === bigList && i < 37), i]))
  if (b.completed) {
    hist(b, crew, 'completed', 'Completed', null, b.completed.toFormat('HH:mm'), b.completed); if (!b.quiet) msg(b, 'event', crew, 'site', `Completed ${b.completed.toFormat('HH:mm')}`, b.completed)
    if (user && recent(b.completed)) note(user, b, 'completed', `${b.ref} completed`, `Left the site ${b.completed.toFormat('HH:mm')}.`, crew.name, b.completed, chance(0.6))
    const over = b.completed.toMillis() - (Math.max(b.start.toMillis(), b.arrived!.toMillis()) + 120 * 60000)
    if (over > 0) {
      const hours = Math.ceil(over / 3600000), age = today.diff(b.completed, 'days').days
      const settled = b === abandoned || b.carrier === NOORDZEE || b.carrier === KOWALCZYK ? b.carrier !== KOWALCZYK || age > 25 || chance(0.5) : chance(age > 90 ? 0.93 : age > 30 ? 0.8 : 0.5)
      chargeRows.push([b.id, b.carrier, b.ref, iso(b.completed), hours, hours * 60, null, settled ? iso(b.completed.plus({ days: int(3, 21) })) : null, settled ? 'Ingrid Vermeulen' : null])
      hist(b, crew, 'charge', 'Detention charge raised', null, `${hours} h over, € ${(hours * 60).toFixed(2)}`, b.completed)
    }
  }
}
// The booking moved 45 times, the 2,400-message conversation, and unread threads for the heavy personas.
for (let i = 0; i < 45; i++) hist(wanderer, i % 5 === 4 ? KWAME : INGRID, 'moved', 'Moved', `${wt(wanderer.start.minus({ minutes: 30 * (45 - i) }), wanderer.end.minus({ minutes: 30 * (45 - i) }))}, Door ${wanderer.door}`, `${wt(wanderer.start.minus({ minutes: 30 * (44 - i) }), wanderer.end.minus({ minutes: 30 * (44 - i) }))}, Door ${wanderer.door}`, now.minus({ hours: 46 - i }))
const longTalk = ['Truck {n} of the weekly run is loaded, 33 pallets pierogi.', 'Noted, door 2 as usual. Free time runs from the booked start.', 'Driver changed: Paweł instead of Marek, same plate.', 'Thanks, gatehouse has the name.', 'Temperature log attached to the CMR, −21 °C at loading.', 'Probe at the door read −19 °C. Accepted.',
  'Can the Thursday truck come at 05:30 instead?', 'Yes, door 2 is free from 05:00. Send it as a request and I confirm.', 'Biedronka asks for the pallet labels on the short side.', 'Passed on to the dock crew.', 'driver is here 👍🏽', 'Unloaded, 33 of 33. Paperwork at the gatehouse.']
for (let i = 0; i < 2400; i++) msg(chatty, 'message', i % 2 ? INGRID : ZOFIA, i % 2 ? 'site' : 'carrier', longTalk[i % longTalk.length].replace('{n}', String(Math.floor(i / 12) + 1)), now.minus({ minutes: (2400 - i) * 37 }))
msg(markup, 'message', ZOFIA, 'carrier', 'Label says <b>A-grade</b> & "keep frozen".\nSecond line: back\\slash and <script>alert(1)</script>.', now.minus({ hours: 5 }))
msg(longBooking, 'message', { id: null, name: 'Jürgen Müller-Lüdenscheidt' }, 'carrier', 'Fahrer kommt über die A67, Ankunft etwa 09:40. Bitte Tor 2 freihalten.', now.minus({ hours: 3 }))
msg(longBooking, 'message', INGRID, 'site', 'Tor 2 is yours from 10:00. Report at the gatehouse first.', now.minus({ hours: 2, minutes: 40 }))

await bulk('booking_history', ['booking_id', 'actor_id', 'actor_name', 'kind', 'summary', 'old_value', 'new_value', 'created_at'], historyRows)
messageRows.sort((a, b) => String(a[6]).localeCompare(String(b[6])))
await bulk('messages', ['booking_id', 'kind', 'author_id', 'author_name', 'author_side', 'body', 'created_at'], messageRows)
await bulk('checklist_items', ['booking_id', 'label', 'done', 'position'], checklistRows)
await q(`UPDATE bookings b SET message_count = m.n, last_message_at = m.last_at, last_message = m.body FROM (
  SELECT DISTINCT ON (booking_id) booking_id, count(*) OVER (PARTITION BY booking_id)::int AS n, max(created_at) OVER (PARTITION BY booking_id) AS last_at, left(body, 200) AS body FROM messages ORDER BY booking_id, id DESC) m WHERE m.booking_id = b.id`)

// Detention: one carrier owes 1,204,875.50 in all, with a 48,600.00 charge and a -120.00 correction.
const noordzee = bookings.filter(b => b.carrier === NOORDZEE && b.status === 'completed')
const fallback = bookings.filter(b => b.status === 'completed')
const big: [number, number, number, string | null][] = [[402300, 6705, 118, null], [377460.5, 6291, 97, 'Balance carried over from the yard ledger'], [251175, 4186, 74, null], [125400, 2090, 41, null], [48600, 810, 52, null], [60, 1, 9, null], [-120, -2, 4, 'Correction: two hours charged twice on the previous line']]
big.forEach(([amount, hours, age, text], i) => { const b = noordzee[i] ?? fallback[i * 7]; chargeRows.push([noordzee[i] ? b.id : null, NOORDZEE, b.ref, iso(today.minus({ days: age }).plus({ hours: 11 })), hours, amount, text, null, null]) })
// Two regular carriers with a run of small charges each, the everyday case next to the one large debtor.
for (const [n, carrier] of [active[8], active[9]].entries()) for (let i = 0; i < 6; i++) { const b = fallback[40 + n * 11 + i * 5]; chargeRows.push([null, carrier, b.ref, iso(today.minus({ days: 2 + i * 8 + n }).plus({ hours: 10 })), 1 + (i % 3), 60 * (1 + (i % 3)), null, null, null]) }
// Kowalczyk, Zofia's company, always owes something: two charges in the everyday profile, forty-eight in the perf profile.
if (!perf) for (let i = 0; i < 2; i++) chargeRows.push([null, KOWALCZYK, fallback[5 + i * 9].ref, iso(today.minus({ days: 6 + i * 33 }).plus({ hours: 9 })), 2, 120, null, null, null])
if (perf) for (let i = 0; i < 48; i++) chargeRows.push([null, KOWALCZYK, fallback[i * 3].ref, iso(today.minus({ days: 3 + (i % 20) }).plus({ hours: 9 })), 1 + (i % 4), 60 * (1 + (i % 4)), null, null, null])
// The perf profile holds about 700 charges: older ones, most of them settled, spread over the active carriers.
if (perf) for (let i = 0; i < 300; i++) { const b = fallback[(i * 7) % fallback.length]; const raised = today.minus({ days: 20 + (i % 150) }).plus({ hours: 8 + (i % 9) }); const hours = 1 + (i % 5); chargeRows.push([null, active[i % active.length], b.ref, iso(raised), hours, hours * 60, null, i % 10 < 8 ? iso(raised.plus({ days: 3 + (i % 15) })) : null, i % 10 < 8 ? 'Ingrid Vermeulen' : null]) }
await bulk('charges', ['booking_id', 'carrier_id', 'booking_ref', 'raised_at', 'hours_over', 'amount', 'note', 'settled_at', 'settled_by'], chargeRows)

// Everyone has read their conversations, except a few threads left unread.
await q(`INSERT INTO conversation_reads (user_id, booking_id, last_read_id) SELECT u.id, b.id, (SELECT max(id) FROM messages m WHERE m.booking_id = b.id)
  FROM "user" u JOIN bookings b ON (u.role = 'scheduler' OR b.carrier_id = u."carrierId") WHERE b.message_count > 0`)
const unreadFor = async (reader: { id: string }, author: { id: string | null; name: string }, side: string, carrier: number, bodies: string[]) => {
  const targets = bookings.filter(b => b.carrier === carrier && b.status === 'confirmed' && !b.quiet && b !== chatty).slice(0, bodies.length)
  for (const [i, b] of targets.entries()) {
    await q(`INSERT INTO messages (booking_id, kind, author_id, author_name, author_side, body, created_at) VALUES ($1,'message',$2,$3,$4,$5,$6)`, [b.id, author.id, author.name, side, bodies[i], iso(now.minus({ minutes: 14 + i * 31 }))])
    await q(`UPDATE bookings SET message_count = message_count + 1, last_message = $2, last_message_at = $3 WHERE id = $1`, [b.id, bodies[i], iso(now.minus({ minutes: 14 + i * 31 }))])
    await q(`INSERT INTO conversation_reads (user_id, booking_id, last_read_id) SELECT u.id, $1, (SELECT max(id) FROM messages WHERE booking_id = $1) FROM "user" u WHERE u.id <> $2 AND (u.role = 'scheduler' OR u."carrierId" = $3) ON CONFLICT (user_id, booking_id) DO UPDATE SET last_read_id = EXCLUDED.last_read_id`, [b.id, reader.id, carrier])
    note(reader.id, b, 'message', `${author.name} wrote about ${b.ref}`, bodies[i], author.name, now.minus({ minutes: 14 + i * 31 }), false, `/messages/${b.id}`)
  }
}
await unreadFor(INGRID, ZOFIA, 'carrier', KOWALCZYK, ['Driver for tomorrow is Marek again, plate WGM 5121K.', 'Can you hold the door 15 minutes? Ferry from Świnoujście is late.'])
await unreadFor(ZOFIA, INGRID, 'site', KOWALCZYK, ['Gate 2 is closed for resurfacing on Thursday, use gate 1 and follow the yard marshal.'])
await unreadFor(LUUK, KWAME, 'site', DEGRAAF, ['Your chilled load is booked on door 3. Bring the temperature printout to the gatehouse.'])
await bulk('notifications', ['user_id', 'booking_id', 'kind', 'title', 'body', 'href', 'actor_name', 'read_at', 'created_at'], notificationRows)

await q(`INSERT INTO app_meta (key, value) VALUES ('seed', $1), ('seeded_at', $2)`, [profile, now.toISO()])
const counts = await q(`SELECT status, count(*)::int AS n FROM bookings GROUP BY status ORDER BY n DESC`)
log.info({ profile, carriers: carrierNames.length, bookings: bookings.length, messages: messageRows.length, history: historyRows.length, charges: chargeRows.length, statuses: Object.fromEntries(counts.map(r => [r.status, r.n])) }, 'seeded')
await pool.end()
