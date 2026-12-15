// Idempotent seed: staff accounts, 620 teams, 350 districts, step kinds, 40 permit types with routings and
// handbooks, and 300 applications (or 5,000 with --perf) carrying every data trait of the case.
// Faker runs from a fixed seed so every run produces the same data. --reset empties the domain tables first.
import { faker, fakerFR, fakerDE, fakerVI, fakerJA } from '@faker-js/faker'
import { hashPassword } from 'better-auth/crypto'
import { pool } from '../src/db.js'
import { migrate } from './services.mjs'

const perf = process.argv.includes('--perf')
const reset = process.argv.includes('--reset') || perf
const COUNT = perf ? 5000 : 300
for (const f of [faker, fakerFR, fakerDE, fakerVI, fakerJA]) f.seed(20261215)
const pick = arr => arr[faker.number.int({ min: 0, max: arr.length - 1 })]
const q = (text, params) => pool.query(text, params)

if (!process.argv.includes('--no-migrate')) migrate()

// ---- accounts ---------------------------------------------------------------------------------
const password = process.env.SEED_PASSWORD
const users = [
  { id: 'u-designer', name: 'Dana Moreau', email: 'designer@example.test', role: 'designer', image: null },
  { id: 'u-reviewer', name: 'Riley Laurent', email: 'reviewer@example.test', role: 'reviewer', image: null },
  { id: 'u-reviewer2', name: 'Nguyễn Thị Hương', email: 'reviewer2@example.test', role: 'reviewer', image: null },
  { id: 'u-reviewer3', name: 'Yasmin Haddad ياسمين', email: 'reviewer3@example.test', role: 'reviewer', image: null },
  { id: 'u-reviewer4', name: 'Bartholomew Fitzgerald-Montgomery-Vandenberghe of the Northern Residential Review Unit', email: 'reviewer4@example.test', role: 'reviewer', image: null }
]
if (reset) {
  await q('truncate notification, activity, application, handbook, routing_version, routing, permit_type, step_kind, district, team restart identity cascade')
  await q('delete from session')
  await q(`update user_prefs set locale = 'en', notify = '{"publication":["email","inbox"],"assignment":["email","inbox"]}'`)
}
const hash = await hashPassword(password)
for (const u of users) {
  await q(`insert into "user" (id, name, email, "emailVerified", role, image) values ($1, $2, $3, true, $4, $5)
    on conflict (id) do update set name = excluded.name, email = excluded.email, role = excluded.role`, [u.id, u.name, u.email, u.role, u.image])
  await q(`insert into account (id, "accountId", "providerId", "userId", password) values ($1, $2, 'credential', $2, $3)
    on conflict (id) do update set password = excluded.password`, [`acc-${u.id}`, u.id, hash])
  await q(`insert into user_prefs (user_id) values ($1) on conflict do nothing`, [u.id])
}

// ---- teams and districts ----------------------------------------------------------------------
const areas = ['North District', 'South District', 'East District', 'West District', 'Old Town', 'Harbour', 'Riverside', 'Hillcrest', 'Airport Zone', 'University Quarter']
const domains = ['Zoning Review', 'Fire Safety', 'Structural Engineering', 'Heritage Protection', 'Environmental Impact', 'Accessibility Compliance', 'Public Notice Office', 'Traffic and Mobility', 'Water and Drainage', 'Energy Performance']
const uses = ['Residential', 'Commercial', 'Industrial', 'Mixed Use', 'Public Buildings', 'Temporary Structures']
const teams = []
for (const d of domains) for (const a of areas) for (const u of uses) teams.push(`${d} – ${a} – ${u}`)
// 600 combinations; add the near-identical numbered teams and very long names up to 120 characters.
for (let i = 1; i <= 3; i++) teams.push(`Zoning Review – North District – Residential ${i}`)
const longTeams = [
  'Zoning Review – North District – Residential Densification and Infill Development Coordination Unit (Extended Hours)',
  'Fire Safety – Old Town – High-Rise and Assembly Occupancies Special Inspection Taskforce for Listed Buildings & Annexes',
  'Heritage Protection – Riverside – Conservation Area Consents, Façade Restorations and Archaeological Watching Briefs',
  'Équipe d’instruction des permis – Quartier de l’Église Saint-Étienne – Bâtiments résidentiels et commerces de proximité',
  '建築確認審査チーム – 港区 – 共同住宅および複合用途建築物',
  'Accessibility Compliance – University Quarter – Lecture Halls, Libraries and Student Residences Retrofitting Programme'
]
teams.push(...longTeams)
while (teams.length < 620) teams.push(`${pick(domains)} – ${pick(areas)} – Unit ${teams.length}`)
await q('insert into team (id, name) select i, n from unnest($1::text[]) with ordinality as t(n, i) on conflict (id) do update set name = excluded.name', [teams.slice(0, 620)])

const districts = ['Saint-Étienne', 'Old Town', 'Harbour', 'Hauptstraße Viertel', 'Quận Ba Đình', '港区', 'Riverside', 'Hillcrest', 'University Quarter', 'Airport Zone']
const districtNames = [...districts]
for (let i = 1; districtNames.length < 350; i++) districtNames.push(`${pick(['North', 'South', 'East', 'West', 'Central', 'Upper', 'Lower'])} ${fakerFR.location.street().replace(/^(rue|avenue|boulevard|place|impasse|allée|chemin|quai)\s+(de la |de l'|du |des |de |d')?/i, '')} ${i}`)
await q('insert into district (id, name) select i, n from unnest($1::text[]) with ordinality as t(n, i) on conflict (id) do update set name = excluded.name', [districtNames])

// ---- step kinds -------------------------------------------------------------------------------
const kinds = [
  { kind: 'intake', label: 'Intake', schema: { type: 'object', properties: {
    intakeChannel: { type: 'string', title: 'Intake channel', description: 'Which channels feed this step.', enum: ['paper', 'online', 'paper and online'], default: 'paper and online' },
    completenessCheck: { type: 'boolean', title: 'Completeness check', description: 'Reviewers tick every required document before routing on.', default: true } } } },
  { kind: 'review', label: 'Review', schema: { type: 'object', properties: {
    peerReview: { type: 'boolean', title: 'Peer review', description: 'A second reviewer confirms the outcome.', default: false },
    checklist: { type: 'string', title: 'Checklist name', description: 'The checklist reviewers fill in at this step.', maxLength: 120 } } } },
  { kind: 'inspection', label: 'Inspection', schema: { type: 'object', required: ['inspectionType'], properties: {
    inspectionType: { type: 'string', title: 'Inspection type', description: 'What the inspector visits or checks.', enum: ['site visit', 'document review', 'structural', 'fire safety'] },
    requiredCertification: { type: 'string', title: 'Required certification', description: 'Certification the inspector must hold.', minLength: 2, maxLength: 120 } } } },
  { kind: 'public-notice', label: 'Public notice', schema: { type: 'object', required: ['noticeDays', 'publicationChannel'], properties: {
    noticeDays: { type: 'integer', title: 'Notice days', description: 'How long the notice stays public before the step can close.', minimum: 7, maximum: 90, default: 21 },
    publicationChannel: { type: 'string', title: 'Publication channel', description: 'Where the notice is published.', enum: ['town hall board', 'city website', 'local newspaper'], default: 'city website' } } } },
  { kind: 'decision', label: 'Decision', schema: { type: 'object', required: ['outcome'], properties: {
    outcome: { type: 'string', title: 'Outcome', description: 'The decision an application reaching this step receives.', enum: ['approved', 'refused', 'approved with conditions'], default: 'approved' },
    letterTemplate: { type: 'string', title: 'Letter template', description: 'The decision letter sent to the applicant.', maxLength: 120 } } } }
]
for (const [i, k] of kinds.entries()) await q('insert into step_kind (kind, label, schema, position) values ($1, $2, $3, $4) on conflict (kind) do update set label = excluded.label, schema = excluded.schema, position = excluded.position', [k.kind, k.label, k.schema, i])

// ---- permit types -----------------------------------------------------------------------------
const typeNames = [
  'Building permit – single-family house', 'Building permit – multi-family residential building', 'Extension or conversion of an existing building',
  'Demolition permit', 'Change of use – shop to restaurant', 'Façade renovation in a conservation area', 'Solar panels on a listed building',
  'Commercial building permit – shopping centres, office parks and mixed-use developments over 5,000 m²', 'Swimming pool', 'Garage or carport',
  'Fence, wall or gate', 'Signage and advertising', 'Tree felling in a protected zone', 'Temporary structure – event tent', 'Road occupation for scaffolding',
  'Industrial building', 'School and public building', 'Agricultural building', 'Telecom mast', 'Wind turbine',
  'Heritage restoration', 'Basement excavation', 'Roof terrace', 'Dormer window', 'Accessory dwelling unit',
  'Hotel or guesthouse', 'Restaurant terrace on public land', 'Parking structure', 'Petrol station', 'Warehouse',
  'Hospital extension', 'Sports facility', 'Church or place of worship – Église et lieux de culte, rénovation intérieure', 'Market hall', 'Bridge or footbridge',
  'Underground cable works', 'Lift installation', 'Energy retrofit', 'Shopfront alteration', 'Houseboat mooring'
]
const defaultDocs = ['Site plan', 'Proof of ownership', 'Floor plans', 'Elevation drawings', 'Photos of the site'].map((label, i) => ({ id: `doc-${i + 1}`, label }))
for (const [i, name] of typeNames.entries()) {
  const id = i + 1
  const docs = name.startsWith('Temporary structure') ? [] : defaultDocs.slice(0, 3 + (i % 3))
  const description = i % 4 === 0 ? null : `Applications for ${name.toLowerCase()} in the city.`
  await q(`insert into permit_type (id, code, name, description, required_docs) values ($1, $2, $3, $4, $5)
    on conflict (id) do ${reset ? 'update set code = excluded.code, name = excluded.name, description = excluded.description, required_docs = excluded.required_docs' : 'nothing'}`, [id, `PT-${String(id).padStart(3, '0')}`, name, description, JSON.stringify(docs)])
}
await q(`select setval('permit_type_id_seq', (select max(id) from permit_type))`)

const node = (id, label, kind, x, y, extra = {}) => ({ id, label, kind, teamId: extra.teamId ?? null, slaDays: extra.slaDays ?? null, handbookSection: extra.handbookSection ?? null, settings: extra.settings ?? {}, position: { x, y } })
function standardRouting(typeIndex) {
  const nodes = [
    node('intake', 'Intake', 'intake', 0, 120, { teamId: 1 + typeIndex, slaDays: 5, handbookSection: 'Intake', settings: { intakeChannel: 'paper and online', completenessCheck: true } }),
    node('zoning', 'Zoning review', 'review', 260, 120, { teamId: 601, slaDays: 20, handbookSection: 'Zoning review', settings: { peerReview: false, checklist: 'Zoning checklist' } }),
    node('notice', 'Public notice', 'public-notice', 520, 40, { teamId: 61, slaDays: 30, handbookSection: 'Public notice', settings: { noticeDays: 21, publicationChannel: 'city website' } }),
    node('decision', 'Decision', 'decision', 780, 40, { teamId: 121, slaDays: 10, handbookSection: 'Decision', settings: { outcome: 'approved' } }),
    node('refused', 'Refusal', 'decision', 780, 220, { teamId: 121, slaDays: null, handbookSection: 'Decision', settings: { outcome: 'refused' } })
  ]
  const edges = [
    { source: 'intake', target: 'zoning', label: 'complete' },
    { source: 'zoning', target: 'notice', label: 'approved' },
    { source: 'zoning', target: 'intake', label: 'needs changes' },
    { source: 'zoning', target: 'refused', label: 'refused' },
    { source: 'notice', target: 'decision', label: 'notice period ended' }
  ]
  if (typeIndex === 0) {
    nodes.push(node('zoning2', 'Zoning Review 2', 'review', 520, 220, { teamId: 602, slaDays: 15, handbookSection: 'Zoning review' }))
    edges.push({ source: 'zoning', target: 'zoning2', label: 'second opinion' }, { source: 'zoning2', target: 'notice', label: 'approved' })
  }
  if (typeIndex === 2) {
    nodes.push(node('structural', 'Structural and fire-safety coordination review for multi-occupancy buildings: Brandschutzkoordinationsprüfungsverfahrensstelle', 'inspection', 520, 220, { teamId: 605, slaDays: 365, settings: { inspectionType: 'structural', requiredCertification: 'Chartered structural engineer' } }))
    nodes.push(node('heritage', '<b>Heritage</b> check & "listed" façades \\ <script>alert(1)</script>', 'review', 520, 330, { teamId: 606, slaDays: 0 }))
    edges.push({ source: 'zoning', target: 'structural', label: 'structural works' }, { source: 'structural', target: 'heritage', label: 'certified' }, { source: 'heritage', target: 'notice', label: 'approved' })
  }
  return { nodes, edges }
}
function perfRouting() {
  const nodes = [node('intake', 'Intake', 'intake', 0, 300, { slaDays: 5 })]
  const edges = []
  for (let i = 1; i <= 38; i++) {
    nodes.push(node(`s${i}`, `Review step ${i} – ${pick(domains)}`, i % 5 === 0 ? 'inspection' : 'review', 240 * Math.ceil(i / 4), 120 * ((i - 1) % 4), { slaDays: 10 }))
    edges.push({ source: i === 1 ? 'intake' : `s${i - 1}`, target: `s${i}`, label: 'next' })
  }
  nodes.push(node('decision', 'Decision', 'decision', 240 * 11, 300, { settings: { outcome: 'approved' } }))
  edges.push({ source: 's38', target: 'decision', label: 'done' })
  return { nodes, edges }
}

const handbookOf = name => `# ${name}

This handbook tells reviewers what to check at each step. Text that mentions literal tags such as <script> or <b> stays text.

## Intake

Check that the paper form is complete and signed.

- The applicant name matches the proof of ownership
- The site plan shows the parcel number
- The declared project value is filled in

[ ] Stamp the received date on the form
[ ] Scan every page

## Zoning review

> Compare the project with the local urban plan before anything else.

1. Read the zone of the parcel
2. Check height and footprint limits
3. Note every deviation

| Zone | Max height | Footprint |
| --- | --- | --- |
| R1 | 9 m | 40 % |
| R2 | 12 m | 50 % |

## Public notice

Publish the notice for the number of days set on the step.

\`\`\`
NOTICE: application {reference} – {address}
\`\`\`

---

## Decision

Write the decision letter. A refusal always states its reason.

## 審査の手順

日本語の見出しの例です。
`

const typeCount = typeNames.length
for (let i = 0; i < typeCount; i++) {
  const id = i + 1
  if (typeNames[i].startsWith('Temporary structure')) continue // no steps, no handbook yet
  const graph = standardRouting(i)
  const existing = (await q('select 1 from routing where permit_type_id = $1', [id])).rows.length
  if (!existing) {
    await q('insert into routing (permit_type_id, draft, revision, published_revision, updated_by) values ($1, $2, 1, 1, $3)', [id, graph, 'u-designer'])
    await q(`insert into routing_version (permit_type_id, version, graph, published_by, published_at) values ($1, 1, $2, 'u-designer', now() - interval '60 days')`, [id, graph])
  }
  if (i === 4) continue // a permit type whose handbook is not written yet
  const md = handbookOf(typeNames[i])
  await q(`insert into handbook (permit_type_id, draft, revision, published, published_version, published_revision, published_at) values ($1, $2, 1, $2, 1, 1, now() - interval '30 days') on conflict do nothing`, [id, md])
}
if (perf) {
  // 40-step routing (P5) and a 3,000-word handbook (P4) on the "Houseboat mooring" type.
  const pid = typeCount
  const graph = perfRouting()
  await q('update routing set draft = $2, revision = 1, published_revision = 1 where permit_type_id = $1', [pid, graph])
  await q('update routing_version set graph = $2 where permit_type_id = $1', [pid, graph])
  const words = []
  let md = `# Large handbook\n\n`
  for (let s = 1; s <= 30; s++) {
    md += `## Section ${s}\n\n`
    for (let p = 0; p < 4; p++) { const para = faker.lorem.words(25); words.push(...para.split(' ')); md += `${para}.\n\n` }
  }
  await q('update handbook set draft = $2, published = $2 where permit_type_id = $1', [pid, md])
}

// ---- applications -----------------------------------------------------------------------------
const fakers = [fakerFR, fakerFR, fakerDE, fakerVI, fakerJA, faker]
const hand = [
  { name: 'Nguyễn Thị Hương', street: '12 Rue de l\'Église', city: 'Lyon', country: 'FR', postalCode: '69005' },
  { name: 'Nguyen Van An', street: 'Rue de l\'Eglise', city: 'Lyon', country: 'FR', postalCode: '69005' },
  { name: 'Marie-Hélène Dubois', street: 'rue de l\'Église', city: 'Lyon', country: 'FR', postalCode: '69005' },
  { name: 'Jean Dupont', street: 'Rue de l\'Église 2', city: 'Lyon', country: 'FR', postalCode: '69005' },
  { name: 'Jürgen Müller', street: 'Hauptstraße 5', city: 'Berlin', country: 'DE', postalCode: '10115' },
  { name: '山田 太郎 🏗️', street: '芝公園4-2-8', city: '東京都港区 🏗️', country: 'JP', postalCode: '105-0011', region: '東京都' },
  { name: 'محمد العلي Mohammed Al-Ali', street: '3 Avenue Victor Hugo', city: 'Lyon', country: 'FR', postalCode: '69002' },
  { name: 'דוד כהן David Cohen', street: '18 Quai Saint-Antoine', city: 'Lyon', country: 'FR', postalCode: '69002' },
  { name: 'Maximilian Alexander Konstantin von Hohenzollern-Sigmaringen und Lichtenstein-Bergheim, Architekturbüro für nachhaltiges Bauen und Denkmalpflege GmbH & Co. KG (Hauptniederlassung Süd)', street: 'Allée des Tilleuls 7', city: 'Lyon', country: 'FR', postalCode: '69003' },
  { name: '<script>alert(1)</script> & "Quotes" \\ Ltd', street: '<b>bold</b> street 1', city: 'Lyon', country: 'FR', postalCode: '69001' }
]
const descs = [
  null,
  'Two-storey family house with garage and garden shed.',
  '<script>alert(1)</script> <b>bold</b> &amp; "quotes" \\ backslash\nsecond line kept',
  'توسيع المنزل بطابق إضافي – extension of 45 m² on level 2',
  'הרחבת המרפסת בקומה 3 – balcony extension 12 m²',
  'Conversion of a 19th-century warehouse into 24 apartments with an underground car park, a roof garden, photovoltaic panels on the south roof, and a public passage between Rue de l\'Église and the river quay.',
  '改装工事：外壁の塗り替えと屋上防水 🏗️'
]
const values = [0, 1, 480000000000, null, 25000000, 1234567, 99900, null]
const nowMs = Date.now()
const dayMs = 86400000
const edgeDates = ['2025-12-31T23:00:00Z', '2026-01-01T00:00:00+01:00', '2026-03-29T01:30:00Z', '2026-10-25T00:30:00Z', '2026-06-30T22:00:00Z', '2026-07-01T00:00:00+02:00']
const graphs = new Map()
for (const r of (await q('select permit_type_id, graph from routing_version where version = 1')).rows) graphs.set(r.permit_type_id, r.graph)
const reviewers = users.filter(u => u.role === 'reviewer').map(u => u.id)
const existingCount = (await q('select count(*)::int as n from application')).rows[0].n
const batch = []
for (let i = 1; i <= COUNT; i++) {
  const f = fakers[i % fakers.length]
  const h = i <= hand.length * 3 && i % 3 === 1 ? hand[(i - 1) / 3] : null
  // Skewed: two thirds of applications belong to the single-family type.
  const pidRaw = i % 3 !== 0 ? 1 : 1 + (i % typeCount)
  const pid = typeNames[pidRaw - 1].startsWith('Temporary structure') ? 1 : pidRaw
  const graph = graphs.get(pid) ?? graphs.get(1)
  // 60 % of open applications wait in zoning review; several steps stay empty.
  const roll = (i * 37) % 100
  const stepId = perf && i <= 3000 ? 'zoning' : roll < 60 ? 'zoning' : roll < 72 ? 'intake' : roll < 80 ? 'notice' : roll < 92 ? 'decision' : 'refused'
  const step = graph.nodes.find(n => n.id === stepId) ?? graph.nodes[0]
  const received = h || i % 50 === 0 ? new Date(edgeDates[i % edgeDates.length]) : new Date(nowMs - faker.number.int({ min: 0, max: 300 }) * dayMs - faker.number.int({ min: 0, max: 86399 }) * 1000)
  if (i % 97 === 0) received.setTime(Date.parse('2026-11-02T09:00:00Z')) // identical timestamps
  const entered = new Date(Math.min(nowMs, received.getTime() + faker.number.int({ min: 0, max: 20 }) * dayMs))
  const decided = step.kind === 'decision' ? new Date(Math.min(nowMs, entered.getTime() + faker.number.int({ min: 1, max: 60 }) * dayMs)) : null
  let due = step.slaDays != null && !decided ? new Date(entered.getTime() + step.slaDays * dayMs) : null
  if (i % 41 === 0 && !decided) due = new Date('2028-02-29T12:00:00Z')
  if (i % 53 === 0 && !decided) due = new Date(nowMs - 400 * dayMs)
  const country = h?.country ?? 'FR'
  const street = h?.street ?? f.location.streetAddress()
  const city = h?.city ?? f.location.city()
  const postalCode = h?.postalCode ?? (country === 'FR' ? String(69000 + (i % 10)) : f.location.zipCode())
  const address = { country, line1: street, postalCode, city, ...(h?.region ? { region: h.region } : {}), ...(i % 7 === 0 ? { line2: `Apt ${i % 40}` } : {}) }
  const name = h?.name ?? (i % 23 === 0 ? `${f.person.fullName()} ${f.company.name()} ${'Holding '.repeat(i % 4)}`.trim() : f.person.fullName())
  batch.push({
    reference: `PR-2026-${String(i).padStart(6, '0')}`, pid, version: 1,
    name: name.slice(0, 200), email: i % 4 === 0 ? null : f.internet.email().toLowerCase(), phone: i % 3 === 0 ? null : `+33${String(600000000 + i * 7919).slice(0, 9)}`,
    address, addressText: [address.line1, address.line2, address.postalCode, address.city, address.region, country].filter(Boolean).join(', '),
    district: perf && i % 5 < 2 ? 1 : i % 11 === 0 ? null : 1 + ((i * 13) % 350),
    paperDate: new Date(received.getTime() - faker.number.int({ min: 0, max: i % 60 === 0 ? 20000 : 30 }) * dayMs).toISOString().slice(0, 10),
    value: values[i % values.length], description: descs[i % descs.length],
    stepId: step.id, stepLabel: step.label, entered, assignee: i % 5 === 0 ? null : reviewers[i % reviewers.length],
    docs: JSON.stringify(i % 2 ? ['doc-1'] : []), received, due, decided, outcome: decided ? step.settings?.outcome ?? 'approved' : null
  })
}
const cols = ['reference', 'permit_type_id', 'routing_version', 'applicant_name', 'applicant_email', 'applicant_phone', 'address', 'address_text', 'district_id', 'paper_date', 'project_value_cents', 'description', 'step_id', 'step_label', 'step_entered_at', 'assignee_id', 'docs_checked', 'received_at', 'due_at', 'decided_at', 'outcome']
for (let start = 0; start < batch.length; start += 500) {
  const rows = batch.slice(start, start + 500)
  const args = []
  const tuples = rows.map(r => {
    const vals = [r.reference, r.pid, r.version, r.name, r.email, r.phone, JSON.stringify(r.address), r.addressText, r.district, r.paperDate, r.value, r.description, r.stepId, r.stepLabel, r.entered, r.assignee, r.docs, r.received, r.due, r.decided, r.outcome]
    const base = args.length
    args.push(...vals)
    return `(${vals.map((_, k) => `$${base + k + 1}`).join(',')})`
  })
  await q(`insert into application (${cols.join(',')}) values ${tuples.join(',')} on conflict (reference) do nothing`, args)
}
await q(`select setval('application_id_seq', greatest((select max(id) from application), 1))`)
await q(`insert into activity (application_id, at, actor_id, action, to_step, note)
  select a.id, a.received_at, 'u-reviewer', 'registered', 'Intake', 'Paper application registered' from application a
  where not exists (select 1 from activity x where x.application_id = a.id)`)
await q(`insert into activity (application_id, at, actor_id, action, from_step, to_step, note)
  select a.id, a.step_entered_at, 'u-reviewer2', 'routed', 'Intake', a.step_label, null from application a
  where a.step_id <> 'intake' and (select count(*) from activity x where x.application_id = a.id) = 1`)
const { rows: [{ n }] } = await q('select count(*)::int as n from application')
console.log(`[seed] ${users.length} accounts, 620 teams, 350 districts, ${typeCount} permit types, ${n} applications (was ${existingCount})${perf ? ' — performance dataset' : ''}`)
await pool.end()
