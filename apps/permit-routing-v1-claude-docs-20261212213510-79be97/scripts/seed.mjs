// Idempotent seed: accounts, 620 teams, 350 districts, step kinds with JSON Schemas, 40 permit
// types with published routings, handbooks and required documents, and 300 applications that
// carry every data trait of the case. Generated with @faker-js/faker from a fixed seed.
// `node scripts/seed.mjs --perf` tops the applications up to 5,000 (seed:perf).
import { fakerDE, fakerFR, fakerJA, fakerVI, fakerEN, fakerAR, fakerHE } from '@faker-js/faker'
import { hashPassword } from 'better-auth/crypto'
import { randomUUID } from 'node:crypto'
import { startDb, migrate } from './db.mjs'
import { dueFor, firstStep, outgoing } from '../server/graph.mjs'

const perf = process.argv.includes('--perf')
await startDb()
migrate()
const { pool } = await import('../server/db.mjs')
const q = (t, p) => pool.query(t, p)

for (const f of [fakerDE, fakerFR, fakerJA, fakerVI, fakerEN, fakerAR, fakerHE]) f.seed(20261212)
const faker = fakerEN

// ---------- accounts ----------
export const ACCOUNTS = [
  { email: 'designer@example.test', name: 'Dana Designer', role: 'designer', password: 'Designer!2026' },
  { email: 'reviewer@example.test', name: 'Rémi Reviewer', role: 'reviewer', password: 'Reviewer!2026' },
  { email: 'reviewer2@example.test', name: 'Nguyễn Thị Hương', role: 'reviewer', password: 'Reviewer2!2026' }
]
const userIds = {}
for (const a of ACCOUNTS) {
  const existing = await q('select id from "user" where email = $1', [a.email])
  let id = existing.rows[0]?.id
  if (!id) {
    id = randomUUID()
    await q('insert into "user"(id, name, email, "emailVerified", role, locale, "updatedAt") values ($1,$2,$3,true,$4,$5, now())', [id, a.name, a.email, a.role, 'en'])
    await q('insert into account(id, "accountId", "providerId", "userId", password, "updatedAt") values ($1,$2,$3,$4,$5, now())', [randomUUID(), id, 'credential', id, await hashPassword(a.password)])
  }
  userIds[a.email] = id
}
const reviewers = [userIds['reviewer@example.test'], userIds['reviewer2@example.test']]

// ---------- reference data ----------
const { rows: [{ n: teamCount }] } = await q('select count(*)::int n from teams')
if (!teamCount) {
  const areas = ['Zoning Review', 'Fire Safety', 'Structural Engineering', 'Heritage and Conservation', 'Public Notice Desk', 'Environmental Health', 'Accessibility Compliance', 'Building Control', 'Urban Design', 'Drainage and Water']
  const parts = ['North District', 'South District', 'East District', 'West District', 'Old Town', 'Harbour Quarter', 'Riverside', 'Airport Corridor']
  const kinds = ['Residential', 'Commercial', 'Industrial', 'Mixed Use', 'Public Buildings', 'Listed Buildings', 'Temporary Structures']
  const names = []
  for (const a of areas) for (const p of parts) for (const k of kinds) if (names.length < 600) names.push(`${a} – ${p} – ${k}`)
  // near-identical long prefixes, numbered
  for (let i = 1; names.length < 618; i++) names.push(`Zoning Review – North District – Residential ${i}`)
  names.push('Zoning Review – North District – Residential Extensions, Loft Conversions, Garden Annexes and Other Minor Works Above Ground (Team B)')
  names.push('Équipe d’instruction des permis – Arrondissement Nord – 東京都港区 🏗️')
  await q('insert into teams(name) select unnest($1::text[])', [names])
}
const { rows: [{ n: districtCount }] } = await q('select count(*)::int n from districts')
if (!districtCount) {
  const names = new Set(['Saint-Étienne-du-Rouvray', 'Altstadt-Süd', 'Quận Hoàn Kiếm', '港区 Minato', 'Riverside North', 'Riverside North 2', 'riverside north'])
  for (let i = 0; names.size < 350; i++) names.add(`${fakerFR.location.city()} ${['Nord', 'Sud', 'Centre', 'Est', 'Ouest'][i % 5]}${i > 200 ? ' ' + i : ''}`)
  await q('insert into districts(name) select unnest($1::text[])', [[...names]])
}

const KINDS = {
  intake: { label: 'Intake', schema: { type: 'object', properties: { checklistComplete: { type: 'boolean', title: 'Require a complete document checklist', description: 'Applications cannot leave intake until every required document is ticked.' }, acceptOnline: { type: 'boolean', title: 'Accept online submissions', description: 'Online applications enter this step as well as paper ones.' } } } },
  review: { label: 'Review', schema: { type: 'object', required: ['reviewFocus'], properties: { reviewFocus: { type: 'string', title: 'Review focus', enum: ['zoning', 'fire safety', 'structure', 'heritage', 'environment'], description: 'What reviewers check at this step.' }, secondOpinion: { type: 'boolean', title: 'Require a second opinion', description: 'A second reviewer signs off before the application moves on.' } } } },
  inspection: { label: 'Inspection', schema: { type: 'object', required: ['inspectionType'], properties: { inspectionType: { type: 'string', title: 'Inspection type', enum: ['site visit', 'structural', 'fire', 'electrical'], description: 'The kind of inspection carried out.' }, requiredCertification: { type: 'string', title: 'Required certification', maxLength: 80, description: 'Certification the inspector must hold.' } } } },
  public_notice: { label: 'Public notice', schema: { type: 'object', required: ['noticeDays', 'publicationChannel'], properties: { noticeDays: { type: 'integer', title: 'Notice days', minimum: 7, maximum: 60, description: 'How long the notice stays published before objections close.' }, publicationChannel: { type: 'string', title: 'Publication channel', enum: ['city website', 'local newspaper', 'site poster'], description: 'Where the notice is published.' } } } },
  decision: { label: 'Decision', schema: { type: 'object', required: ['outcome'], properties: { outcome: { type: 'string', title: 'Outcome', enum: ['approved', 'refused'], description: 'The decision this step records.' }, letterTemplate: { type: 'string', title: 'Letter template', maxLength: 120, description: 'Template used for the decision letter.' } } } }
}
for (const [kind, k] of Object.entries(KINDS)) {
  await q('insert into step_kinds(kind, label, schema) values ($1,$2,$3) on conflict (kind) do nothing', [kind, k.label, k.schema])
}

// ---------- permit types ----------
const LONG_WORD = 'Brandschutzsachverständigenprüfungsbescheinigung' // 48 chars, unbroken
const step = (id, label, kind, x, y, extra = {}) => ({ id, label, kind, position: { x, y }, teamId: null, slaDays: kind === 'decision' ? null : 21, handbookSection: null, settings: {}, ...extra })
function houseGraph() {
  return {
    nodes: [
      step('intake', 'Intake', 'intake', 40, 160, { slaDays: 5, handbookSection: 'intake', teamId: 1, settings: { checklistComplete: true, acceptOnline: true } }),
      step('zoning', 'Zoning review', 'review', 320, 80, { slaDays: 21, handbookSection: 'zoning-review', teamId: 617, settings: { reviewFocus: 'zoning' } }),
      step('zoning2', 'Zoning Review 2', 'review', 320, 280, { slaDays: 14, handbookSection: 'zoning-review', settings: { reviewFocus: 'zoning', secondOpinion: true } }),
      step('notice', 'Public notice', 'public_notice', 600, 80, { slaDays: 30, handbookSection: 'public-notice', teamId: 120, settings: { noticeDays: 21, publicationChannel: 'city website' } }),
      step('decision', 'Decision', 'decision', 880, 160, { handbookSection: 'decision', settings: { outcome: 'approved' } }),
      step('refused', 'Refused', 'decision', 880, 340, { settings: { outcome: 'refused' } })
    ],
    edges: [
      { source: 'intake', target: 'zoning', label: 'complete' },
      { source: 'intake', target: 'zoning2', label: 'second check' },
      { source: 'zoning', target: 'notice', label: 'approved' },
      { source: 'zoning', target: 'refused', label: 'refused' },
      { source: 'zoning2', target: 'notice', label: 'approved' },
      { source: 'notice', target: 'decision', label: 'notice period over' },
      { source: 'notice', target: 'zoning', label: 'needs changes' }
    ]
  }
}
function simpleGraph(i, longNames = false) {
  const long = longNames ? ` – structural, fire compartmentation and smoke extraction review of ${LONG_WORD} submissions for multi-storey mixed-use buildings` : ''
  return {
    nodes: [
      step('intake', 'Intake', 'intake', 40, 140, { slaDays: 5, settings: { checklistComplete: false, acceptOnline: true } }),
      step('review', `Technical review${long}`.slice(0, 150), 'review', 320, 140, { slaDays: longNames ? 0 : 21, teamId: (i * 7) % 620 + 1, settings: { reviewFocus: 'structure' } }),
      step('inspect', longNames ? `Site inspection by the ${LONG_WORD} officer` : 'Site inspection', 'inspection', 600, 60, { slaDays: longNames ? 365 : 10, settings: { inspectionType: 'site visit' } }),
      step('decision', 'Decision', 'decision', 880, 140, { settings: { outcome: 'approved' } }),
      step('refused', 'Refused', 'decision', 880, 300, { settings: { outcome: 'refused' } })
    ],
    edges: [
      { source: 'intake', target: 'review', label: 'complete' },
      { source: 'review', target: 'inspect', label: 'approved' },
      { source: 'review', target: 'refused', label: 'refused' },
      { source: 'inspect', target: 'decision', label: 'passed' },
      { source: 'inspect', target: 'review', label: 'needs changes' }
    ]
  }
}
const handbookFor = (name, graph, ja = false) => {
  const lines = [`# ${name}`, '', 'This handbook tells reviewers what to check at each step. Text such as \\<script>alert(1)\\</script> and \\<b>bold\\</b> is shown literally, and so is `<img src=x onerror=alert(1)>` in code.', '']
  for (const n of graph.nodes) {
    const slug = n.handbookSection ?? n.id
    lines.push(`## ${ja && n.kind === 'review' ? '審査の手順 ' : ''}${n.label}`.slice(0, 200), '', `Checks for the ${n.label.slice(0, 60)} step.`, '', '- Confirm the applicant and the property', '- Compare the plans with the zoning rules', '- Record the outcome in the activity history', '', '- [ ] Site plan reviewed', '- [ ] Ownership proven', '', `> Reviewers read this section beside applications in this step (${slug}).`, '')
  }
  return lines.join('\n')
}
const TYPES = [
  'Building permit – single-family house', 'Building permit – multi-family residential building', 'Demolition permit – garden shed and small outbuildings',
  'Change of use – retail to restaurant', 'Extension – rear extension up to 40 m²', 'Commercial building permit – mixed-use tower with the longest step names in the city routing',
  'Façade renovation in a heritage area', 'Swimming pool installation', 'Solar panels on a listed building', 'Temporary event structure'
]
while (TYPES.length < 40) TYPES.push(`${faker.helpers.arrayElement(['Building permit', 'Renovation permit', 'Signage permit', 'Occupancy permit', 'Excavation permit'])} – ${faker.commerce.productAdjective().toLowerCase()} ${faker.word.noun()} ${TYPES.length}`)
TYPES[39] = 'Permis de construire – maison individuelle en zone protégée près de la Rue de l’Église et du centre historique (90)'.slice(0, 90)

const { rows: [{ n: typeCount }] } = await q('select count(*)::int n from permit_types')
if (!typeCount) {
  for (const [i, name] of TYPES.entries()) {
    const empty = i === 2
    const graph = empty ? { nodes: [], edges: [] } : i === 0 ? houseGraph() : simpleGraph(i, i === 5)
    const code = `PT-${String(i + 1).padStart(2, '0')}`
    const handbook = empty || i === 3 ? null : handbookFor(name, graph, i === 1)
    const { rows: [pt] } = await q(`insert into permit_types(code, name, description, draft_graph, draft_rev, draft_saved_at, published_version, handbook_draft, handbook_rev, handbook_saved_at, handbook_version)
      values ($1,$2,$3,$4,1, now(), $5, $6, $7, now(), $8) returning id`, [code, name, empty ? null : faker.lorem.sentence(), graph, empty ? 0 : 1, handbook, handbook ? 1 : 0, handbook ? 1 : 0])
    if (!empty) await q('insert into routing_versions(permit_type_id, version, graph, published_by) values ($1,1,$2,$3)', [pt.id, graph, userIds['designer@example.test']])
    if (handbook) await q('insert into handbook_versions(permit_type_id, version, content, published_by) values ($1,1,$2,$3)', [pt.id, handbook, userIds['designer@example.test']])
    const docs = empty ? [] : ['Site plan', 'Proof of ownership', 'Floor plans', 'Elevation drawings', 'Energy performance certificate', 'Photographs of the existing building'].slice(0, 3 + (i % 4))
    for (const [p, d] of docs.entries()) await q('insert into required_documents(permit_type_id, name, position) values ($1,$2,$3)', [pt.id, d, p])
  }
}

// ---------- applications ----------
const types = (await q('select pt.id, pt.name, rv.graph, rv.version from permit_types pt join routing_versions rv on rv.permit_type_id = pt.id and rv.version = pt.published_version order by pt.id')).rows
const districts = (await q('select id from districts order by id')).rows.map(r => r.id)
const docsByType = new Map()
for (const r of (await q('select id, permit_type_id from required_documents')).rows) docsByType.set(r.permit_type_id, [...(docsByType.get(r.permit_type_id) ?? []), r.id])
const { rows: [{ n: appCount }] } = await q('select count(*)::int n from applications')
const target = perf ? 5000 : 300
const fakers = [fakerFR, fakerDE, fakerVI, fakerJA, fakerEN]
const EDGE_APPLICANTS = [
  'Nguyễn Thị Hương', 'Jean-Baptiste Lefèvre-Dupont', 'Müller Bau GmbH', '山田 太郎 🏗️', 'محمد العلي ‎(Lot 12)', 'שרה כהן – Building 7', 'Rue de l\'Eglise SCI', 'rue de l\'Église SCI', 'Rue de l\'Église 2 SCI',
  'Société civile immobilière des Jardins de la Rue de l’Église et du Faubourg Saint-Antoine, représentée par Maître Anne-Sophie de La Rochefoucauld-Montmorency, notaire associée à Paris, pour le compte des indivisaires (200 chars)'.slice(0, 200),
  '<script>alert(1)</script> Holdings', '  Spaces & "Quotes" \\ Ltd  '
]
const EDGE_STREETS = ['12 Rue de l\'Église', '12 rue de l\'Eglise', '12 Rue de l\'Église 2', 'Hauptstraße 5', '東京都港区 芝公園 4-2-8 🏗️', '15 Phố Hàng Bạc']
const EDGE_DESCRIPTIONS = ['<script>alert(1)</script> replace the <b>bold</b> roof & add "dormers" \\ line one\nline two', 'توسعة المنزل مع 3 غرف – extension of 120 m²', 'בניית מרפסת 12 מ"ר על הגג', null, 'x'.repeat(10) + ' ' + 'A very long project description that keeps going to test truncation in queue cells and the drawer title, with a full value reachable through a tooltip or the detail view of the application. '.repeat(1).slice(0, 190)]
const PERF_TYPE = 1
let made = 0
const total = Math.max(0, target - appCount)
const DAY = 86400000
const now = Date.now()
const rows = []
for (let k = 0; k < total; k++) {
  const n = appCount + k
  const fk = fakers[n % fakers.length]
  const edge = n % 17 === 0
  // skew: about 60% of applications in the house routing's zoning review; seed:perf puts 3,000 there.
  const type = perf ? (k < 3000 ? types[PERF_TYPE - 1] : types[n % types.length]) : (n % 5 < 3 ? types[0] : types[1 + (n % (types.length - 1))])
  const graph = type.graph
  let node
  if (perf && k < 3000) node = graph.nodes.find(x => x.id === 'zoning')
  else if (type === types[0] && n % 5 < 3) node = n % 10 === 0 ? graph.nodes.find(x => x.id === 'notice') : graph.nodes.find(x => x.id === 'zoning')
  else node = graph.nodes[n % Math.max(1, graph.nodes.length - 1)] ?? firstStep(graph)
  // date edges: midnight on month and year boundaries, DST change days, identical timestamps, decades-old paper forms
  let received
  if (n % 23 === 0) received = new Date(Date.UTC(2025 + (n % 2), (n % 3) * 4, 1, 0, 0, 0))
  else if (n % 29 === 0) received = new Date('2026-03-29T01:30:00Z')
  else if (n % 31 === 0) received = new Date('2026-10-25T00:00:00Z')
  else if (n % 37 === 0) received = new Date('2026-12-01T09:00:00Z')
  else received = new Date(now - ((n * 7919) % 400) * DAY - ((n * 37) % 24) * 3600000)
  if (received.getTime() > now) received = new Date(now - DAY)
  const entered = new Date(Math.min(now, received.getTime() + DAY))
  const due = node.kind === 'decision' ? null : n % 41 === 0 ? new Date('2028-02-29T12:00:00Z') : dueFor(node, entered)
  const decided = node.kind === 'decision' ? new Date(Math.min(now, received.getTime() + ((n % 90) + 5) * DAY)) : null
  const applicant = edge ? EDGE_APPLICANTS[n % EDGE_APPLICANTS.length] : (perf && k < 2000 ? fk.person.fullName() : fk.person.fullName())
  const street = edge ? EDGE_STREETS[n % EDGE_STREETS.length] : fk.location.streetAddress()
  const country = n % 11 === 0 ? 'DE' : n % 13 === 0 ? 'JP' : 'FR'
  const city = country === 'JP' ? '港区' : country === 'DE' ? 'Berlin' : fakerFR.location.city()
  const postal = country === 'JP' ? '105-0011' : country === 'DE' ? '10115' : fakerFR.location.zipCode('#####')
  const address = { line1: street, line2: n % 6 === 0 ? `Apt ${n % 40}` : '', city, postalCode: postal, country }
  const value = n % 19 === 0 ? 0 : n % 19 === 1 ? 1 : n % 19 === 2 ? 480000000000 : n % 7 === 0 ? null : faker.number.int({ min: 500000, max: 250000000 })
  const district = perf && k % 7 < 3 ? districts[4] : districts[n % districts.length]
  rows.push({
    reference: `BP-${received.getUTCFullYear()}-${String(n + 1).padStart(5, '0')}`, permit_type_id: type.id, routing_version: type.version,
    step_id: node.id, step_label: node.label, step_entered_at: entered, due_at: due,
    applicant_name: applicant.slice(0, 200), applicant_email: n % 4 === 0 ? null : fk.internet.email().toLowerCase(), applicant_phone: n % 3 === 0 ? null : `+33${600000000 + (n * 7919) % 99999999}`,
    address, address_text: `${street} ${address.line2} ${postal} ${city}`.trim(), district_id: district,
    paper_date: n % 53 === 0 ? '1987-06-15' : new Date(received.getTime() - 3 * DAY).toISOString().slice(0, 10), project_value_cents: value,
    description: edge ? EDGE_DESCRIPTIONS[n % EDGE_DESCRIPTIONS.length] : n % 9 === 0 ? null : fk.lorem.sentence({ min: 6, max: 18 }).slice(0, 200),
    received_at: received, decided_at: decided, decision: node.kind === 'decision' ? node.settings?.outcome ?? 'approved' : null,
    assignee_id: n % 5 === 0 ? null : reviewers[n % 2]
  })
}
const cols = Object.keys(rows[0] ?? {})
for (let i = 0; i < rows.length; i += 500) {
  const chunk = rows.slice(i, i + 500)
  const values = []
  const params = []
  for (const r of chunk) {
    values.push(`(${cols.map(c => { params.push(r[c]); return `$${params.length}` }).join(',')})`)
  }
  const { rows: inserted } = await q(`insert into applications(${cols.join(',')}) values ${values.join(',')} on conflict (reference) do nothing returning id, permit_type_id, received_at, step_id, step_label`, params)
  for (const a of inserted) {
    await q('insert into activity(application_id, actor_id, action, before, after, at) values ($1,$2,$3,$4,$5,$6)', [a.id, reviewers[a.id % 2], 'registered', null, { step: a.step_label }, a.received_at])
    const docs = docsByType.get(a.permit_type_id) ?? []
    if (docs.length) await q('insert into application_documents(application_id, document_id, checked) select $1, unnest($2::int[]), false on conflict do nothing', [a.id, docs])
  }
  made += inserted.length
}

// a 40-step routing and a 3,000-word handbook for the performance budgets
if (perf) {
  const { rowCount } = await q("select 1 from permit_types where code = 'PT-PERF'")
  if (!rowCount) {
    const nodes = []
    const edges = []
    for (let i = 0; i < 40; i++) nodes.push(step(`s${i}`, i === 0 ? 'Intake' : i === 39 ? 'Decision' : `Review step ${i}`, i === 0 ? 'intake' : i === 39 ? 'decision' : 'review', 40 + (i % 8) * 260, 40 + Math.floor(i / 8) * 160, { settings: i === 39 ? { outcome: 'approved' } : i ? { reviewFocus: 'zoning' } : {} }))
    for (let i = 0; i < 39; i++) edges.push({ source: `s${i}`, target: `s${i + 1}`, label: 'next' })
    const words = []
    for (let s = 0; s < 30; s++) { words.push(`## Section ${s + 1}`, ''); for (let p = 0; p < 4; p++) words.push(faker.lorem.words(25), '') }
    const content = `# Performance handbook\n\n${words.join('\n')}`
    await q(`insert into permit_types(code, name, description, draft_graph, draft_rev, draft_saved_at, published_version, handbook_draft, handbook_rev, handbook_saved_at, handbook_version)
      values ('PT-PERF','Performance routing – 40 steps', null, $1, 1, now(), 1, $2, 1, now(), 1)`, [{ nodes, edges }, content])
    const { rows: [pt] } = await q("select id from permit_types where code = 'PT-PERF'")
    await q('insert into routing_versions(permit_type_id, version, graph) values ($1,1,$2)', [pt.id, { nodes, edges }])
    await q('insert into handbook_versions(permit_type_id, version, content) values ($1,1,$2)', [pt.id, content])
  }
}

// a few inbox entries
const { rows: [{ n: notifCount }] } = await q('select count(*)::int n from notifications')
if (!notifCount) {
  for (const uid of reviewers) {
    await q('insert into notifications(user_id, kind, title, body, href, created_at) values ($1,$2,$3,$4,$5, now() - interval \'2 days\')', [uid, 'publication', 'Routing v1 published: Building permit – single-family house', 'The routing of Building permit – single-family house was published as version 1.', '/routing/1'])
    await q('insert into notifications(user_id, kind, title, body, href, created_at, read_at) values ($1,$2,$3,$4,$5, now() - interval \'5 days\', now())', [uid, 'assignment', 'Assigned: BP-2025-00002 – محمد العلي', 'محمد العلي ‎(Lot 12) · Zoning review', '/queue?open=2'])
  }
}
console.log(`Seed complete: ${made} applications added (${appCount + made} total). Accounts: ${ACCOUNTS.map(a => `${a.email} / ${a.password}`).join(', ')}`)
await pool.end()
