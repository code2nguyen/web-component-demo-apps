// Independent Product Owner acceptance review: blind acceptance tests, a
// clean-checkout run, direct probes and a structured, source-bound verdict.
import { createHash, randomBytes } from 'node:crypto'
import { cp, mkdir, readFile, readdir, rename, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, relative } from 'node:path'

const fail = message => { throw new Error(message) }
const hash = value => createHash('sha256').update(value).digest('hex')
const save = async (path, value) => writeFile(path, `${JSON.stringify(value, null, 2)}\n`)
const exists = path => stat(path).then(() => true, () => false)
const results = ['pass', 'fail', 'blocked', 'c2n-defect']
// A criterion that fails only because of a defect inside a c2n component is
// recorded as c2n-defect: it does not reject the app, but it needs the tag and a
// reproduction, and the developer must have logged the same tag in ai.json.
const c2nTag = /^c2-[a-z0-9-]+$/
// Checks that pass only with their written audit as evidence.
const requiredEvidence = { screens: 'review/screens.md', 'visual-design': 'review/visual-design.md', 'lived-in-data': 'review/lived-in-data.md', 'system-pages': 'review/system-pages.md' }

// Directories and files that are not app source: dependencies, build output,
// developer evidence, trial records, local service data (a PostgreSQL cluster
// in .data changes on every write) and the Product Owner's own review files.
const skipDirs = new Set(['.data', 'node_modules', 'dist', 'build', '.next', '.svelte-kit', '.nuxt', '.output', '.angular', '.venv', 'venv', '__pycache__', '.pytest_cache', 'evidence', 'coverage', 'test-results', 'playwright-report', '.git', 'acceptance', 'review', 'screenshots'])
const skipFiles = new Set(['ai.json', 'first-attempt.json', 'review.json', 'SUMMARY.md', 'REPORT.md', 'SCREENS.md', '.DS_Store'])
const skipFile = name => skipFiles.has(name) || (name.startsWith('.env') && name !== '.env.example') || /\.(db|sqlite|sqlite3|log)(-journal|-wal|-shm)?$/.test(name)

export async function sourceFiles(app) {
  const files = {}
  async function visit(path) {
    for (const entry of await readdir(path, { withFileTypes: true })) {
      const file = join(path, entry.name)
      if (entry.isDirectory()) { if (!skipDirs.has(entry.name)) await visit(file) }
      else if (entry.isFile() && !skipFile(entry.name)) files[relative(app, file)] = hash(await readFile(file))
    }
  }
  await visit(app)
  return files
}

export async function sourceDigest(app) {
  const files = await sourceFiles(app)
  return hash(Object.keys(files).sort().map(name => `${name}\0${files[name]}`).join('\n'))
}

// Acceptance scenarios (S1, ...) and edge cases (E1, ...): each is a journey the
// developer and the Product Owner test through the UI.
export const journeys = spec => [...spec.testScenarios, ...(spec.edgeCases ?? [])]

function requiredChecks(spec, config, version = 2) {
  const areas = new Set(spec.requirements.flatMap(r => r.areas ?? []))
  const applies = when => when === 'services' ? (spec.services ?? []).length > 0
    : when === 'performance' ? Boolean(spec.performance?.interactions?.length)
    : when === 'realism' ? Boolean(spec.data?.traits?.length || spec.edgeCases?.length)
    : when === 'components' ? Boolean(spec.ui?.components?.length)
    : when === 'experience' ? Boolean(spec.ui?.experience?.length)
    : when === 'design' ? Boolean(spec.design)
    : when === 'product' ? Boolean(spec.product)
    : when === 'screens' ? Boolean(spec.ui?.screens?.some(screen => screen.route))
    : when === 'centerpieces' ? Boolean(spec.ui?.screens?.some(screen => screen.centerpiece))
    : areas.has(when)
  const checks = (config.review?.checks ?? []).filter(check => !check.when || applies(check.when))
  // New reviews of older trials also audit selection. Preserve already stamped v1 reviews.
  if (version >= 2 && !checks.some(c => c.id === 'component-selection')) {
    checks.push({ id: 'component-selection', text: 'Verify specialized c2n controls and document exceptions against the pinned component catalog.' })
  }
  return checks
}

function skeleton(id, round, spec, config) {
  const item = extra => ({ ...extra, result: 'pending', evidence: [], notes: '' })
  return {
    schemaVersion: 2,
    trialId: id,
    round,
    reviewer: { agent: 'TODO: subagent c2n-product-owner, or self', independent: false },
    blind: { readDeveloperTests: false, note: 'Acceptance tests were written from case.json without reading the developer tests' },
    cleanCheckout: { path: null, commands: [] },
    scenarios: journeys(spec).map(s => item({ id: s.id, requirementIds: s.requirementIds })),
    requirements: spec.requirements.map(r => item({ id: r.id, priority: r.priority ?? 'must' })),
    baseline: (spec.realApp?.baseline ?? []).map(text => item({ item: text })),
    checks: requiredChecks(spec, config).map(check => item({ id: check.id, text: check.text })),
    verdict: 'pending',
    summary: '',
    failedCriteria: [],
    reviewedAt: null,
    sourceSha256: null
  }
}

export async function reviewStart(root, app, id, ai, spec, config) {
  const path = join(app, 'review.json')
  let round = 1
  if (await exists(path)) {
    const previous = JSON.parse(await readFile(path, 'utf8'))
    if (!previous.reviewedAt) fail('review.json is open; finish it with trial.mjs review before starting another round')
    await mkdir(join(app, 'review', 'rounds'), { recursive: true })
    await rename(path, join(app, 'review', 'rounds', `round-${previous.round}.json`))
    round = previous.round + 1
  }
  await mkdir(join(app, 'review'), { recursive: true })
  if (!await exists(join(app, 'acceptance'))) await cp(join(root, 'templates', 'acceptance'), join(app, 'acceptance'), { recursive: true })
  if (!await exists(join(app, 'acceptance', 'tests', 'chaos.js'))) await cp(join(root, 'templates', 'starter', 'chaos.js'), join(app, 'acceptance', 'tests', 'chaos.js'))
  if (spec.performance?.interactions?.length && !await exists(join(app, 'acceptance', 'tests', 'perf-helpers.js'))) await cp(join(root, 'templates', 'perf', 'perf-helpers.js'), join(app, 'acceptance', 'tests', 'perf-helpers.js'))
  await save(path, skeleton(id, round, spec, config))
  return round
}

// A copy of the app as a new developer would get it: no dependencies, build
// output, local env files, databases, developer evidence or review files.
export async function reviewCopy(app, id, to) {
  const target = to ?? join(tmpdir(), `c2n-review-${id}-${randomBytes(3).toString('hex')}`)
  if (await exists(target)) fail(`${target} already exists`)
  await cp(app, target, {
    recursive: true,
    filter: source => {
      const name = source.split(/[\\/]/).pop()
      return source === app || !(skipDirs.has(name) || skipFile(name))
    }
  })
  return target
}

// Rounds after the first re-review what changed. The source file hashes of
// every stamped round are kept, so the next round sees which files changed,
// what failed and which audits may be carried over unchanged.
const roundsDir = app => join(app, 'review', 'rounds')
// Audits re-done every round: the clean start, and every scenario and
// requirement, which the full blind suite re-runs anyway.
const neverCarried = new Set(['clean-checkout'])

export async function reviewScope(app) {
  const dir = roundsDir(app)
  const rounds = (await readdir(dir).catch(() => [])).map(name => /^round-(\d+)\.json$/.exec(name)?.[1]).filter(Boolean).map(Number).sort((a, b) => a - b)
  if (!rounds.length) return null
  const round = rounds.at(-1)
  const previous = JSON.parse(await readFile(join(dir, `round-${round}.json`), 'utf8'))
  const before = await readFile(join(dir, `round-${round}-files.json`), 'utf8').then(JSON.parse, () => null)
  const now = await sourceFiles(app)
  const files = before && {
    changed: Object.keys(now).filter(f => f in before && before[f] !== now[f]).sort(),
    added: Object.keys(now).filter(f => !(f in before)).sort(),
    removed: Object.keys(before).filter(f => !(f in now)).sort()
  }
  const carryable = [...previous.baseline, ...previous.checks].filter(item => ['pass', 'c2n-defect'].includes(item.result) && !neverCarried.has(item.id)).map(item => item.id ?? item.item)
  const scope = { sinceRound: round, verdict: previous.verdict, failedCriteria: previous.failedCriteria ?? [], files, carryable, note: files ? 'Re-check every failed criterion and every audit touched by a changed file; carry the other passed audits with carriedFrom. Run the full blind suite and the clean checkout every round.' : `Round ${round} kept no file hashes; review everything.` }
  await save(join(app, 'review', 'scope.json'), scope)
  return scope
}

function verdictOf(review) {
  const items = [...review.scenarios, ...review.requirements, ...review.baseline, ...review.checks]
  if (items.some(item => item.result === 'fail')) return 'rejected'
  if (items.some(item => item.result === 'blocked')) return 'blocked'
  return 'accepted'
}

export async function reviewErrors(app, review, spec, config, { digest, stamped }) {
  const errors = []
  const evidenceMissing = async item => {
    for (const file of item.evidence ?? []) if (!await exists(join(app, file))) errors.push(`Evidence file ${file} does not exist`)
  }
  const coverage = (label, expected, actual, key) => {
    const ids = new Set((actual ?? []).map(item => item[key]))
    for (const value of expected) if (!ids.has(value)) errors.push(`review.json ${label} misses ${value}`)
  }
  coverage('scenarios', journeys(spec).map(s => s.id), review.scenarios, 'id')
  coverage('requirements', spec.requirements.map(r => r.id), review.requirements, 'id')
  coverage('baseline', spec.realApp?.baseline ?? [], review.baseline, 'item')
  coverage('checks', requiredChecks(spec, config, stamped ? review.schemaVersion : 2).map(c => c.id), review.checks, 'id')
  for (const item of [...(review.scenarios ?? []), ...(review.requirements ?? []), ...(review.baseline ?? []), ...(review.checks ?? [])]) {
    const label = item.id ?? item.item
    if (!results.includes(item.result)) { errors.push(`review.json ${label}: result must be ${results.join('|')}`); continue }
    if (!item.evidence?.length) errors.push(`review.json ${label}: needs evidence files`)
    if (item.id === 'component-selection' && item.result === 'pass' && !item.evidence?.includes('review/component-selection.md')) {
      errors.push('review.json component-selection: cite review/component-selection.md for a passing audit')
    }
    for (const [check, file] of Object.entries(requiredEvidence)) {
      if (item.id === check && item.result === 'pass' && !item.evidence?.includes(file)) errors.push(`review.json ${check}: cite ${file} for a passing check`)
    }
    if (item.result !== 'pass' && !item.notes?.trim()) errors.push(`review.json ${label}: a ${item.result} result needs notes`)
    if (item.carriedFrom !== undefined) {
      const previous = await readFile(join(roundsDir(app), `round-${item.carriedFrom}.json`), 'utf8').then(JSON.parse, () => null)
      const before = previous && [...previous.baseline, ...previous.checks].find(p => (p.id ?? p.item) === label)
      if (review.scenarios?.includes(item) || review.requirements?.includes(item) || neverCarried.has(item.id)) errors.push(`review.json ${label}: scenarios, requirements and clean-checkout are re-checked every round and cannot be carried`)
      else if (item.carriedFrom !== review.round - 1 || !before) errors.push(`review.json ${label}: carriedFrom must name the previous round, ${review.round - 1}, which recorded this item`)
      else if (!['pass', 'c2n-defect'].includes(before.result) || before.result !== item.result) errors.push(`review.json ${label}: only a passed or c2n-defect result can be carried, unchanged`)
    }
    if (item.result === 'c2n-defect' && (!c2nTag.test(item.c2nDefect?.tag ?? '') || !item.c2nDefect?.reproduction?.trim())) errors.push(`review.json ${label}: a c2n-defect result needs c2nDefect { tag, reproduction }`)
    if (item.result === 'c2n-defect' && item.c2nDefect?.budgets && !item.c2nDefect.budgets.every(id => (spec.performance?.interactions ?? []).some(p => p.id === id))) errors.push(`review.json ${label}: c2nDefect.budgets names an unknown performance interaction`)
    await evidenceMissing(item)
  }
  for (const requirement of review.requirements ?? []) {
    const failing = (review.scenarios ?? []).filter(s => s.requirementIds?.includes(requirement.id) && s.result !== 'pass')
    if (requirement.result === 'c2n-defect' && failing.some(s => s.result !== 'c2n-defect')) errors.push(`review.json ${requirement.id} is a c2n-defect but scenario ${failing.filter(s => s.result !== 'c2n-defect').map(s => s.id).join(', ')} failed for another reason`)
    if (requirement.result === 'pass' && failing.length) errors.push(`review.json ${requirement.id} passes but scenario ${failing.map(s => s.id).join(', ')} did not`)
  }
  if (!review.reviewer?.agent?.trim() || review.reviewer.agent.startsWith('TODO')) errors.push('review.json reviewer.agent must name the reviewing agent')
  if (review.reviewer?.independent && review.blind?.readDeveloperTests !== false) errors.push('An independent review must not read the developer tests')
  if (!review.cleanCheckout?.path || !review.cleanCheckout.commands?.length) errors.push('review.json cleanCheckout needs the copy path and the README commands run there')
  for (const command of review.cleanCheckout?.commands ?? []) {
    if (!command.command?.trim() || !Number.isInteger(command.exitCode) || !command.log) errors.push('Each clean-checkout command needs command, exitCode and log')
    else if (!await exists(join(app, command.log))) errors.push(`Clean-checkout log ${command.log} does not exist`)
  }
  const expected = verdictOf(review)
  if (review.verdict !== expected) errors.push(`review.json verdict is ${review.verdict}; the recorded results make it ${expected}`)
  if (expected === 'rejected' && !review.failedCriteria?.length) errors.push('A rejection lists failedCriteria')
  if (!review.summary?.trim()) errors.push('review.json needs a summary')
  if (stamped) {
    if (!review.reviewedAt || !review.sourceSha256) errors.push('review.json is not recorded; run trial.mjs review')
    else if (review.sourceSha256 !== digest) errors.push('App source changed after the Product Owner review; run final checks and review again')
  }
  return errors
}

// c2n defects the reviewer accepted, with the tags the developer logged.
export const c2nDefects = review => [...(review.scenarios ?? []), ...(review.requirements ?? []), ...(review.baseline ?? []), ...(review.checks ?? [])]
  .filter(item => item.result === 'c2n-defect').map(item => ({ criterion: item.id ?? item.item, ...item.c2nDefect }))

const loggedTags = ai => JSON.stringify([ai.improvementProposals ?? [], ai.componentFallbacks ?? []])

export async function reviewRecord(app, ai, spec, config, digest) {
  const path = join(app, 'review.json')
  const review = JSON.parse(await readFile(path, 'utf8').catch(() => fail('No review.json; run trial.mjs review-start first')))
  if (review.reviewedAt) fail(`Round ${review.round} is already recorded; run review-start for a new round`)
  if (!ai.checks.final?.sourceSha256) fail('Run check --phase final before the review')
  if (ai.checks.final.sourceSha256 !== digest) fail('App source changed since the last final check; the developer must run check --phase final again')
  const errors = await reviewErrors(app, review, spec, config, { digest, stamped: false })
  for (const defect of c2nDefects(review)) if (defect.tag && !loggedTags(ai).includes(defect.tag)) errors.push(`review.json ${defect.criterion}: c2n defect ${defect.tag} is not logged in ai.json improvementProposals or componentFallbacks`)
  if (errors.length) fail(errors.join('\n'))
  review.reviewedAt = new Date().toISOString()
  review.sourceSha256 = digest
  await save(path, review)
  await mkdir(roundsDir(app), { recursive: true })
  await save(join(roundsDir(app), `round-${review.round}-files.json`), await sourceFiles(app))
  ai.reviewer = { independent: Boolean(review.reviewer.independent), agent: review.reviewer.agent, verdict: review.verdict, evidence: 'review.json', round: review.round, reviewedAt: review.reviewedAt, ...(review.checks.some(c => c.id === 'visual-design') ? { visualDesign: review.checks.find(c => c.id === 'visual-design').result } : {}), c2nDefects: c2nDefects(review) }
  for (const requirement of ai.requirements) requirement.acceptance = review.requirements.find(r => r.id === requirement.id)?.result ?? 'untested'
  ai.reviewRounds = [...(ai.reviewRounds ?? []).filter(r => r.round !== review.round), { round: review.round, verdict: review.verdict, reviewedAt: review.reviewedAt, failedCriteria: review.failedCriteria ?? [] }]
  if (review.verdict === 'rejected') ai.correctionCycles = (ai.correctionCycles ?? 0) + 1
  return review
}
