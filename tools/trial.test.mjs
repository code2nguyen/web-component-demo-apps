import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { cp, mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'
import { sourceDigest } from './review.mjs'
import { roundPace } from './rounds.mjs'

const source = resolve(dirname(fileURLToPath(import.meta.url)), '..')

// Keep unrelated runner tests offline and independent of release dates.
async function writePinnedConfig(root) {
  const config = JSON.parse(await readFile(join(source, 'benchmark.config.json'), 'utf8'))
  await writeFile(join(root, 'benchmark.config.json'), JSON.stringify({ ...config, c2nVersion: '1.0.36' }))
}

test('start resolves latest before creating a trial and freezes the exact version', async t => {
  const root = await mkdtemp(join(tmpdir(), 'c2n-version-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  for (const dir of ['tools', 'templates', 'cases']) await cp(join(source, dir), join(root, dir), { recursive: true })
  await rm(join(root, 'tools', 'trial-lock.json'), { force: true })
  await cp(join(source, 'benchmark.config.json'), join(root, 'benchmark.config.json'))
  await writeFile(join(root, 'npm'), `#!/usr/bin/env node
if (process.argv.slice(2, 5).join(' ') !== 'view @c2n/components@latest version') process.exit(2)
if (!process.env.TEST_RELEASE) process.exit(1)
console.log(process.env.TEST_RELEASE)
`, { mode: 0o755 })
  const start = (release, ...options) => spawnSync(process.execPath, [
    'tools/trial.mjs', 'start', '--case', 'expense-v1', '--mode', 'docs', '--agent', 'codex', '--model', 'test', ...options
  ], { cwd: root, encoding: 'utf8', env: { ...process.env, PATH: `${root}:${process.env.PATH}`, TEST_RELEASE: release } })

  for (const release of ['', '^1.2.3']) {
    assert.match(start(release).stderr, /Cannot resolve @c2n\/components@latest/)
    await assert.rejects(readFile(join(root, 'tools', 'trial-lock.json')), { code: 'ENOENT' })
  }
  assert.match(start('', '--c2n-version', '^1.0.0').stderr, /exact version/)
  for (const [release, expected] of [['1.2.3', '1.2.3'], ['1.2.4', '1.2.4'], ['', '1.0.36']]) {
    const result = start(release, ...(release ? [] : ['--c2n-version', expected]))
    assert.equal(result.status, 0, result.stderr)
    const app = join(root, 'apps', result.stdout.trim())
    const read = async file => JSON.parse(await readFile(join(app, file), 'utf8'))
    assert.equal((await read('ai.json')).c2nVersion, expected)
    assert.equal((await read('benchmark.config.json')).c2nVersion, expected)
    assert.equal((await read('package.json')).dependencies['@c2n/components'], expected)
    await rm(join(root, 'tools', 'trial-lock.json'))
  }
})

// A simple case's component minimums: 15 components, 8 families, 3 advanced.
const fixtureComponents = ['c2-app-shell', 'c2-header', 'c2-page-header', 'c2-side-nav', 'c2-bottom-nav', 'c2-form', 'c2-text-field', 'c2-password-field', 'c2-button', 'c2-toast', 'c2-skeleton', 'c2-badge', 'c2-money-input', 'c2-tag-input', 'c2-date-fields', 'c2-kanban']
const fixtureFocus = ['c2-money-input', 'c2-tag-input', 'c2-date-fields']

// The simple level's experience moments, each served by one c2n component.
const fixtureExperience = { loading: 'c2-skeleton', 'empty-state': 'c2-status-panel', 'error-recovery': 'c2-status-panel', 'action-feedback': 'c2-toast', 'destructive-confirm': 'c2-confirm-dialog', 'icon-labels': 'c2-icon-button', 'time-display': 'c2-relative-time' }
// The simple level's standard surfaces.
const fixtureSurfaces = { 'app-frame': ['c2-app-shell', 'c2-header', 'c2-side-nav', 'c2-bottom-nav', 'c2-page-header'], 'page-layout': ['c2-card', 'c2-fieldset', 'c2-tabs', 'c2-separator'], settings: ['c2-form', 'c2-switch', 'c2-select', 'c2-save-bar'] }
const fixtureUsed = [...new Set([...fixtureComponents, ...Object.values(fixtureExperience), ...Object.values(fixtureSurfaces).flat()])].sort()

// A product in use: personas, history, states, a lifecycle, a first run and system pages.
const fixtureProduct = {
  personas: [{ name: 'Ada Park', role: 'tester', login: 'tester@example.test', workload: 'heavy', about: 'Checks items all day.' }, { name: 'Noor Haddad', role: 'tester', login: 'new@example.test', workload: 'new', about: 'Joined today.' }],
  history: { months: 1, description: 'A month of items, busiest last week.' },
  states: [{ state: 'open', share: 50 }, { state: 'doing', share: 30 }, { state: 'done', share: 20 }],
  examples: ['Calibrate the north scale', 'Order sealing tape', 'Review the Tuesday batch', 'Label shelf C', 'Archive the spring samples'],
  lifecycle: [{ scenarioId: 'S2', roles: ['tester'], screens: ['home', 'item', 'settings'] }],
  firstRun: { scenarioId: 'S3', persona: 'Noor Haddad' },
  systemPages: [{ page: 'not-found', behaviour: 'A link back to the board.' }, { page: 'session-expired', behaviour: 'Returns to the board after sign-in.' }, { page: 'server-unavailable', behaviour: 'Keeps the board and offers a retry.' }]
}

// A complete design direction, as every new case freezes one.
const fixtureDesign = {
  brand: { name: 'Fixture', personality: 'Plain and exact.' },
  references: [{ product: 'Linear', take: 'restrained color and crisp small type' }],
  color: { primary: '#1F5F8B', neutral: '#5B6472', scheme: 'light', usage: 'Primary only on the main action.', status: [{ state: 'open', color: '#B7791F' }, { state: 'doing', color: '#6B46C1' }, { state: 'done', color: '#2F855A' }, { state: 'late', color: '#C53030' }] },
  typography: { ui: 'Inter, system-ui, sans-serif', scale: 'Titles 24px semibold, body 14px.' },
  density: 'comfortable', shape: 'Small corners, hairline borders.', voice: 'Plain sentence case.',
  principles: ['One primary action per view.', 'Numbers are tabular.', 'Empty states say what to do next.']
}

async function fillReview(app, overrides = {}) {
  const review = JSON.parse(await readFile(join(app, 'review.json'), 'utf8'))
  await mkdir(join(app, 'review'), { recursive: true })
  await writeFile(join(app, 'review', 'evidence.txt'), 'observed\n')
  for (const item of [...review.scenarios, ...review.requirements, ...review.baseline, ...review.checks]) Object.assign(item, { result: 'pass', evidence: ['review/evidence.txt'] })
  const selection = review.checks.find(c => c.id === 'component-selection')
  if (selection) {
    await writeFile(join(app, 'review', 'component-selection.md'), 'Checked task-specific controls against the catalog.\n')
    selection.evidence = ['review/component-selection.md']
  }
  for (const [check, file] of [['screens', 'review/screens.md'], ['visual-design', 'review/visual-design.md'], ['lived-in-data', 'review/lived-in-data.md'], ['system-pages', 'review/system-pages.md']]) {
    const item = review.checks.find(c => c.id === check)
    if (!item) continue
    await writeFile(join(app, file), 'One row per screen with screenshots.\n')
    item.evidence = [file]
  }
  Object.assign(review, {
    reviewer: { agent: 'subagent c2n-product-owner', independent: true },
    cleanCheckout: { path: '/tmp/clean', commands: [{ command: 'npm install', exitCode: 0, log: 'review/evidence.txt' }] },
    summary: 'All criteria observed.', verdict: 'accepted'
  }, overrides)
  if (overrides.change) overrides.change(review)
  delete review.change
  await writeFile(join(app, 'review.json'), JSON.stringify(review, null, 2))
}

test('a trial keeps its case and first attempt frozen through final review', async () => {
  const root = await mkdtemp(join(tmpdir(), 'c2n-trial-test-'))
  try {
    await mkdir(join(root, 'tools'))
    await mkdir(join(root, 'cases'))
    await mkdir(join(root, 'templates'))
    await cp(join(source, 'tools', 'trial.mjs'), join(root, 'tools', 'trial.mjs'))
    await cp(join(source, 'tools', 'stack.mjs'), join(root, 'tools', 'stack.mjs'))
    await cp(join(source, 'tools', 'review.mjs'), join(root, 'tools', 'review.mjs'))
    await cp(join(source, 'tools', 'perf.mjs'), join(root, 'tools', 'perf.mjs'))
    await cp(join(source, 'tools', 'realism.mjs'), join(root, 'tools', 'realism.mjs'))
    await cp(join(source, 'tools', 'patterns.mjs'), join(root, 'tools', 'patterns.mjs'))
    await cp(join(source, 'tools', 'components.mjs'), join(root, 'tools', 'components.mjs'))
    await cp(join(source, 'tools', 'design.mjs'), join(root, 'tools', 'design.mjs'))
    await cp(join(source, 'tools', 'product.mjs'), join(root, 'tools', 'product.mjs'))
    await cp(join(source, 'tools', 'rounds.mjs'), join(root, 'tools', 'rounds.mjs'))
    await cp(join(source, 'templates'), join(root, 'templates'), { recursive: true })
    await writePinnedConfig(root)
    await writeFile(join(root, 'package.json'), '{"type":"module"}\n')
    const spec = {
      schemaVersion: 1, id: 'fixture', complexity: 'simple', origin: { request: 'Create a simple test app.', componentFocus: fixtureFocus, centerpieceFocus: ['kanban'] },
      title: 'Fixture app', domain: 'testing', problem: 'Test the trial runner.',
      architecture: { rationale: 'A single static page needs no server.' },
      stack: { frontend: { choice: 'vanilla', source: 'ai', rationale: 'Plain page.' }, backend: { choice: 'node-http', source: 'ai', rationale: 'Tiny API.' }, database: { choice: 'sqlite', source: 'ai', rationale: 'One file.' }, auth: { choice: 'custom-session', source: 'ai', rationale: 'Cookie session.' } },
      auth: { methods: ['email-password'], session: 'cookie session', seedAccounts: [{ role: 'tester', login: 'tester@example.test' }, { role: 'tester', login: 'new@example.test' }] },
      product: fixtureProduct,
      services: [],
      realApp: JSON.parse(await readFile(join(source, 'benchmark.config.json'), 'utf8')).realApp,
      users: { roles: ['tester'], expectedUsers: 2, concurrentUsers: 1 }, data: { seedRecords: 20, traits: ['long-text', 'unicode', 'missing-optional', 'markup-like'].map(trait => ({ trait, where: 'item names in the list' })) },
      edgeCases: ['rapid-repeat', 'server-error', 'empty-and-boundary', 'slow-network'].map((kind, i) => ({ id: `E${i + 1}`, kind, requirementIds: ['R2'], steps: ['Submit the form.'], expected: 'One record, clear feedback.' })),
      constraints: ['Use @c2n/components'],
      requirements: [{ id: 'R1', text: 'Sign in to see the page.', priority: 'must', focus: 'backend', areas: ['authentication'] }, { id: 'R2', text: 'Fill a validated form.', priority: 'must', focus: 'ui' }, { id: 'R3', text: 'See loading and empty states.', priority: 'must', focus: 'ui' }, { id: 'R4', text: 'Navigate at 375px.', priority: 'must', focus: 'ui' }],
      testScenarios: [{ id: 'S1', requirementIds: ['R1', 'R2', 'R3', 'R4'], steps: ['Open the page.'], expected: 'The page is visible.' }, { id: 'S2', requirementIds: ['R2', 'R3', 'R4'], steps: ['Sign in.', 'Add an item.', 'Move it.', 'Open it.', 'Change a setting.', 'Reload.'], expected: 'The item kept its place.' }, { id: 'S3', requirementIds: ['R3'], steps: ['Sign in with no items.'], expected: 'The empty page offers the first action.' }],
      design: fixtureDesign,
      ui: { screens: [{ id: 'sign-in', purpose: 'Sign in', route: '/sign-in' }, { id: 'home', purpose: 'Form and a board of items', centerpiece: 'kanban', route: '/' }, { id: 'item', purpose: 'One item in a drawer', within: 'home' }, { id: 'settings', purpose: 'Preferences', route: '/settings' }, { id: 'account', purpose: 'Profile and password', route: '/account' }], patterns: ['complex-form', 'loading-empty-error-states', 'responsive-navigation', 'toasts-notifications', 'theming-dark-mode'].map(pattern => ({ pattern, requirementIds: ['R2'] })), components: fixtureComponents.map(tag => ({ tag, use: 'Part of the fixture page.', requirementIds: ['R2'], ...(fixtureFocus.includes(tag) ? { source: 'rotation' } : {}) })), experience: Object.entries(fixtureExperience).map(([moment, tag]) => ({ moment, where: 'The fixture list.', components: [tag] })), surfaces: Object.entries(fixtureSurfaces).map(([surface, components]) => ({ surface, where: 'The fixture page.', components, requirementIds: ['R4'] })) },
      acceptance: { testKinds: ['workflow', 'integration', 'accessibility', 'build'] }
    }
    await writeFile(join(root, 'cases', 'fixture.json'), `${JSON.stringify(spec)}\n`)
    const run = (...args) => spawnSync(process.execPath, [join(root, 'tools', 'trial.mjs'), ...args], { cwd: root, encoding: 'utf8' })
    const started = run('start', '--case', 'fixture', '--mode', 'docs', '--agent', 'codex', '--model', 'test-model')
    assert.equal(started.status, 0, started.stderr)
    const id = started.stdout.trim()
    const app = join(root, 'apps', id)
    const prompt = await readFile(join(app, 'PROMPT.md'), 'utf8')
    assert.match(prompt, /Original request: Create a simple test app/)
    assert.match(prompt, /Open the page/)
    const aiPath = join(app, 'ai.json')
    // The first-attempt prompt states needs without tag names, so discovery is measured.
    const needs = prompt.slice(prompt.indexOf('## c2n components: find the right one for each need'))
    assert.ok(needs.length > 100)
    assert.doesNotMatch(needs.slice(0, needs.indexOf('\n## ', 5)), /c2-[a-z]/)
    assert.match(prompt, /\*\*home\*\* is built around a c2n workspace component for work moved through stages/)
    assert.match(prompt, /\*\*icon-labels\*\* — .*Here: The fixture list\./)
    await mkdir(join(app, 'src'), { recursive: true })
    await writeFile(join(app, 'src', 'page.js'), `export const page = \`${fixtureUsed.map(tag => `<${tag}></${tag}>`).join('\n')}\`\n`)
    const pkgPath = join(app, 'package.json')
    const pkg = JSON.parse(await readFile(pkgPath, 'utf8'))
    assert.equal(pkg.scripts.test, undefined)
    assert.equal(pkg.scripts['test:e2e'], 'playwright test')
    pkg.scripts.test = 'node --test'
    pkg.scripts.dev = 'node server.js'
    pkg.scripts.seed = 'node seed.js'
    pkg.dependencies = { ...pkg.dependencies, zod: '4.0.0', 'drizzle-kit': '1.0.0', 'rate-limiter-flexible': '7.0.0', helmet: '8.0.0', 'csrf-csrf': '4.0.0', bcrypt: '6.0.0' }
    await writeFile(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`)
    const ai = JSON.parse(await readFile(aiPath, 'utf8'))
    ai.checks.first = { build: { exitCode: 1 }, test: { exitCode: 0 }, e2e: { exitCode: 1 } }
    for (const r of ai.requirements) { r.firstAttempt = 'fail'; r.firstEvidence = 'evidence/first-build.txt' }
    await writeFile(aiPath, `${JSON.stringify(ai, null, 2)}\n`)
    assert.match(run('reveal', id).stderr, /checkpoint before revealing/)
    assert.equal(run('checkpoint', id).status, 0)
    const discovery = JSON.parse(await readFile(join(app, 'first-attempt.json'), 'utf8')).discovery
    assert.deepEqual([discovery.found, discovery.expected, discovery.missed], [fixtureUsed.length, fixtureUsed.length, []])
    assert.equal(discovery.byKind.centerpiece.found, 1)
    assert.match(run('validate', id).stderr, /never revealed; run trial\.mjs reveal/)
    assert.equal(run('reveal', id).status, 0)
    const revealed = await readFile(join(app, 'COMPONENTS.md'), 'utf8')
    assert.match(revealed, /Discovery before the reveal: 27 of 27/)
    assert.match(revealed, /\*\*home\*\* is built around `c2-kanban`/)
    assert.match(revealed, /\*\*icon-labels\*\* — .*Use `c2-icon-button`/)
    assert.notEqual(run('checkpoint', id).status, 0)
    await writeFile(join(app, 'REPORT.md'), '# Report\n\nThis contains a substantive test fixture report with observations and evidence for the final review.\n')
    await writeFile(join(app, 'README.md'), '# Fixture app\n\nThis test fixture describes the app, its frozen specification, how to install dependencies, and how to run tests and build it.\n')
    const after = JSON.parse(await readFile(aiPath, 'utf8'))
    for (const r of after.requirements) { r.final = 'pass'; r.finalEvidence = 'evidence/final-test.txt' }
    after.checks.final = { build: { exitCode: 0 }, test: { exitCode: 0 }, e2e: { exitCode: 0, scenarios: {} }, sourceSha256: await sourceDigest(app) }
    after.improvementProposals = [{ priority: 'P2', summary: 'Improve one documented API', evidence: 'REPORT.md#proposal' }]
    after.workflowImprovements = ['Check package exports before writing markup.']
    after.componentUsage = { phase: 'final', used: fixtureUsed }
    await writeFile(aiPath, `${JSON.stringify(after, null, 2)}\n`)
    let checked = run('validate', id).stderr
    assert.match(checked, /Missing review\.json/)
    assert.match(checked, /Missing toolingReview.skill.proposal/)
    assert.match(checked, /Missing toolingReview.mcp.proposal/)
    for (const [target, entry] of Object.entries(after.toolingReview)) {
      assert.equal(entry.usage, 'excluded')
      Object.assign(entry, {
        priority: 'P1', finding: 'A manual input hid the search affordance.',
        evidence: 'case.json', verification: 'Ask for search and check the first match.',
        proposal: target === 'skill' ? 'Document task-based lookup.' : 'Rank the dedicated search field first.'
      })
    }
    const mcpProposal = after.toolingReview.mcp.proposal
    after.toolingReview.mcp.proposal = after.toolingReview.skill.proposal
    after.toolingReview.skill.usage = 'used'
    after.toolingReview.mcp.evidence = 'missing-file.md'
    await writeFile(aiPath, JSON.stringify(after))
    const invalidTools = run('validate', id).stderr
    assert.match(invalidTools, /distinct recommendations/)
    after.toolingReview.mcp.proposal = mcpProposal
    assert.match(invalidTools, /toolingReview.skill.usage must be excluded/)
    assert.match(invalidTools, /toolingReview.mcp.evidence must name a nonempty file/)
    after.toolingReview.skill.usage = 'excluded'
    after.toolingReview.mcp.evidence = 'case.json'
    assert.match(checked, /No workflow test names scenario S1/)
    assert.match(checked, /No workflow test names edge case E2/)
    after.checks.final.e2e.scenarios = { S1: { tests: 2, passed: true }, S2: { tests: 2, passed: true }, S3: { tests: 2, passed: true }, E1: { tests: 2, passed: true }, E2: { tests: 2, passed: true }, E3: { tests: 2, passed: true }, E4: { tests: 2, passed: true } }
    await writeFile(aiPath, `${JSON.stringify(after, null, 2)}\n`)
    assert.match(checked, /No open-source library found for logging \(for example pino/)
    assert.doesNotMatch(checked, /library found for (validation|migrations|rate-limiting|security-headers|csrf)/)
    after.customImplementations = [{ concern: 'logging', reason: 'console only', files: ['server.js'], librariesConsidered: [] }]
    await writeFile(aiPath, `${JSON.stringify(after, null, 2)}\n`)
    assert.match(run('validate', id).stderr, /Custom logging must list the open-source libraries considered/)
    after.customImplementations[0].librariesConsidered = ['pino: fine, but stdout JSON lines from node:util suffice for a 20-line fixture']
    await writeFile(aiPath, `${JSON.stringify(after, null, 2)}\n`)
    assert.doesNotMatch(run('validate', id).stderr, /logging/)
    assert.equal(run('review-start', id).status, 0)
    await fillReview(app)
    await writeFile(join(app, '.env.example'), 'DATABASE_URL=file:./dev.db\n')
    assert.match(run('review', id).stderr, /source changed since the last final check/)
    after.checks.final.sourceSha256 = await sourceDigest(app)
    await mkdir(join(app, '.data', 'pg'), { recursive: true })
    await writeFile(join(app, '.data', 'pg', 'base'), String(Date.now()))
    assert.equal(await sourceDigest(app), after.checks.final.sourceSha256, 'local service data is not source')
    await writeFile(aiPath, `${JSON.stringify(after, null, 2)}\n`)
    // The design detector is a recorded signal bound to the final source; a stub stands in for the pinned package.
    assert.match(run('validate', id).stderr, /Missing design detector record/)
    await writeFile(join(root, 'fake-detector.mjs'), "console.log(JSON.stringify(process.argv.includes('--viewport') ? [] : [{ antipattern: 'side-tab', file: 'src/style.css', line: 3 }]))\n")
    const designed = spawnSync(process.execPath, [join(root, 'tools', 'trial.mjs'), 'design', id, '--url', 'http://127.0.0.1:4173'], { cwd: root, encoding: 'utf8', env: { ...process.env, C2N_DESIGN_DETECTOR: `${process.execPath} ${join(root, 'fake-detector.mjs')}` } })
    assert.equal(designed.status, 0, designed.stderr)
    const detected = JSON.parse(await readFile(aiPath, 'utf8')).metrics.designDetector
    assert.equal(detected.findings, 1)
    assert.deepEqual(detected.scans.map(scan => scan.findings), [1, 0, 0])
    assert.deepEqual(detected.scans[0].byRule, { 'side-tab': 1 })
    assert.equal(JSON.parse(await readFile(join(app, detected.file), 'utf8')).scans[0].raw[0].file, 'src/style.css')
    // Every screen needs a desktop and a 375px screenshot; they are an output, not source.
    await readFile(join(app, 'e2e', 'screens.spec.js'))
    assert.match(run('validate', id).stderr, /Missing screenshots\/item-mobile-375\.png/)
    await mkdir(join(app, 'screenshots'))
    for (const screen of spec.ui.screens) for (const project of ['desktop', 'mobile-375']) await writeFile(join(app, 'screenshots', `${screen.id}-${project}.png`), 'png')
    assert.equal(await sourceDigest(app), after.checks.final.sourceSha256, 'screenshots are not source')
    assert.match(run('validate', id).stderr, /SCREENS.md is missing or stale/)
    assert.equal(run('review', id).status, 0)
    assert.equal(JSON.parse(await readFile(aiPath, 'utf8')).reviewer.verdict, 'accepted')
    assert.equal(run('summary', id).status, 0)
    assert.match(await readFile(join(app, 'SUMMARY.md'), 'utf8'), /Product Owner acceptance \(blind tests, round 1\): 4\/4/)
    assert.match(await readFile(join(app, 'SUMMARY.md'), 'utf8'), /## Proposed c2n components\n\n- None\./)
    assert.match(await readFile(join(app, 'SCREENS.md'), 'utf8'), /## item\n\nOne item in a drawer Opens within home\.\n\n\| Desktop \| 375px \|\n\| --- \| --- \|\n\| !\[item on desktop\]\(screenshots\/item-desktop\.png\) \| !\[item at 375px\]\(screenshots\/item-mobile-375\.png\) \|/)
    assert.match(await readFile(join(app, 'SUMMARY.md'), 'utf8'), /## Visual design\n\n- Product Owner visual review: pass\n- Detector impeccable@[\d.]+ .*\n  - source src index\.html: 1 finding\(s\) side-tab ×1/)
    assert.equal(run('validate', id).status, 0, run('validate', id).stderr)
    const reportPath = join(app, 'REPORT.md')
    const report = await readFile(reportPath, 'utf8')
    assert.match(report, /substantive test fixture report/)
    assert.match(report, /Hypothesis to test/)
    for (const { proposal } of Object.values(after.toolingReview)) {
      assert.ok(report.includes(proposal))
      assert.ok((await readFile(join(app, 'SUMMARY.md'), 'utf8')).includes(proposal))
    }
    await writeFile(reportPath, report.replace(after.toolingReview.mcp.proposal, 'Removed'))
    assert.match(run('finish', id).stderr, /REPORT.md needs current skill and MCP proposals/)
    assert.equal(run('summary', id).status, 0)
    assert.equal(await readFile(reportPath, 'utf8'), report)
    const stamped = JSON.parse(await readFile(aiPath, 'utf8'))
    stamped.requirements[0].firstAttempt = 'pass'
    await writeFile(aiPath, `${JSON.stringify(stamped, null, 2)}\n`)
    assert.match(run('validate', id).stderr, /First-attempt result changed/)
    stamped.requirements[0].firstAttempt = 'fail'
    await writeFile(aiPath, `${JSON.stringify(stamped, null, 2)}\n`)
    assert.equal(run('validate', id).status, 0)
    await writeFile(join(app, 'PROMPT.md'), `${prompt}\nA changed instruction.\n`)
    assert.match(run('validate', id).stderr, /Frozen developer prompt changed/)
    await writeFile(join(app, 'PROMPT.md'), prompt)
    assert.match(prompt, /## Screens and navigation[\s\S]*\*\*settings\*\* at `\/settings`[\s\S]*Overlays:\n- \*\*item\*\* opens within home/)
    assert.match(prompt, /## A product in use[\s\S]*\*\*Ada Park\*\* \(tester, tester@example\.test\)[\s\S]*- open: about 50% of records[\s\S]*### Lifecycle[\s\S]*- S2: roles tester; screens home, item, settings[\s\S]*### First run[\s\S]*Scenario S3, as Noor Haddad\.[\s\S]*\*\*not-found\*\*/)
    assert.match(prompt, /## Design direction[\s\S]*\*\*Fixture\*\* — Plain and exact\.[\s\S]*Primary: #1F5F8B[\s\S]*### Craft rules for every screen/)
    const designFile = await readFile(join(app, 'DESIGN.md'), 'utf8')
    assert.match(designFile, /^# Fixture design direction[\s\S]*## Colors\n\n- Primary: #1F5F8B/)
    await writeFile(join(app, 'DESIGN.md'), designFile.replace('#1F5F8B', '#FF00FF'))
    assert.match(run('validate', id).stderr, /DESIGN.md differs from the frozen design direction/)
    await writeFile(join(app, 'DESIGN.md'), designFile)
    const changed = { ...spec, title: 'Changed case' }
    await writeFile(join(app, 'case.json'), `${JSON.stringify(changed)}\n`)
    assert.match(run('validate', id).stderr, /Frozen case changed/)
    await writeFile(join(app, 'case.json'), `${JSON.stringify(spec)}\n`)
    assert.match(run('finish', id, '--rejected').stderr, /--rejected applies only to a trial whose last Product Owner round was rejected/)
    assert.match(run('finish', id, '--unfinished').stderr, /The trial is valid; finish it without --unfinished/)
    const accepted = await readFile(aiPath, 'utf8')
    const rejectedAi = JSON.parse(accepted)
    rejectedAi.reviewer = { ...rejectedAi.reviewer, verdict: 'rejected', round: 1 }
    await writeFile(aiPath, JSON.stringify(rejectedAi))
    assert.match(run('finish', id, '--rejected').stderr, /needs at least one correction round/)
    assert.match(run('finish', id, '--unfinished').stderr, /--unfinished applies only to a trial whose last Product Owner round was accepted/)
    assert.match(run('finish', id).stderr, /Product Owner rejected the app/)
    await writeFile(aiPath, accepted)
    assert.equal(run('finish', id).status, 0)
    assert.equal(JSON.parse(await readFile(aiPath, 'utf8')).status, 'completed')
    const assisted = run('start', '--case', 'fixture', '--mode', 'assisted', '--agent', 'codex', '--model', 'test-model')
    assert.equal(assisted.status, 0, assisted.stderr)
    assert.equal(await readFile(join(root, 'apps', assisted.stdout.trim(), 'PROMPT.md'), 'utf8'), prompt)
    const assistedId = assisted.stdout.trim()
    const assistedPath = join(root, 'apps', assistedId, 'ai.json')
    const assistedAi = JSON.parse(await readFile(assistedPath, 'utf8'))
    assert.equal(assistedAi.toolingReview.skill.usage, null)
    assistedAi.toolingReview = after.toolingReview
    await writeFile(assistedPath, JSON.stringify(assistedAi))
    assert.match(run('summary', assistedId).stderr, /usage must be used or unavailable or unused/)
    assistedAi.toolingReview.skill.usage = 'used'
    assistedAi.toolingReview.mcp.usage = 'unavailable'
    await writeFile(assistedPath, JSON.stringify(assistedAi))
    assert.equal(run('summary', assistedId).status, 0)
    const assistedReport = await readFile(join(root, 'apps', assistedId, 'REPORT.md'), 'utf8')
    assert.match(assistedReport, /Used in the trial/)
    assert.match(assistedReport, /Unavailable during the trial/)
    assert.equal(assistedReport.match(/## Skill and MCP improvements/g).length, 1)
  } finally { await rm(root, { recursive: true, force: true }) }
})

test('cases must fit the complexity rubric and browser cases get a Playwright starter', async () => {
  const root = await mkdtemp(join(tmpdir(), 'c2n-trial-test-'))
  try {
    await mkdir(join(root, 'tools'))
    await mkdir(join(root, 'cases'))
    await cp(join(source, 'tools', 'trial.mjs'), join(root, 'tools', 'trial.mjs'))
    await cp(join(source, 'tools', 'stack.mjs'), join(root, 'tools', 'stack.mjs'))
    await cp(join(source, 'tools', 'review.mjs'), join(root, 'tools', 'review.mjs'))
    await cp(join(source, 'tools', 'perf.mjs'), join(root, 'tools', 'perf.mjs'))
    await cp(join(source, 'tools', 'realism.mjs'), join(root, 'tools', 'realism.mjs'))
    await cp(join(source, 'tools', 'patterns.mjs'), join(root, 'tools', 'patterns.mjs'))
    await cp(join(source, 'tools', 'components.mjs'), join(root, 'tools', 'components.mjs'))
    await cp(join(source, 'tools', 'design.mjs'), join(root, 'tools', 'design.mjs'))
    await cp(join(source, 'tools', 'product.mjs'), join(root, 'tools', 'product.mjs'))
    await cp(join(source, 'tools', 'rounds.mjs'), join(root, 'tools', 'rounds.mjs'))
    await cp(join(source, 'templates'), join(root, 'templates'), { recursive: true })
    await writePinnedConfig(root)
    await cp(join(source, 'cases', 'expense-v1.json'), join(root, 'cases', 'expense-v1.json'))
    const run = (...args) => spawnSync(process.execPath, [join(root, 'tools', 'trial.mjs'), ...args], { cwd: root, encoding: 'utf8' })
    const spec = JSON.parse(await readFile(join(root, 'cases', 'expense-v1.json'), 'utf8'))
    const extra = { id: 'R13', text: 'One requirement too many.', priority: 'must', focus: 'ui', areas: [] }
    const tooSmall = { ...spec, id: 'too-small', requirements: [...spec.requirements, extra], testScenarios: [...spec.testScenarios, { id: 'S99', requirementIds: ['R13'], steps: ['Do it.'], expected: 'Done.' }] }
    await writeFile(join(root, 'cases', 'too-small.json'), JSON.stringify(tooSmall))
    assert.match(run('start', '--case', 'too-small', '--mode', 'docs', '--agent', 'claude', '--model', 'm').stderr, /medium case needs 8-12 requirements; it has 13/)
    const noBrowser = { ...spec, id: 'no-browser', acceptance: { testKinds: ['unit', 'build'] } }
    await writeFile(join(root, 'cases', 'no-browser.json'), JSON.stringify(noBrowser))
    assert.match(run('start', '--case', 'no-browser', '--mode', 'docs', '--agent', 'claude', '--model', 'm').stderr, /must list test kind "workflow"/)
    // A product needs screens with their own URL and a frozen design direction.
    const attemptCase = async (id, change, pattern) => {
      const variant = { ...structuredClone(spec), id }
      change(variant)
      await writeFile(join(root, 'cases', `${id}.json`), JSON.stringify(variant))
      assert.match(run('validate-case', id).stderr, pattern)
    }
    await attemptCase('one-page', v => { for (const screen of v.ui.screens.slice(2)) { delete screen.route; screen.within = 'expenses' } }, /medium case needs at least 7 screens with their own route; it has 2/)
    await attemptCase('shared-route', v => { v.ui.screens[2].route = '/expenses' }, /Screens share the route \/expenses/)
    await attemptCase('no-route', v => { delete v.ui.screens[1].route }, /Screen expenses needs route/)
    await attemptCase('no-product', v => { delete v.product }, /Case needs product/)
    await attemptCase('no-newcomer', v => { v.product.personas.find(p => p.workload === 'new').workload = 'typical' }, /needs a persona with workload new/)
    await attemptCase('unseeded-persona', v => { v.product.personas[0].login = 'nobody@example.test' }, /Persona Mai Tran needs a login listed in auth.seedAccounts/)
    await attemptCase('no-reviewer-persona', v => { v.product.personas = v.product.personas.filter(p => p.role !== 'reviewer') }, /needs a persona for role reviewer/)
    await attemptCase('short-history', v => { v.product.history.months = 1 }, /medium case seeds at least 3 month\(s\) of history/)
    await attemptCase('uneven-states', v => { v.product.states[0].share = 50 }, /shares must add up to 100/)
    await attemptCase('filler-examples', v => { v.product.examples[0] = 'Lorem ipsum dolor' }, /reads like placeholder text/)
    await attemptCase('numbered-examples', v => { v.product.examples[1] = 'Expense 12' }, /"Expense 12" reads like placeholder text/)
    await attemptCase('short-lifecycle', v => { v.product.lifecycle[0].scenarioId = 'S5' }, /Lifecycle scenario S5 needs at least 8 steps/)
    await attemptCase('one-role-lifecycle', v => { v.product.lifecycle[0].roles = ['employee'] }, /needs roles naming at least 2 role/)
    await attemptCase('first-run-veteran', v => { v.product.firstRun.persona = 'Mai Tran' }, /must have workload new/)
    await attemptCase('no-forbidden-page', v => { v.product.systemPages = v.product.systemPages.filter(p => p.page !== 'forbidden') }, /product.systemPages needs forbidden/)
    await attemptCase('undesigned', v => { delete v.design }, /Case needs design/)
    await attemptCase('bad-color', v => { v.design.color.primary = 'blue' }, /design.color.primary must be a hex color/)
    await attemptCase('no-status-colors', v => { delete v.design.color.status }, /design.color.status needs at least 4/)
    await attemptCase('status-is-primary', v => { v.design.color.status[0].color = '#1F5F8B' }, /must not reuse the primary color/)
    await attemptCase('few-principles', v => { v.design.principles = ['Be nice.'] }, /design.principles needs at least 3/)
    await attemptCase('tagged-design', v => { v.design.principles[0] = 'Use c2-card everywhere.' }, /design must not name c2- tags/)
    const started = run('start', '--case', 'expense-v1', '--mode', 'docs', '--agent', 'claude', '--model', 'm')
    assert.equal(started.status, 0, started.stderr)
    const app = join(root, 'apps', started.stdout.trim())
    const pkg = JSON.parse(await readFile(join(app, 'package.json'), 'utf8'))
    assert.equal(pkg.scripts['test:e2e'], 'playwright test')
    assert.ok(pkg.devDependencies['@playwright/test'] && pkg.devDependencies['@axe-core/playwright'])
    await readFile(join(app, 'playwright.config.js'))
    await readFile(join(app, 'e2e', 'smoke.spec.js'))
    assert.equal(JSON.parse(await readFile(join(app, 'ai.json'), 'utf8')).browserTestsRequired, true)
    delete pkg.scripts['test:e2e']
    await writeFile(join(app, 'package.json'), JSON.stringify(pkg))
    assert.match(run('check', started.stdout.trim(), '--phase', 'first').stderr, /needs a test:e2e script/)

    // A fake Playwright run: S1 passes on both projects, S2 fails on one, S3-S12 have no test.
    const report = { suites: [{ title: 'S1.spec.js', specs: [{ title: 'S1 creates an expense', ok: true, tests: [{ status: 'expected' }, { status: 'expected' }] }], suites: [] },
      { title: 'review.spec.js', specs: [], suites: [{ title: 'S2 grid', specs: [{ title: 'filters and sorts', ok: false, tests: [{ status: 'expected' }, { status: 'unexpected' }] }] }] }] }
    await writeFile(join(app, 'fake-e2e.mjs'), `import { writeFileSync } from 'node:fs'\nwriteFileSync(process.env.C2N_E2E_JSON, ${JSON.stringify(JSON.stringify(report))})\nprocess.exit(1)\n`)
    pkg.scripts = { build: 'node -e 0', 'test:e2e': 'node fake-e2e.mjs' }
    await writeFile(join(app, 'package.json'), JSON.stringify(pkg))
    const checkedRun = run('check', started.stdout.trim(), '--phase', 'first')
    assert.equal(checkedRun.status, 0, checkedRun.stderr)
    assert.match(checkedRun.stderr, /no workflow test names S3, S4, .*S14, E1, E2, .*E10/)
    const recorded = JSON.parse(await readFile(join(app, 'ai.json'), 'utf8')).checks.first
    assert.equal(recorded.test, undefined)
    assert.equal(recorded.e2e.exitCode, 1)
    assert.equal(recorded.e2e.totalTests, 2)
    assert.deepEqual(recorded.e2e.scenarios.S1, { tests: 1, passed: true })
    assert.deepEqual(recorded.e2e.scenarios.S2, { tests: 1, passed: false })
    assert.deepEqual(recorded.e2e.scenarios.S10, { tests: 0, passed: false })
    const patterns = JSON.parse(await readFile(join(app, 'ai.json'), 'utf8')).repeatedPatterns
    assert.equal(patterns.phase, 'first')
    assert.deepEqual(patterns.candidates, [])
  } finally { await rm(root, { recursive: true, force: true }) }
})

test('user stack pins are kept, the frontend rotates, and the real stack is detected', async () => {
  const root = await mkdtemp(join(tmpdir(), 'c2n-trial-test-'))
  try {
    await mkdir(join(root, 'tools'))
    await mkdir(join(root, 'cases'))
    for (const file of ['trial.mjs', 'stack.mjs', 'review.mjs', 'perf.mjs', 'realism.mjs', 'patterns.mjs', 'components.mjs', 'design.mjs', 'product.mjs', 'rounds.mjs']) await cp(join(source, 'tools', file), join(root, 'tools', file))
    await cp(join(source, 'templates'), join(root, 'templates'), { recursive: true })
    await writePinnedConfig(root)
    const run = (...args) => spawnSync(process.execPath, [join(root, 'tools', 'trial.mjs'), ...args], { cwd: root, encoding: 'utf8' })

    const planned = JSON.parse(run('plan', '--complexity', 'medium', '--stack', 'Next.js + Postgres, orm=drizzle').stdout)
    assert.deepEqual(planned.origin.stackPins, { frontend: 'nextjs', database: 'postgresql', orm: 'drizzle' })
    assert.deepEqual(planned.productOwnerChooses, ['backend', 'auth'])
    assert.equal(JSON.parse(run('plan', '--complexity', 'simple').stdout).stack.frontend.source, 'rotation')
    assert.match(run('plan', '--complexity', 'medium', '--stack', 'mystery').stderr, /layer=choice/)

    const spec = JSON.parse(await readFile(join(source, 'cases', 'expense-v1.json'), 'utf8'))
    spec.id = 'pinned'
    spec.origin = { ...spec.origin, stackRequest: 'nextjs postgres', stackPins: { frontend: 'nextjs', database: 'postgresql' } }
    spec.stack = {
      frontend: { choice: 'nextjs', source: 'user', rationale: 'Pinned.' },
      backend: { choice: 'nextjs-server', source: 'ai', rationale: 'Route handlers avoid a second server.' },
      database: { choice: 'sqlite', source: 'ai', rationale: 'Wrong: ignores the pin.' },
      auth: { choice: 'better-auth', source: 'ai', rationale: 'Sessions and roles.' }
    }
    await writeFile(join(root, 'cases', 'pinned.json'), JSON.stringify(spec))
    assert.match(run('start', '--case', 'pinned', '--mode', 'docs', '--agent', 'claude', '--model', 'm').stderr, /pinned database=postgresql/)
    spec.stack.database = { choice: 'postgresql', source: 'user', rationale: 'Pinned.' }
    await writeFile(join(root, 'cases', 'pinned.json'), JSON.stringify(spec))
    const started = run('start', '--case', 'pinned', '--mode', 'docs', '--agent', 'claude', '--model', 'm')
    assert.equal(started.status, 0, started.stderr)
    const id = started.stdout.trim()
    const app = join(root, 'apps', id)
    const prompt = await readFile(join(app, 'PROMPT.md'), 'utf8')
    assert.match(prompt, /frontend: \*\*nextjs\*\* \(pinned by the user — mandatory\)/)
    assert.match(prompt, /serve:e2e/)
    const rootPkg = JSON.parse(await readFile(join(app, 'package.json'), 'utf8'))
    assert.match(rootPkg.scripts.build, /scaffold nextjs/)
    assert.equal(rootPkg.dependencies, undefined)

    await mkdir(join(app, 'web'))
    await writeFile(join(app, 'web', 'package.json'), JSON.stringify({ dependencies: { next: '16.0.0', react: '19.0.0', '@c2n/components': '1.0.36', 'drizzle-orm': '1.0.0', zod: '4.0.0' } }))
    let detected = JSON.parse(run('stack', id).stdout)
    assert.equal(detected.layers.frontend.status, 'verified')
    assert.equal(detected.layers.database.status, 'missing')
    assert.ok(detected.additionalDependencies.npm.includes('zod') && detected.additionalDependencies.npm.includes('drizzle-orm'))
    await mkdir(join(app, 'api'))
    await writeFile(join(app, 'api', 'requirements.txt'), 'fastapi>=0.115\npsycopg[binary]==3.2\n')
    detected = JSON.parse(run('stack', id).stdout)
    assert.equal(detected.layers.database.status, 'verified')
    assert.match(detected.layers.database.evidence, /python:psycopg/)
    assert.ok(detected.additionalDependencies.python.includes('fastapi'))
    assert.deepEqual(detected.c2nManifests, [['web/package.json', '1.0.36']])

    await mkdir(join(app, 'web', 'src', 'routes', 'expenses'), { recursive: true })
    await writeFile(join(app, 'web', 'src', 'routes', 'expenses', '+page.svelte'), 'a\nb\nc\nd\ne\nf\ng\nh\n')
    await writeFile(join(app, 'web', 'src', 'routes', 'expenses', '+page.server.ts'), 'load\n')
    await writeFile(join(app, 'api', 'main.py'), 'app = FastAPI()\n')
    await writeFile(join(app, 'web', 'src', 'routes', 'expenses', 'grid.test.ts'), 't1\nt2\n')
    const size = JSON.parse(run('stack', id).stdout).codeSize
    assert.deepEqual([size.uiLines, size.backendLines, size.uiShare], [8, 2, 0.8])
    assert.ok(size.testLines > 29, 'workflow and perf harness files count as test code')
    const counts = JSON.parse(run('plan', '--complexity', 'medium').stdout).frontendTrialCounts
    assert.equal(counts.nextjs, 1)
  } finally { await rm(root, { recursive: true, force: true }) }
})

test('every case is a real app with server-side data and authentication', async () => {
  const root = await mkdtemp(join(tmpdir(), 'c2n-trial-test-'))
  try {
    await mkdir(join(root, 'tools'))
    await mkdir(join(root, 'cases'))
    for (const file of ['trial.mjs', 'stack.mjs', 'review.mjs', 'perf.mjs', 'realism.mjs', 'patterns.mjs', 'components.mjs', 'design.mjs', 'product.mjs', 'rounds.mjs']) await cp(join(source, 'tools', file), join(root, 'tools', file))
    await cp(join(source, 'templates'), join(root, 'templates'), { recursive: true })
    await writePinnedConfig(root)
    const run = (...args) => spawnSync(process.execPath, [join(root, 'tools', 'trial.mjs'), ...args], { cwd: root, encoding: 'utf8' })
    const base = JSON.parse(await readFile(join(source, 'cases', 'expense-v1.json'), 'utf8'))
    const attempt = async (change, pattern) => {
      const spec = structuredClone(base)
      spec.id = 'variant'
      change(spec)
      await writeFile(join(root, 'cases', 'variant.json'), JSON.stringify(spec))
      const result = run('start', '--case', 'variant', '--mode', 'docs', '--agent', 'claude', '--model', 'm')
      if (pattern) assert.match(result.stderr, pattern)
      return result
    }
    await attempt(spec => { spec.stack.auth.choice = 'none' }, /needs a auth; "none" is not allowed/)
    await attempt(spec => { spec.stack.backend.choice = 'none' }, /needs a backend/)
    await attempt(spec => { spec.stack.database.choice = 'localstorage' }, /client-side only/)
    await attempt(spec => { delete spec.auth }, /auth\.methods/)
    await attempt(spec => { spec.auth.methods = ['oauth'] }, /oauth needs a local identity-provider service/)
    await attempt(spec => { spec.auth.methods = ['email-password', 'magic-link']; spec.services = [] }, /magic-link needs a local email service/)
    await attempt(spec => { spec.requirements.find(r => r.id === 'R1').focus = 'backend' }, /75% of requirements must be UI-focused; this case has 67%/)
    await attempt(spec => { delete spec.requirements[0].focus }, /needs focus "ui" or "backend"/)
    await attempt(spec => { spec.ui.patterns = spec.ui.patterns.filter(p => p.pattern !== 'optimistic-undo') }, /needs UI pattern optimistic-undo/)
    await attempt(spec => { spec.ui.patterns = spec.ui.patterns.slice(0, 8) }, /at least 9 UI patterns/)
    await attempt(spec => { spec.ui.patterns.push({ pattern: 'carousel', requirementIds: ['R1'] }) }, /ui\.patterns entries need a pattern from/)
    await attempt(spec => { spec.services[0].local = 'sendgrid' }, /not a known local substitute/)
    await attempt(spec => { delete spec.services[0].runsWith }, /runsWith/)
    await attempt(spec => { spec.services[0].requirementIds = ['R99'] }, /requirementIds/)
    await attempt(spec => { spec.realApp = { ...spec.realApp, baseline: spec.realApp.baseline.slice(1) } }, /realApp differs/)
    const oidc = await attempt(spec => {
      spec.auth.methods = ['oidc-sso']
      spec.services.push({ kind: 'identity-provider', purpose: 'Company SSO.', local: 'keycloak', runsWith: 'docker-compose', requirementIds: ['R6'] })
    })
    assert.equal(oidc.status, 0, oidc.stderr)
    await rm(join(root, 'tools', 'trial-lock.json'))
    await attempt(spec => { spec.auth.seedAccounts = spec.auth.seedAccounts.filter(a => a.role !== 'reviewer') }, /login for role reviewer/)
    await attempt(spec => { spec.auth.seedAccounts[0].password = 'x' }, /Do not put passwords/)
    await attempt(spec => { for (const r of spec.requirements) r.areas = (r.areas ?? []).filter(a => a !== 'authorization') }, /areas \["authorization"\]/)
    const ok = await attempt(() => {})
    assert.equal(ok.status, 0, ok.stderr)
    const prompt = await readFile(join(root, 'apps', ok.stdout.trim(), 'PROMPT.md'), 'utf8')
    assert.match(prompt, /## Authentication and real-app expectations/)
    assert.match(prompt, /reviewer: reviewer@example.test/)
    assert.match(prompt, /auth: \*\*custom-session\*\*/)
    assert.match(prompt, /refused \(403\)/)
    assert.match(prompt, /email: .*Local: \*\*mailpit\*\* \(docker-compose\)\. Exercised by R8/)
    assert.match(prompt, /## Full stack, run locally/)
    assert.match(prompt, /versioned migrations/)
    assert.match(prompt, /## Use open-source libraries/)
    assert.match(prompt, /## User experience focus/)
    assert.match(prompt, /9 of 12 requirements are UI-focused/)
    assert.match(prompt, /\*\*command-palette\*\* \(R10\)/)
    assert.match(prompt, /about 80% of the effort on a complex, polished UI/)
    assert.match(prompt, /librariesConsidered/)
  } finally { await rm(root, { recursive: true, force: true }) }
})

test('the Product Owner review is complete, derived from results, bound to source and repeatable', async () => {
  const root = await mkdtemp(join(tmpdir(), 'c2n-trial-test-'))
  try {
    await mkdir(join(root, 'tools'))
    await mkdir(join(root, 'cases'))
    for (const file of ['trial.mjs', 'stack.mjs', 'review.mjs', 'perf.mjs', 'realism.mjs', 'patterns.mjs', 'components.mjs', 'design.mjs', 'product.mjs', 'rounds.mjs']) await cp(join(source, 'tools', file), join(root, 'tools', file))
    await cp(join(source, 'templates'), join(root, 'templates'), { recursive: true })
    await writePinnedConfig(root)
    await cp(join(source, 'cases', 'expense-v1.json'), join(root, 'cases', 'expense-v1.json'))
    const run = (...args) => spawnSync(process.execPath, [join(root, 'tools', 'trial.mjs'), ...args], { cwd: root, encoding: 'utf8' })
    const id = run('start', '--case', 'expense-v1', '--mode', 'docs', '--agent', 'claude', '--model', 'm').stdout.trim()
    const app = join(root, 'apps', id)
    const aiPath = join(app, 'ai.json')
    const finalCheck = async () => {
      const ai = JSON.parse(await readFile(aiPath, 'utf8'))
      ai.checks.final = { build: { exitCode: 0 }, test: { exitCode: 0 }, e2e: { exitCode: 0 }, sourceSha256: await sourceDigest(app) }
      await writeFile(aiPath, JSON.stringify(ai, null, 2))
    }

    assert.match(run('review', id).stderr, /No review\.json/)
    assert.equal(run('review-start', id).status, 0)
    await readFile(join(app, 'acceptance', 'tests', 'helpers.js'))
    const opened = JSON.parse(await readFile(join(app, 'review.json'), 'utf8'))
    assert.deepEqual(opened.scenarios.map(s => s.id), ['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8', 'S9', 'S10', 'S11', 'S12', 'S13', 'S14', 'E1', 'E2', 'E3', 'E4', 'E5', 'E6', 'E7', 'E8', 'E9', 'E10'])
    assert.deepEqual(opened.checks.map(c => c.id), ['clean-checkout', 'library-use', 'component-selection', 'component-coverage', 'centerpieces', 'experience-moments', 'ui-patterns', 'ux-heuristics', 'screens', 'visual-design', 'api-unauthenticated', 'api-forbidden', 'keyboard', 'mobile-375', 'accessibility', 'local-services', 'lived-in-data', 'system-pages', 'data-variance', 'edge-cases', 'performance'])
    assert.equal(opened.baseline.length, 9)
    assert.match(run('review-start', id).stderr, /review\.json is open/)
    assert.match(run('review', id).stderr, /Run check --phase final/)
    await finalCheck()
    assert.match(run('review', id).stderr, /result must be pass\|fail\|blocked/)

    await fillReview(app, { change: review => {
      review.checks.find(c => c.id === 'component-selection').evidence = ['review/evidence.txt']
    } })
    assert.match(run('review', id).stderr, /cite review\/component-selection.md/)
    await fillReview(app, { change: review => {
      review.checks = review.checks.filter(c => c.id !== 'component-selection')
    } })
    assert.match(run('review', id).stderr, /checks misses component-selection/)
    await writeFile(join(app, 'review.json'), JSON.stringify(opened))
    await fillReview(app, { change: review => { review.scenarios.find(s => s.id === 'S7').result = 'fail' } })
    let result = run('review', id)
    assert.match(result.stderr, /R7 passes but scenario S7 did not/)
    assert.match(result.stderr, /S7: a fail result needs notes/)
    assert.match(result.stderr, /verdict is accepted; the recorded results make it rejected/)
    await fillReview(app, { verdict: 'rejected', failedCriteria: ['S7: employee approve returned 200'], change: review => {
      Object.assign(review.scenarios.find(s => s.id === 'S7'), { result: 'fail', notes: 'Employee approve returned 200.' })
      Object.assign(review.requirements.find(r => r.id === 'R7'), { result: 'fail', notes: 'Server does not check the role.', evidence: ['review/missing.txt'] })
    } })
    assert.match(run('review', id).stderr, /Evidence file review\/missing\.txt does not exist/)
    await writeFile(join(app, 'review', 'missing.txt'), '403 expected, got 200\n')
    assert.equal(run('review', id).status, 0)
    let ai = JSON.parse(await readFile(aiPath, 'utf8'))
    assert.equal(ai.reviewer.verdict, 'rejected')
    assert.equal(ai.correctionCycles, 1)
    assert.equal(ai.requirements.find(r => r.id === 'R7').acceptance, 'fail')
    assert.match(run('review', id).stderr, /already recorded/)

    await mkdir(join(app, 'src'), { recursive: true })
    // A rerun may have frozen its configuration before the component audit existed.
    const configPath = join(app, 'benchmark.config.json')
    const frozen = JSON.parse(await readFile(configPath, 'utf8'))
    frozen.review.checks = frozen.review.checks.filter(c => c.id !== 'component-selection')
    await writeFile(configPath, JSON.stringify(frozen))
    await writeFile(join(app, 'src', 'fix.js'), 'export const fixed = true\n')
    assert.match(run('validate', id).stderr, /source changed after the Product Owner review/)
    await finalCheck()
    assert.equal(run('review-start', id).status, 0)
    await readFile(join(app, 'review', 'rounds', 'round-1.json'))
    const reopened = JSON.parse(await readFile(join(app, 'review.json'), 'utf8'))
    assert.equal(reopened.round, 2)
    assert.equal(reopened.checks.filter(c => c.id === 'component-selection').length, 1)
    // A criterion that fails only on a c2n defect does not reject the app, but
    // needs the tag, a reproduction and the developer's log of the same tag.
    const c2nDefect = { tag: 'c2-pagination', reproduction: 'Set totalItems=1500 after first render; Next stays disabled.' }
    const defectReview = extra => review => {
      Object.assign(review.scenarios.find(s => s.id === 'S7'), { result: 'c2n-defect', notes: 'Pager stuck on page 1.', c2nDefect: extra })
      Object.assign(review.requirements.find(r => r.id === 'R7'), { result: 'c2n-defect', notes: 'Only the pager defect.', c2nDefect: extra })
    }
    await fillReview(app, { change: defectReview({ tag: 'pagination' }) })
    assert.match(run('review', id).stderr, /S7: a c2n-defect result needs c2nDefect \{ tag, reproduction \}/)
    await fillReview(app, { change: defectReview(c2nDefect) })
    assert.match(run('review', id).stderr, /c2n defect c2-pagination is not logged in ai.json/)
    ai = JSON.parse(await readFile(aiPath, 'utf8'))
    ai.improvementProposals = [...(ai.improvementProposals ?? []), { priority: 'high', summary: 'c2-pagination ignores totalItems set after render', evidence: 'REPORT.md' }]
    await writeFile(aiPath, JSON.stringify(ai, null, 2))
    assert.equal(run('review', id).status, 0)
    ai = JSON.parse(await readFile(aiPath, 'utf8'))
    assert.deepEqual(ai.reviewRounds.map(r => [r.round, r.verdict]), [[1, 'rejected'], [2, 'accepted']])
    assert.deepEqual(ai.reviewer.c2nDefects.map(d => [d.criterion, d.tag]), [['S7', 'c2-pagination'], ['R7', 'c2-pagination']])
    assert.equal(ai.requirements.find(r => r.id === 'R7').acceptance, 'c2n-defect')

    // Round 3 re-reviews what changed: review-start reports the changed files and
    // what may be carried; a carried audit must match the previous round.
    await readFile(join(app, 'review', 'rounds', 'round-2-files.json'))
    await writeFile(join(app, 'src', 'fix.js'), 'export const fixed = 2\n')
    await finalCheck()
    const opened3 = run('review-start', id)
    assert.equal(opened3.status, 0, opened3.stderr)
    assert.match(opened3.stdout, /Since round 2 \(accepted\)/)
    assert.match(opened3.stdout, /1 changed, 0 added, 0 removed/)
    const scope = JSON.parse(await readFile(join(app, 'review', 'scope.json'), 'utf8'))
    assert.deepEqual(scope.files.changed, ['src/fix.js'])
    assert.ok(scope.carryable.length && !scope.carryable.includes('clean-checkout'))
    const carriedCheck = scope.carryable.find(item => !item.includes(' '))
    await fillReview(app, { change: review => {
      defectReview(c2nDefect)(review)
      Object.assign(review.checks.find(c => c.id === carriedCheck), { carriedFrom: 2 })
      Object.assign(review.scenarios.find(s => s.id === 'S1'), { carriedFrom: 2 })
      Object.assign(review.checks.find(c => c.id === 'clean-checkout'), { carriedFrom: 1 })
    } })
    const carried = run('review', id).stderr
    assert.match(carried, /S1: scenarios, requirements and clean-checkout are re-checked every round/)
    assert.match(carried, /clean-checkout: scenarios, requirements and clean-checkout are re-checked every round/)
    assert.doesNotMatch(carried, new RegExp(`${carriedCheck}: `))
    await fillReview(app, { change: review => {
      defectReview(c2nDefect)(review)
      delete review.scenarios.find(s => s.id === 'S1').carriedFrom
      delete review.checks.find(c => c.id === 'clean-checkout').carriedFrom
      Object.assign(review.checks.find(c => c.id === carriedCheck), { carriedFrom: 1 })
    } })
    assert.match(run('review', id).stderr, new RegExp(`${carriedCheck}: carriedFrom must name the previous round, 2`))
    await fillReview(app, { change: review => {
      defectReview(c2nDefect)(review)
      Object.assign(review.checks.find(c => c.id === carriedCheck), { carriedFrom: 2 })
    } })
    { const last = run("review", id); assert.equal(last.status, 0, last.stderr) }

    await mkdir(join(app, 'node_modules', 'x'), { recursive: true })
    await writeFile(join(app, '.env'), 'SECRET=1\n')
    await writeFile(join(app, '.env.example'), 'SECRET=\n')
    await writeFile(join(app, 'dev.db'), 'data')
    const copyTo = join(root, 'clean')
    assert.equal(run('review-copy', id, '--to', copyTo).stdout.trim(), copyTo)
    const copied = await readdir(copyTo, { recursive: true })
    for (const name of ['package.json', 'case.json', '.env.example', 'src/fix.js']) assert.ok(copied.includes(name), name)
    for (const name of ['node_modules', '.env', 'dev.db', 'review.json', 'review', 'acceptance', 'ai.json']) assert.ok(!copied.includes(name), name)
  } finally { await rm(root, { recursive: true, force: true }) }
})

test('performance budgets are declared, measured on the reviewed source and enforced', async () => {
  const root = await mkdtemp(join(tmpdir(), 'c2n-trial-test-'))
  try {
    await mkdir(join(root, 'tools'))
    await mkdir(join(root, 'cases'))
    for (const file of ['trial.mjs', 'stack.mjs', 'review.mjs', 'perf.mjs', 'realism.mjs', 'patterns.mjs', 'components.mjs', 'design.mjs', 'product.mjs', 'rounds.mjs']) await cp(join(source, 'tools', file), join(root, 'tools', file))
    await cp(join(source, 'templates'), join(root, 'templates'), { recursive: true })
    await writePinnedConfig(root)
    const run = (...args) => spawnSync(process.execPath, [join(root, 'tools', 'trial.mjs'), ...args], { cwd: root, encoding: 'utf8' })
    const base = JSON.parse(await readFile(join(source, 'cases', 'expense-v1.json'), 'utf8'))
    const attempt = async (change, pattern) => {
      const spec = structuredClone(base)
      spec.id = 'variant'
      change(spec)
      await writeFile(join(root, 'cases', 'variant.json'), JSON.stringify(spec))
      assert.match(run('start', '--case', 'variant', '--mode', 'docs', '--agent', 'claude', '--model', 'm').stderr, pattern)
    }
    await attempt(spec => { spec.performance.datasetRecords = 500 }, /at least 5000 records/)
    await attempt(spec => { spec.performance.interactions = spec.performance.interactions.filter(i => i.kind !== 'filter') }, /needs a filter performance interaction/)
    await attempt(spec => { spec.performance.interactions = spec.performance.interactions.slice(0, 3) }, /at least 7 performance interactions/)
    await attempt(spec => { spec.performance.interactions[1].budget = { completeP95Ms: 900 } }, /looser than the default 300/)
    await attempt(spec => { spec.performance.interactions[1].kind = 'teleport' }, /kind must be one of/)
    await attempt(spec => { spec.performance.interactions = spec.performance.interactions.filter(i => i.kind !== 'refresh') }, /needs a refresh performance interaction/)
    await attempt(spec => { spec.performance.interactions = spec.performance.interactions.filter(i => i.kind !== 'animation') }, /needs a animation performance interaction/)
    await attempt(spec => { spec.performance.interactions[8].budget = { probeDelayP95Ms: 80 } }, /probeDelayP95Ms=80 is looser than the default 50/)
    await attempt(spec => { spec.performance.interactions[1].budget = { shiftAfterDoneMax: 0.2 } }, /looser than the default 0.05/)
    await attempt(spec => { spec.performance.interactions[1].scenarioIds = ['S99'] }, /scenarioIds/)

    await cp(join(source, 'cases', 'expense-v1.json'), join(root, 'cases', 'expense-v1.json'))
    const id = run('start', '--case', 'expense-v1', '--mode', 'docs', '--agent', 'claude', '--model', 'm').stdout.trim()
    const app = join(root, 'apps', id)
    const prompt = await readFile(join(app, 'PROMPT.md'), 'utf8')
    assert.match(prompt, /## Performance: smooth with large data/)
    assert.match(prompt, /\| P2 \| filter \| .* \| S2, S4 \| inpP95Ms ≤ 200, maxFrameP95Ms ≤ 200, shiftAfterDoneMax ≤ 0.05, forcedLayoutP95Ms ≤ 50, completeP95Ms ≤ 300 \|/)
    assert.match(prompt, /\| P6 \| open \| .*completeP95Ms ≤ 100 \|/)
    assert.match(prompt, /\| P9 \| refresh \| .*maxFrameP95Ms ≤ 100, .*probeDelayP95Ms ≤ 50 \|/)
    assert.match(prompt, /\| P10 \| animation \| .*layoutAnimations ≤ 0 \|/)
    assert.match(prompt, /Never let data loading block the UI/)
    const pkg = JSON.parse(await readFile(join(app, 'package.json'), 'utf8'))
    assert.match(pkg.scripts['seed:perf'], /seed 5000 records/)
    for (const file of ['playwright.perf.config.js', 'perf/helpers.js', 'perf/example.perf.js', 'benchmark.config.json']) await readFile(join(app, file))

    // Fake measurement run: P1-P6 and P8 meet their budgets; P7 is slow, P9 blocks input while loading
    // and makes rows jump, P10 animates width.
    const smooth = { maxFrameP95Ms: 40, droppedPct: 0, shiftAfterDoneMax: 0, forcedLayoutP95Ms: 0 }
    const lines = [
      { type: 'load', id: 'P1', samples: 5, lcpP95Ms: 900, clsMax: 0.01, usableP95Ms: 1200 },
      ...['P2', 'P3'].map(id => ({ type: 'interaction', id, samples: 20, completeP50Ms: 80, completeP95Ms: 140, inpP95Ms: 40, ...smooth })),
      { type: 'interaction', id: 'P4', samples: 20, completeP50Ms: 60, completeP95Ms: 90, inpP95Ms: 30, ...smooth },
      { type: 'interaction', id: 'P5', samples: 20, completeP50Ms: 20, completeP95Ms: 35, inpP95Ms: 24, ...smooth },
      { type: 'interaction', id: 'P6', samples: 20, completeP50Ms: 40, completeP95Ms: 70, inpP95Ms: 32, ...smooth },
      { type: 'interaction', id: 'P7', samples: 20, completeP50Ms: 310, completeP95Ms: 480, inpP95Ms: 260, ...smooth },
      { type: 'during-load', id: 'P8', samples: 10, completeP95Ms: 600, inpP95Ms: 30, probeSamples: 40, probeDelayP95Ms: 30, ...smooth },
      { type: 'during-load', id: 'P9', samples: 10, completeP95Ms: 900, inpP95Ms: 30, probeSamples: 60, probeDelayP95Ms: 416, ...smooth, maxFrameP95Ms: 400, shiftAfterDoneMax: 0.12 },
      { type: 'animation', id: 'P10', samples: 5, frameP95Ms: 16.8, maxFrameP95Ms: 17, droppedPct: 0, layoutAnimations: 1, layoutAnimated: ['width'], animated: ['width'], detected: true }
    ].map(line => JSON.stringify({ ...line, project: 'desktop', cpuThrottle: 4, cpu: 'test cpu', viewport: { width: 1366, height: 768 } })).join('\n')
    await writeFile(join(app, 'fake-perf.mjs'), `import { writeFileSync } from 'node:fs'\nwriteFileSync(process.env.C2N_PERF_JSON, ${JSON.stringify(lines + '\n')})\nif (process.env.C2N_CPU_THROTTLE !== '4') process.exit(3)\n`)
    pkg.scripts['test:perf'] = 'node fake-perf.mjs'
    pkg.scripts['seed:perf'] = 'node seed.js --records 5000'
    await writeFile(join(app, 'package.json'), JSON.stringify(pkg))
    const measured = run('perf', id)
    assert.equal(measured.status, 0, measured.stderr)
    assert.match(measured.stdout, /PASS P2 filter/)
    assert.match(measured.stdout, /FAIL P7 bulk .*inpP95Ms 260 > 200; completeP95Ms 480 > 300/)
    assert.match(measured.stdout, /PASS P8 navigate/)
    assert.match(measured.stdout, /FAIL P9 refresh .*maxFrameP95Ms 400 > 100; shiftAfterDoneMax 0.12 > 0.05; .*probeDelayP95Ms 416 > 50/)
    assert.match(measured.stdout, /FAIL P10 animation .*layoutAnimations 1 > 0; animates layout properties: width/)
    assert.match(measured.stdout, /Performance budgets missed/)
    let ai = JSON.parse(await readFile(join(app, 'ai.json'), 'utf8'))
    assert.equal(ai.metrics.performance.exitCode, 0)
    assert.equal(ai.metrics.interactionP95Ms, 480)
    assert.equal(ai.metrics.performance.loadingInputDelayP95Ms, 416)
    assert.equal(ai.metrics.performance.worstFrameP95Ms, 400)
    assert.equal(ai.metrics.initialLoadP95Ms, 1200)
    assert.equal(ai.metrics.performance.allPassed, false)

    ai.checks.final = { build: { exitCode: 0 }, e2e: { exitCode: 0, scenarios: {} }, sourceSha256: 'older-source' }
    ai.reviewer = { verdict: 'accepted', evidence: 'review.json' }
    await writeFile(join(app, 'ai.json'), JSON.stringify(ai))
    const checked = run('validate', id).stderr
    assert.match(checked, /measured on different source than the last final check/)
    assert.match(checked, /must meet every performance budget not blocked by an accepted c2n defect: P7 inpP95Ms 260 > 200, completeP95Ms 480 > 300; P9 maxFrameP95Ms 400/)
    assert.match(run('finish', id, '--unfinished').stderr, /finish as unfinished only when every remaining error is a missed performance budget/)

    await writeFile(join(app, 'fake-perf.mjs'), `import { writeFileSync } from 'node:fs'\nwriteFileSync(process.env.C2N_PERF_JSON, ${JSON.stringify(lines.split('\n').slice(0, 6).join('\n') + '\n')})\n`)
    assert.equal(run('perf', id).status, 0)
    ai = JSON.parse(await readFile(join(app, 'ai.json'), 'utf8'))
    assert.equal(ai.metrics.performanceHistory.length, 1)
    assert.equal(ai.metrics.performanceHistory[0].samplesFile, 'evidence/perf.jsonl')
    assert.equal(ai.metrics.performance.samplesFile, 'evidence/perf-2.jsonl')
    assert.deepEqual(ai.metrics.performance.results.find(r => r.id === 'P7').problems, ['not measured on the desktop project'])
    assert.match(run('validate', id).stderr, /Performance interaction P7 was not measured/)
    await mkdir(join(app, 'review'), { recursive: true })
    await writeFile(join(app, 'review', 'perf.jsonl'), lines + '\n')
    const scored = run('perf-check', id, '--file', 'review/perf.jsonl')
    assert.match(scored.stdout, /FAIL P7 bulk/)
    const review = JSON.parse(await readFile(join(app, 'review', 'perf-results.json'), 'utf8'))
    assert.equal(review.results.length, 10)
    assert.equal(review.samplesFile, 'review/perf.jsonl')
  } finally { await rm(root, { recursive: true, force: true }) }
})

test('cases declare messy data and edge cases, and every edge case gets a workflow test', async () => {
  const root = await mkdtemp(join(tmpdir(), 'c2n-trial-test-'))
  try {
    await mkdir(join(root, 'tools'))
    await mkdir(join(root, 'cases'))
    for (const file of ['trial.mjs', 'stack.mjs', 'review.mjs', 'perf.mjs', 'realism.mjs', 'patterns.mjs', 'components.mjs', 'design.mjs', 'product.mjs', 'rounds.mjs']) await cp(join(source, 'tools', file), join(root, 'tools', file))
    await cp(join(source, 'templates'), join(root, 'templates'), { recursive: true })
    await writePinnedConfig(root)
    const run = (...args) => spawnSync(process.execPath, [join(root, 'tools', 'trial.mjs'), ...args], { cwd: root, encoding: 'utf8' })
    const base = JSON.parse(await readFile(join(source, 'cases', 'expense-v1.json'), 'utf8'))
    const attempt = async (name, change) => {
      const spec = structuredClone(base)
      spec.id = name
      change(spec)
      await writeFile(join(root, 'cases', `${name}.json`), JSON.stringify(spec))
      return run('validate-case', name)
    }
    assert.match((await attempt('no-traits', s => { delete s.data.traits })).stderr, /Case needs data.traits/)
    assert.match((await attempt('tidy-data', s => { s.data.traits = s.data.traits.filter(t => t.trait !== 'long-text') })).stderr, /needs data trait long-text/)
    assert.match((await attempt('few-traits', s => { s.data.traits = s.data.traits.slice(0, 3) })).stderr, /at least 7 data traits/)
    assert.match((await attempt('bad-trait', s => { s.data.traits[0].trait = 'pretty' })).stderr, /trait from: long-text/)
    assert.match((await attempt('no-where', s => { s.data.traits[0].where = ' ' })).stderr, /needs where/)
    assert.match((await attempt('no-edges', s => { delete s.edgeCases })).stderr, /Case needs edgeCases/)
    assert.match((await attempt('no-race', s => { s.edgeCases = s.edgeCases.filter(e => e.kind !== 'stale-response') })).stderr, /at least 9 edge cases|needs a stale-response edge case/)
    assert.match((await attempt('no-race-10', s => { s.edgeCases.find(e => e.kind === 'stale-response').kind = 'concurrent-edit' })).stderr, /needs a stale-response edge case/)
    assert.match((await attempt('bad-edge-id', s => { s.edgeCases[1].id = 'E1' })).stderr, /unique IDs E1/)
    assert.match((await attempt('bad-edge-req', s => { s.edgeCases[0].requirementIds = ['R99'] })).stderr, /E1 needs requirementIds/)
    assert.equal((await attempt('ok', () => {})).status, 0)

    await cp(join(source, 'cases', 'expense-v1.json'), join(root, 'cases', 'expense-v1.json'))
    const id = run('start', '--case', 'expense-v1', '--mode', 'docs', '--agent', 'claude', '--model', 'm').stdout.trim()
    const app = join(root, 'apps', id)
    const prompt = await readFile(join(app, 'PROMPT.md'), 'utf8')
    assert.match(prompt, /## Realistic data and edge cases/)
    assert.match(prompt, /\*\*long-text\*\* in this app: merchant names/)
    assert.match(prompt, /#### E1 — stale-response \(R2\)/)
    assert.match(prompt, /one Playwright test per acceptance scenario and per edge case/)
    const chaos = await readFile(join(app, 'e2e', 'chaos.js'), 'utf8')
    for (const name of ['outOfOrder', 'delayResponses', 'failResponses', 'holdResponses', 'countRequests', 'watchErrors', 'auditOverflow']) assert.match(chaos, new RegExp(`export (async )?(function|const) ${name}`))
    const planned = JSON.parse(run('plan', '--complexity', 'complex').stdout)
    assert.ok(planned.realism.level.requiredEdgeCases.includes('concurrent-edit'))
    const candidates = planned.components.patternCandidates
    assert.ok(candidates['bulk-actions'].includes('c2-action-bar'))
    assert.ok(!candidates['bulk-actions'].includes('c2-selection-toolbar'))
    assert.ok(candidates['selected-text'].includes('c2-selection-toolbar'))
    assert.match(prompt, /partition constrained resources/)
  } finally { await rm(root, { recursive: true, force: true }) }
})

test('repeated c2n compositions are detected and back new component proposals', async () => {
  const { componentProposalErrors, detectPatterns } = await import('./patterns.mjs')
  const app = await mkdtemp(join(tmpdir(), 'c2n-patterns-test-'))
  try {
    await mkdir(join(app, 'src', 'views'), { recursive: true })
    await mkdir(join(app, 'src', 'components'), { recursive: true })
    await mkdir(join(app, 'e2e'), { recursive: true })
    await mkdir(join(app, 'node_modules', '@c2n', 'components'), { recursive: true })
    await writeFile(join(app, 'node_modules', '@c2n', 'components', 'custom-elements.json'), JSON.stringify({ modules: [{ declarations: [{ tagName: 'c2-chip' }, { tagName: 'c2-select' }, { tagName: 'c2-search-field' }] }] }))
    const filterBar = label => `<div class="filters">\n  <c2-search-field label="${label}"></c2-search-field>\n  <c2-select label="Status"></c2-select>\n  <c2-chip-group><c2-chip>All</c2-chip></c2-chip-group>\n</div>`
    for (const view of ['expenses', 'reports', 'people']) await writeFile(join(app, 'src', 'views', `${view}.js`), `export const render = () => \`\n<h1>${view}</h1>\n${filterBar(view)}\n<c2-data-grid></c2-data-grid>\`\n`)
    await writeFile(join(app, 'src', 'components', 'EmptyState.jsx'), 'export default function EmptyState() { return <section><c2-icon name="inbox" /><c2-button>Clear filters</c2-button></section> }\n')
    for (const page of ['A', 'B']) await writeFile(join(app, 'src', `${page}.jsx`), `import EmptyState from './components/EmptyState'\nexport default () => <main><EmptyState /></main>\n`)
    await writeFile(join(app, 'e2e', 'copy.spec.js'), filterBar('test') + filterBar('test') + filterBar('test'))

    const found = await detectPatterns(app)
    const markup = found.candidates.find(c => c.kind === 'repeated-markup')
    assert.ok(markup, JSON.stringify(found, null, 2))
    assert.match(markup.signature, /^div\(c2-search-field,c2-select,c2-chip-group\(c2-chip\)\)$/)
    assert.deepEqual(markup.occurrences.map(o => o.file).sort(), ['src/views/expenses.js', 'src/views/people.js', 'src/views/reports.js'])
    assert.equal(markup.occurrences[0].line, 3)
    const wrapper = found.candidates.find(c => c.kind === 'wrapper-component')
    assert.equal(wrapper.signature, 'EmptyState wraps c2-button, c2-icon')
    assert.equal(wrapper.occurrences.length, 2)
    assert.ok(!found.candidates.some(c => c.signature.startsWith('c2-chip-group')), 'nested parts of a larger repeat are not reported separately')

    const ai = { repeatedPatterns: found, componentProposals: [] }
    assert.match((await componentProposalErrors(app, ai)).join('\n'), /repeats 2 c2n composition\(s\).*propose a new c2n component/)
    assert.deepEqual(await componentProposalErrors(app, { ...ai, componentProposalsNote: 'Each filter bar differs by domain; a shared component would need too many options.' }), [])
    const proposal = {
      name: 'c2-filter-bar', priority: 'P2', summary: 'A responsive filter bar that collapses into a drawer at 375px.',
      pattern: 'search field, status select and chip group above every grid', replaces: ['c2-search-field', 'c2-select', 'c2-chip-group'],
      whyNotComposition: 'Each view re-implements collapsing, clear-all and URL sync.',
      api: { properties: ['filters', 'collapsed'], events: ['c2-filter-change'], slots: ['default', 'actions'] },
      occurrences: markup.occurrences
    }
    assert.deepEqual(await componentProposalErrors(app, { ...ai, componentProposals: [proposal] }), [])
    const errors = (await componentProposalErrors(app, { ...ai, componentProposals: [{ ...proposal, name: 'c2-chip' }, { ...proposal, name: 'FilterBar' }, { ...proposal, api: {}, occurrences: [{ file: 'src/missing.js' }], whyNotComposition: '' }] })).join('\n')
    assert.match(errors, /c2-chip already exists in c2n; record changes to it in improvementProposals/)
    assert.match(errors, /FilterBar must be a c2- tag name/)
    assert.match(errors, /needs whyNotComposition/)
    assert.match(errors, /needs an api sketch/)
    assert.match(errors, /needs at least two occurrences/)
    assert.match(errors, /src\/missing.js does not exist/)
  } finally { await rm(app, { recursive: true, force: true }) }
})

test('cases are specified around the c2n catalog, rotate in untested components and apps must use them', async () => {
  const root = await mkdtemp(join(tmpdir(), 'c2n-trial-test-'))
  try {
    await mkdir(join(root, 'tools'))
    await mkdir(join(root, 'cases'))
    for (const file of ['trial.mjs', 'stack.mjs', 'review.mjs', 'perf.mjs', 'realism.mjs', 'patterns.mjs', 'components.mjs', 'design.mjs', 'product.mjs', 'rounds.mjs']) await cp(join(source, 'tools', file), join(root, 'tools', file))
    await cp(join(source, 'templates'), join(root, 'templates'), { recursive: true })
    await writePinnedConfig(root)
    const run = (...args) => spawnSync(process.execPath, [join(root, 'tools', 'trial.mjs'), ...args], { cwd: root, encoding: 'utf8' })
    const config = JSON.parse(await readFile(join(root, 'benchmark.config.json'), 'utf8'))
    const base = JSON.parse(await readFile(join(source, 'cases', 'expense-v1.json'), 'utf8'))
    const attempt = async (change, pattern) => {
      const spec = structuredClone(base)
      spec.id = 'components'
      change(spec)
      await writeFile(join(root, 'cases', 'components.json'), JSON.stringify(spec))
      const result = run('validate-case', 'components')
      if (pattern) assert.match(result.stderr, pattern)
      else assert.equal(result.status, 0, result.stderr)
    }
    await attempt(() => {})
    await attempt(spec => { delete spec.ui.components }, /Case needs ui\.components/)
    await attempt(spec => { spec.ui.components[0].tag = 'c2-not-a-component' }, /not in the c2n catalog/)
    await attempt(spec => { spec.ui.components[0].tag = 'c2-menu-item' }, /c2-menu-item is part of c2-menu/)
    await attempt(spec => { spec.ui.components = spec.ui.components.slice(0, 5) }, /A medium case declares \d+ (distinct|advanced) c2n components|A medium case declares \d+ advanced components; the level needs at least 10/)
    await attempt(spec => {
      spec.ui.components = spec.ui.components.filter(c => !['c2-table', 'c2-facet-list', 'c2-view-options'].includes(c.tag))
      spec.ui.surfaces.find(e => e.surface === 'activity-audit').components = ['c2-timeline', 'c2-relative-time', 'c2-avatar']
    }, /required families: data-grids/)
    // Feedback and polish components are required through experience moments.
    await attempt(spec => { delete spec.ui.experience }, /Case needs ui\.experience/)
    await attempt(spec => { spec.ui.experience = spec.ui.experience.filter(e => e.moment !== 'icon-labels') }, /needs ui\.experience moments: icon-labels/)
    await attempt(spec => { spec.ui.experience.find(e => e.moment === 'empty-state').components = ['c2-button'] }, /empty-state needs one of c2-status-panel/)
    await attempt(spec => { spec.ui.experience.push({ moment: 'sparkle', where: 'Everywhere.', components: ['c2-celebration'] }) }, /moment sparkle is unknown/)
    // Standard surfaces: frame, layout, settings, audit… with their required components.
    await attempt(spec => { delete spec.ui.surfaces }, /Case needs ui\.surfaces/)
    await attempt(spec => { spec.ui.surfaces = spec.ui.surfaces.filter(e => e.surface !== 'activity-audit') }, /needs ui\.surfaces: activity-audit/)
    await attempt(spec => { spec.ui.surfaces.find(e => e.surface === 'app-frame').components = ['c2-header', 'c2-side-nav', 'c2-page-header', 'c2-breadcrumb'] }, /app-frame must include c2-app-shell/)
    await attempt(spec => { spec.ui.surfaces.find(e => e.surface === 'app-frame').components = ['c2-app-shell', 'c2-header', 'c2-page-header', 'c2-breadcrumb'] }, /app-frame needs one of c2-side-nav/)
    await attempt(spec => { spec.ui.surfaces.find(e => e.surface === 'page-layout').components = ['c2-card'] }, /page-layout needs at least 4/)
    // Need texts must not name tags, or the first attempt no longer measures discovery.
    await attempt(spec => { spec.requirements[0].text += ' Use c2-money-input.' }, /requirement R1 names a c2n tag/)
    await attempt(spec => { spec.ui.surfaces[0].where = 'A c2-app-shell frame.' }, /ui\.surfaces app-frame where names a c2n tag/)
    // Focus components: the plan's full list, each declared with source "rotation".
    const focusWith = (spec, from, to) => { spec.origin.componentFocus = spec.origin.componentFocus.map(tag => tag === from ? to : tag) }
    await attempt(spec => { delete spec.origin.componentFocus }, /origin\.componentFocus must list the 6 focus/)
    await attempt(spec => focusWith(spec, 'c2-money-input', 'c2-gantt'), /Focus component c2-gantt is not one the plan rotates in/)
    await attempt(spec => focusWith(spec, 'c2-money-input', 'c2-tree'), /rotated in c2-tree; declare it/)
    await attempt(spec => { focusWith(spec, 'c2-money-input', 'c2-tree'); spec.ui.components.push({ tag: 'c2-tree', use: 'Category tree.', requirementIds: ['R2'], source: 'rotation' }) })
    await attempt(spec => { spec.origin.componentFocusSwaps = [{ from: 'c2-money-input', to: 'c2-pie-chart', rationale: 'No amounts.' }] }, /same family/)
    await attempt(spec => {
      spec.origin.componentFocusSwaps = [{ from: 'c2-money-input', to: 'c2-phone-input', rationale: 'Reviewers call employees about unclear amounts.' }]
      spec.ui.components.push({ tag: 'c2-phone-input', use: 'Contact number.', requirementIds: ['R1'], source: 'rotation' })
    })
    // Centerpieces: screens built around workspace components the plan rotates in.
    await attempt(spec => { delete spec.ui.screens.find(screen => screen.id === 'dashboard').centerpiece }, /needs 2 screen\(s\) built around a centerpiece component/)
    await attempt(spec => { spec.ui.screens[0].centerpiece = 'teleporter' }, /centerpiece teleporter is unknown/)
    await attempt(spec => { spec.origin.centerpieceFocus = ['flow', 'dashboard'] }, /rotated in centerpiece flow; build a screen around it/)
    await attempt(spec => { spec.requirements.find(r => r.id === 'R3').priority = 'should' }, /c2-comment-thread must serve at least one must requirement/)
    await attempt(spec => {
      spec.origin.centerpieceSwaps = [{ from: 'comment-thread', to: 'chat', rationale: 'Reviewers and employees talk in real time.' }]
      spec.ui.screens.find(screen => screen.id === 'expense-detail').centerpiece = 'chat'
    }, /built around chat; declare c2-chat-message-list/)
    await attempt(spec => {
      spec.origin.centerpieceSwaps = [{ from: 'comment-thread', to: 'chat', rationale: 'Reviewers and employees talk in real time.' }]
      spec.ui.screens.find(screen => screen.id === 'expense-detail').centerpiece = 'chat'
      for (const tag of ['c2-chat-message-list', 'c2-chat-input']) spec.ui.components.push({ tag, use: 'Review chat.', requirementIds: ['R3'] })
    })
    // Cases frozen before the rule stay valid for paired reruns.
    config.components.exemptCases.push('components')
    await writeFile(join(root, 'benchmark.config.json'), JSON.stringify(config))
    await attempt(spec => { delete spec.ui.components })

    // The plan rotates in the least-tested advanced components, never the excluded ones.
    const planned = JSON.parse(run('plan', '--complexity', 'complex').stdout).components
    assert.equal(planned.focus.length, 10)
    assert.equal(planned.libraryCoverage.catalogSize, Object.values(config.components.families).reduce((n, f) => n + f.tags.length, 0))
    for (const tag of planned.focus) assert.ok(!config.components.focusExclude.includes(tag))
    const eligible = Object.values(config.components.families).filter(f => f.tier === 'advanced' && f.tags.some(tag => !config.components.focusExclude.includes(tag))).length
    assert.equal(new Set(planned.focus.map(tag => Object.entries(config.components.families).find(([, f]) => f.tags.includes(tag))[0])).size, Math.min(10, eligible), 'one focus component per family before repeating a family')
    const usedApp = join(root, 'apps', 'earlier')
    await mkdir(join(usedApp, 'src'), { recursive: true })
    await writeFile(join(usedApp, 'case.json'), JSON.stringify({ ui: { components: [{ tag: planned.focus[0] }] } }))
    const next = JSON.parse(run('plan', '--complexity', 'complex').stdout).components
    assert.ok(!next.focus.includes(planned.focus[0]), 'a component an earlier trial declared rotates out')
    assert.equal(next.libraryCoverage.testedInEarlierTrials, 1)
    // Centerpieces rotate one per kind, and a used one gives way to the next of its kind.
    assert.deepEqual(planned.centerpieces.focus, ['flow', 'page-editor', 'week-planner'])
    for (const tag of planned.focus) assert.ok(!Object.values(config.components.centerpieces.items).some(item => item.tags.includes(tag)), 'centerpieces are not focus components')
    await writeFile(join(usedApp, 'case.json'), JSON.stringify({ ui: { components: [{ tag: planned.focus[0] }, { tag: 'c2-flow' }] } }))
    assert.deepEqual(JSON.parse(run('plan', '--complexity', 'complex').stdout).components.centerpieces.focus, ['page-editor', 'week-planner', 'chat'])

    // Usage comes from the UI source; parts credit their parent; declared components must be used.
    const { componentErrors, declaredComponents, scanComponents } = await import('./components.mjs')
    const spec = structuredClone(base)
    const app = await mkdtemp(join(tmpdir(), 'c2n-components-'))
    const real = JSON.parse(await readFile(join(source, 'benchmark.config.json'), 'utf8'))
    await mkdir(join(app, 'src'))
    const tags = declaredComponents(spec).map(c => c.tag)
    assert.ok(tags.includes('c2-save-bar') && tags.includes('c2-copy-button'), 'experience components count as declared')
    await writeFile(join(app, 'src', 'App.jsx'), `export default () => <>${tags.filter(t => !['c2-command', 'c2-pivot-table'].includes(t)).map(t => `<${t} />`).join('')}<c2-command-item /></>\n`)
    await writeFile(join(app, 'src', 'menu.js'), "document.createElement('c2-tree-item')\n")
    const usage = await scanComponents(app, real)
    assert.ok(usage.used.includes('c2-command') && usage.used.includes('c2-tree'), 'parts credit their parent, createElement counts')
    assert.equal(usage.catalogSize, 268)
    spec.ui.components.push({ tag: 'c2-pivot-table', use: 'Breakdown.', requirementIds: ['R4'] })
    let result = await componentErrors(app, spec, { componentFallbacks: [] }, real)
    assert.deepEqual(result.errors, ['Declared component c2-pivot-table (R4) is not used in the UI source; build it or record a componentFallbacks entry'])
    await writeFile(join(app, 'src', 'Drawer.jsx'), '<c2-copy-button />\n')
    const withoutSaveBar = (await readFile(join(app, 'src', 'App.jsx'), 'utf8')).replace('<c2-save-bar />', '')
    await writeFile(join(app, 'src', 'App.jsx'), withoutSaveBar)
    result = await componentErrors(app, spec, { componentFallbacks: [] }, real)
    assert.ok(result.errors.includes('Declared component c2-save-bar (experience unsaved-changes) is not used in the UI source; build it or record a componentFallbacks entry'))
    await writeFile(join(app, 'src', 'App.jsx'), `${withoutSaveBar}<c2-save-bar />\n`)
    await writeFile(join(app, 'REPORT.md'), 'Pivot table cannot pin a totals row.\n')
    result = await componentErrors(app, spec, { componentFallbacks: [{ tag: 'c2-pivot-table', reason: 'No pinned totals row.', alternative: 'c2-group-table with a summary row', evidence: 'REPORT.md' }] }, real)
    assert.deepEqual(result.errors, [])
    await writeFile(join(app, 'src', 'App.jsx'), '<c2-button />\n')
    await rm(join(app, 'src', 'menu.js'))
    await rm(join(app, 'src', 'Drawer.jsx'))
    // Native elements with a c2n equivalent need a reason; hidden inputs and semantic sections do not.
    await writeFile(join(app, 'src', 'Shell.jsx'), '<main><header><nav><a href="/">Home</a></nav></header><section><input type="hidden" name="csrf" /><ul><li>x</li></ul></section></main>\n')
    result = await componentErrors(app, spec, { componentFallbacks: [] }, real)
    assert.deepEqual(result.usage.native, { header: ['src/Shell.jsx'], nav: ['src/Shell.jsx'] })
    assert.ok(result.errors.some(e => /<nav> is used in src\/Shell\.jsx where c2n offers c2-side-nav/.test(e)))
    result = await componentErrors(app, spec, { componentFallbacks: [], nativeElements: [{ element: 'header', reason: 'Print layout.', files: ['src/Shell.jsx'] }, { element: 'nav', reason: 'Footer links.', files: [] }] }, real)
    assert.ok(!result.errors.some(e => /<header>/.test(e)))
    assert.ok(result.errors.includes('nativeElements nav does not list src/Shell.jsx'))
    await rm(join(app, 'src', 'Shell.jsx'))
    // Discovery: what the first attempt found unaided, by kind, and a reviewed cause for each miss.
    const { discoveryOf, discoveryReviewErrors } = await import('./components.mjs')
    const found = discoveryOf(spec, real, { used: ['c2-button', 'c2-table', 'c2-dashboard', 'c2-tooltip', 'c2-calendar-x'], native: { header: ['src/a.jsx'] } })
    assert.equal(found.found, 4)
    assert.equal(found.expected, declaredComponents(spec).length)
    assert.deepEqual(found.byKind.centerpiece, { expected: 2, found: 1 })
    assert.equal(found.byKind.experience.found, 1)
    assert.deepEqual(found.missed.find(m => m.tag === 'c2-comment-thread'), { tag: 'c2-comment-thread', kind: 'centerpiece', need: found.missed.find(m => m.tag === 'c2-comment-thread').need })
    assert.match(found.missed.find(m => m.tag === 'c2-save-bar').need, /^settings: /)
    assert.match(found.missed.find(m => m.tag === 'c2-copy-button').need, /^copy-value: /)
    assert.deepEqual(found.native, { header: ['src/a.jsx'] })
    const reviewed = { discovery: { missed: [{ tag: 'c2-sheet', kind: 'surface' }, { tag: 'c2-tooltip', kind: 'experience' }] }, discoveryReview: [{ tag: 'c2-sheet', cause: 'not-found', searched: 'README for drawer', evidence: 'REPORT.md' }, { tag: 'c2-tooltip', cause: 'guessed' }] }
    assert.deepEqual(discoveryReviewErrors(reviewed), ['discoveryReview c2-tooltip cause must be one of not-searched, not-found, found-rejected, found-misused', 'discoveryReview c2-tooltip needs searched (what was looked up, where, with which tool) and evidence'])
    assert.match(discoveryReviewErrors({ discovery: { missed: [{ tag: 'c2-flow', kind: 'centerpiece' }] } })[0], /Discovery missed c2-flow \(centerpiece\)/)
    result = await componentErrors(app, spec, { componentFallbacks: [] }, real)
    assert.ok(result.errors.some(e => /The app uses 1 distinct c2n components; the level needs at least 30/.test(e)))
    await rm(app, { recursive: true, force: true })
  } finally { await rm(root, { recursive: true, force: true }) }
})

test('each round runs the full checks once and keeps to its time box', () => {
  const at = minutes => new Date(Date.UTC(2026, 0, 1, 10, minutes)).toISOString()
  const ai = {
    revealedAt: at(0),
    reviewer: null,
    checks: { finalHistory: [{ at: at(10) }, { at: at(20) }], final: { at: at(30) } },
    metrics: { performanceHistory: [{ at: at(25) }], performance: { at: at(35) } }
  }
  const pace = roundPace(ai, {}, new Date(at(40)))
  assert.equal(pace.checks, 3)
  assert.equal(pace.perfRuns, 2)
  assert.match(pace.warnings.join('\n'), /3 full final checks this round \(target 2\)/)
  assert.match(pace.warnings.join('\n'), /2 full perf runs this round \(target 1\); iterate with trial.mjs perf ID --only/)
  assert.doesNotMatch(pace.warnings.join('\n'), /time box/)
  // A stamped review starts a new round; the time box comes from the config.
  const next = roundPace({ ...ai, reviewer: { reviewedAt: at(32) } }, { rounds: { timeboxMinutes: 5 } }, new Date(at(40)))
  assert.deepEqual([next.checks, next.perfRuns], [0, 1])
  assert.match(next.warnings.join('\n'), /this round has run 8 min \(time box 5\)/)
})
