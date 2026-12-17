#!/usr/bin/env node
import { createHash, randomBytes } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { cp, mkdir, open, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises'
import { basename, dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { roundPace } from './rounds.mjs'
import { journeys, reviewCopy, reviewErrors, reviewRecord, reviewScope, reviewStart, sourceDigest, sourceFiles } from './review.mjs'
import { renderRealism, validateRealism } from './realism.mjs'
import { componentProposalErrors, detectPatterns } from './patterns.mjs'
import { componentErrors, componentRulesApply, discoveryOf, discoveryReviewErrors, planComponents, renderComponents, scanComponents, validateComponents } from './components.mjs'
import { evaluatePerformance, performanceRequired, renderPerformance, validatePerformance } from './perf.mjs'
import { detectStack, plan, renderStack, stackErrors, validateStack } from './stack.mjs'
import { renderProduct, validateProduct } from './product.mjs'
import { designApplies, detectDesign, renderDesign, renderDesignFile, renderScreens, screenshotErrors, validateDesign, validateScreens } from './design.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const apps = join(root, 'apps')
const lockPath = join(root, 'tools', 'trial-lock.json')
const idPattern = /^[a-z0-9][a-z0-9-]*$/

const json = async path => JSON.parse(await readFile(path, 'utf8'))
const save = async (path, value) => writeFile(path, `${JSON.stringify(value, null, 2)}\n`)
const hash = value => createHash('sha256').update(value).digest('hex')
const fail = message => { throw new Error(message) }
const assertId = id => idPattern.test(id ?? '') || fail(`Invalid ID: ${id}`)

// Options that take no value.
const flags = new Set(['--quick'])
function argsOf(argv) {
  const options = {}
  for (let i = 0; i < argv.length; i++) {
    const key = argv[i]
    if (flags.has(key)) { options[key.slice(2)] = true; continue }
    if (!key.startsWith('--') || !argv[i + 1] || argv[i + 1].startsWith('--')) fail(`Expected value after ${key}`)
    options[key.slice(2)] = argv[++i]
  }
  return options
}

const browserKinds = ['workflow', 'browser', 'accessibility']

// Reads Playwright's JSON report and maps each acceptance scenario and edge case
// to the workflow tests whose title path names it (for example "S3 reviewer rejects").
async function scenarioCoverage(file, spec) {
  let report
  try { report = JSON.parse(await readFile(file, 'utf8')) } catch { return null }
  const tests = []
  const walk = (suite, path) => {
    const here = suite.title ? [...path, suite.title] : path
    for (const item of suite.specs ?? []) tests.push({ title: [...here, item.title].join(' › '), ok: item.ok !== false && (item.tests ?? []).every(t => t.status !== 'unexpected'), runs: (item.tests ?? []).length })
    for (const child of suite.suites ?? []) walk(child, here)
  }
  for (const suite of report.suites ?? []) walk(suite, [])
  const coverage = {}
  for (const scenario of journeys(spec)) {
    const pattern = new RegExp(`(^|[^A-Za-z0-9])${scenario.id}([^0-9]|$)`)
    const matching = tests.filter(t => pattern.test(t.title))
    coverage[scenario.id] = { tests: matching.length, passed: matching.length > 0 && matching.every(t => t.ok) }
  }
  return { totalTests: tests.length, scenarios: coverage }
}

function validateCase(caseData, config) {
  const rubric = config?.complexity
  assertId(caseData.id)
  if (caseData.schemaVersion !== 1 || !['simple', 'medium', 'complex'].includes(caseData.complexity)) fail('Case schemaVersion or complexity is invalid')
  if (!Array.isArray(caseData.requirements) || caseData.requirements.length === 0) fail('Case needs requirements')
  const ids = new Set()
  for (const requirement of caseData.requirements) {
    if (!/^R[1-9][0-9]*$/.test(requirement.id) || !requirement.text?.trim() || ids.has(requirement.id)) fail('Case requirement IDs and text must be unique and valid')
    ids.add(requirement.id)
  }
  if (!caseData.origin?.request?.trim() || !caseData.title?.trim() || !caseData.problem?.trim()) fail('Case needs its original request, title and problem')
  if (!caseData.architecture?.rationale?.trim()) fail('Case needs architecture.rationale')
  for (const requirement of caseData.requirements) if (requirement.areas !== undefined && (!Array.isArray(requirement.areas) || requirement.areas.some(area => typeof area !== 'string' || !area.trim()))) fail(`Requirement ${requirement.id} areas must be a list of names`)
  if (config?.realApp && (!caseData.realApp?.rule?.trim() || !caseData.realApp?.baseline?.length)) fail('Case needs realApp (rule and baseline); copy it from trial.mjs plan')
  validateServices(caseData, config)
  validateAuth(caseData, config)
  validateUi(caseData, config)
  validateScreens(caseData, config)
  validateDesign(caseData, config)
  validateComponents(caseData, config)
  validatePerformance(caseData, config)
  validateRealism(caseData, config)
  validateStack(caseData, config)
  if (!caseData.users?.roles?.length || !Number.isInteger(caseData.users.expectedUsers) || !Number.isInteger(caseData.users.concurrentUsers)) fail('Case needs user roles and scale')
  if (!Number.isInteger(caseData.data?.seedRecords) || !Array.isArray(caseData.constraints) || !caseData.constraints.some(item => item.includes('@c2n/components'))) fail('Case needs data scale and c2n constraint')
  if (!Array.isArray(caseData.testScenarios) || !caseData.testScenarios.length) fail('Case needs acceptance scenarios')
  const covered = new Set()
  for (const scenario of caseData.testScenarios) {
    if (!scenario.id?.trim() || !scenario.steps?.length || !scenario.expected?.trim() || !scenario.requirementIds?.length) fail('Acceptance scenarios need IDs, steps, expected outcomes and requirements')
    for (const id of scenario.requirementIds) {
      if (!ids.has(id)) fail(`Scenario references unknown requirement ${id}`)
      covered.add(id)
    }
  }
  if ([...ids].some(id => !covered.has(id))) fail('Every requirement needs an acceptance scenario')
  validateProduct(caseData, config)
  const level = rubric?.[caseData.complexity]
  if (level) {
    const must = caseData.requirements.filter(r => r.priority === 'must').length
    const [min, max] = level.requirements
    if (caseData.requirements.length < min || caseData.requirements.length > max) fail(`A ${caseData.complexity} case needs ${min}-${max} requirements; it has ${caseData.requirements.length}`)
    if (must < level.minMustRequirements) fail(`A ${caseData.complexity} case needs at least ${level.minMustRequirements} must requirements`)
    if (caseData.users.roles.length < level.minRoles) fail(`A ${caseData.complexity} case needs at least ${level.minRoles} user role(s)`)
    if (caseData.data.seedRecords < level.minSeedRecords) fail(`A ${caseData.complexity} case needs at least ${level.minSeedRecords} seed records`)
    for (const area of level.requiredAreas ?? []) if (!caseData.requirements.some(r => r.areas?.includes(area))) fail(`A ${caseData.complexity} case needs a requirement with areas ["${area}"]`)
    const kinds = caseData.acceptance?.testKinds ?? []
    for (const kind of level.testKinds) if (!kinds.includes(kind)) fail(`A ${caseData.complexity} case must list test kind "${kind}" in acceptance.testKinds`)
  }
}

function validateAuth(caseData, config) {
  const auth = caseData.auth
  const settings = config?.auth
  if (!settings) return
  if (!auth?.methods?.length || auth.methods.some(method => !settings.methods.includes(method))) fail(`Case needs auth.methods from: ${settings.methods.join(', ')}`)
  const kinds = new Set((caseData.services ?? []).map(service => service.kind))
  for (const method of auth.methods) {
    const needed = settings.needsService?.[method]
    if (needed && !kinds.has(needed)) fail(`auth method ${method} needs a local ${needed} service in services; ${settings.note}`)
  }
  for (const [area, needed] of Object.entries(settings.areaNeedsService ?? {})) {
    if (caseData.requirements.some(r => r.areas?.includes(area)) && !kinds.has(needed)) fail(`Requirements in area ${area} need a local ${needed} service in services`)
  }
  if (!auth.session?.trim()) fail('Case needs auth.session (for example "httpOnly cookie session, 8h idle expiry")')
  if (!Array.isArray(auth.seedAccounts) || !auth.seedAccounts.length) fail('Case needs auth.seedAccounts with one test account per role')
  for (const role of caseData.users.roles) if (!auth.seedAccounts.some(account => account.role === role && account.login?.trim())) fail(`auth.seedAccounts needs a login for role ${role}`)
  if (auth.seedAccounts.some(account => 'password' in account)) fail('Do not put passwords in the case; the app documents its dev seed passwords')
}

function validateUi(caseData, config) {
  const settings = config?.ui
  if (!settings) return
  for (const r of caseData.requirements) if (!['ui', 'backend'].includes(r.focus)) fail(`Requirement ${r.id} needs focus "ui" or "backend" (where most of its effort goes)`)
  const share = caseData.requirements.filter(r => r.focus === 'ui').length / caseData.requirements.length
  if (share < settings.minUiRequirementShare) fail(`At least ${Math.round(settings.minUiRequirementShare * 100)}% of requirements must be UI-focused; this case has ${Math.round(share * 100)}%`)
  const ui = caseData.ui ?? fail('Case needs ui.screens and ui.patterns')
  if (!Array.isArray(ui.screens) || !ui.screens.length || ui.screens.some(screen => !screen.id?.trim() || !screen.purpose?.trim())) fail('ui.screens needs entries with id and purpose')
  if (!Array.isArray(ui.patterns) || ui.patterns.some(p => !settings.patterns[p.pattern])) fail(`ui.patterns entries need a pattern from: ${Object.keys(settings.patterns).join(', ')}`)
  const ids = new Set(caseData.requirements.map(r => r.id))
  for (const p of ui.patterns) if (!p.requirementIds?.length || p.requirementIds.some(id => !ids.has(id))) fail(`UI pattern ${p.pattern} needs requirementIds naming existing requirements`)
  const declared = new Set(ui.patterns.map(p => p.pattern))
  if (declared.size !== ui.patterns.length) fail('Each UI pattern appears once in ui.patterns')
  const level = config.complexity?.[caseData.complexity]
  if (level) {
    if (declared.size < (level.minUiPatterns ?? 0)) fail(`A ${caseData.complexity} case needs at least ${level.minUiPatterns} UI patterns; it has ${declared.size}`)
    for (const pattern of level.requiredUiPatterns ?? []) if (!declared.has(pattern)) fail(`A ${caseData.complexity} case needs UI pattern ${pattern}`)
  }
}

function validateServices(caseData, config) {
  const settings = config?.services
  if (!settings) return
  const services = caseData.services ?? fail('Case needs a services list (empty when the product needs no supporting service)')
  if (!Array.isArray(services)) fail('services must be a list')
  const ids = new Set(caseData.requirements.map(r => r.id))
  for (const service of services) {
    const label = service?.kind ?? 'service'
    if (!settings.kinds[service?.kind]) fail(`Service kind must be one of: ${Object.keys(settings.kinds).join(', ')}`)
    if (!service.local?.trim() || !settings.runsWith.includes(service.runsWith) || !service.purpose?.trim()) fail(`Service ${label} needs purpose, local (a substitute that runs on this machine) and runsWith (${settings.runsWith.join('|')})`)
    if (!settings.kinds[service.kind].includes(service.local) && !service.rationale?.trim()) fail(`Service ${label} uses ${service.local}, which is not a known local substitute (${settings.kinds[service.kind].join(', ')}); add a rationale`)
    if (!service.requirementIds?.length || service.requirementIds.some(id => !ids.has(id))) fail(`Service ${label} needs requirementIds naming the requirements that exercise it`)
  }
  const minimum = config.complexity?.[caseData.complexity]?.minServices ?? 0
  if (services.length < minimum) fail(`A ${caseData.complexity} case needs at least ${minimum} supporting service(s), such as email, object storage, a queue or search`)
}

const loadConfig = () => json(join(root, 'benchmark.config.json'))
// Each trial keeps the config it started with, so later catalog or budget changes never alter it.
const trialConfig = app => json(join(app, 'benchmark.config.json')).catch(loadConfig)
const needsBrowser = spec => (spec.acceptance?.testKinds ?? []).some(kind => browserKinds.includes(kind))

function renderServices(caseData) {
  const list = (caseData.services ?? []).map(s => `- ${s.kind}: ${s.purpose} Local: **${s.local}** (${s.runsWith}). Exercised by ${s.requirementIds.join(', ')}.${s.rationale ? ` ${s.rationale}` : ''}`).join('\n') || '- None beyond the stack layers above.'
  return `## Supporting services\n\n${list}\n\n`
}

function renderUi(caseData, patterns) {
  if (!caseData.ui) return ''
  const screens = caseData.ui.screens.map(screen => `- **${screen.id}**: ${screen.purpose}`).join('\n')
  const list = caseData.ui.patterns.map(p => `- **${p.pattern}**${p.notes ? ` — ${p.notes}` : ''} (${p.requirementIds.join(', ')})`).join('\n')
  const share = caseData.requirements.filter(r => r.focus === 'ui').length
  return `## User experience focus\n\nThis benchmark is about complex UI and user experience: ${share} of ${caseData.requirements.length} requirements are UI-focused. Build every screen and pattern below with c2n components wherever c2n offers them, and make each one complete: keyboard and touch operation, focus management, loading, empty and error states, responsive layout down to 375px, and clear feedback for every action.\n\nScreens:\n${screens}\n\nUI patterns:\n${list}\n\n`
}

const realAppBaseline = config => `## Full stack, run locally\n\n${config.realApp.rule}${config.realApp.effort ? `\n\n${config.realApp.effort}` : ''}\n\nEvery app includes this production baseline:\n${config.realApp.baseline.map(item => `- ${item}`).join('\n')}\n\n${config.realApp.libraryPolicy ? `## Use open-source libraries\n\n${config.realApp.libraryPolicy}\n\n- Use c2n components for UI. When c2n lacks something, record the gap, then prefer an open-source library that works with web components over writing your own.\n- Choose maintained libraries with an OSI-approved license, recent releases and wide use; check the package before adding it.\n- For every custom implementation of common infrastructure, add \`{ concern, reason, files, librariesConsidered }\` to ai.json.customImplementations. \`trial.mjs validate\` fails when a required concern has neither a library, a framework feature nor such an entry.\n\n` : ''}`

function renderAuth(caseData) {
  const auth = caseData.auth
  if (!auth) return ''
  const accounts = auth.seedAccounts.map(account => `- ${account.role}: ${account.login}`).join('\n')
  return `## Authentication and real-app expectations\n\nThis is a real application, not a UI mock: a server, a server-side database and server-enforced authentication.\n\nSign-in methods: ${auth.methods.join(', ')}. Session: ${auth.session}.${auth.notes ? ` ${auth.notes}` : ''}\n\nSeed accounts (document their development passwords in README.md, read real secrets from environment variables, never commit production secrets):\n${accounts}\n\n- Hash passwords with a current algorithm (argon2id, scrypt or bcrypt) and protect session cookies (httpOnly, SameSite, Secure outside localhost) and state-changing requests against CSRF.\n- Enforce authentication and every role rule on the server; hiding a control in the UI is not enough.\n- Integration tests must call the API directly and prove that an anonymous request is refused (401 or redirect to sign-in) and that a signed-in user without the role is refused (403).\n- Browser tests sign in through the real sign-in UI built with c2n components.\n- Validate input on the server as well as the client, and show loading, empty and error states.\n`
}

function renderPrompt(caseData, config) {
  const bullets = values => values.map(value => `- ${value}`).join('\n')
  const requirements = caseData.requirements.map(r => `- ${r.id} (${r.priority}${r.focus ? `, ${r.focus}` : ''}): ${r.text}`).join('\n')
  const scenarios = caseData.testScenarios.map(s => `### ${s.id} — ${s.requirementIds.join(', ')}\n${s.steps.map((step, index) => `${index + 1}. ${step}`).join('\n')}\nExpected: ${s.expected}`).join('\n\n')
  return `# Frozen developer prompt: ${caseData.title}\n\nOriginal request: ${caseData.origin.request}\n\nBuild an independent ${caseData.complexity} application that uses @c2n/components. Keep this product specification fixed for the trial. Explain architecture decisions in the report.\n\n## Product\n\nDomain: ${caseData.domain}\n\n${caseData.problem}\n\n## Architecture\n\n${caseData.architecture.rationale}\n\n${renderUi(caseData)}${renderDesign(caseData, config)}${renderComponents(caseData, config)}${renderStack(caseData)}\n${renderServices(caseData)}${renderAuth(caseData)}\n${caseData.realApp ? realAppBaseline({ realApp: caseData.realApp }) : ''}## Users and scale\n\nRoles: ${caseData.users.roles.join(', ')}. Expected users: ${caseData.users.expectedUsers}. Concurrent users: ${caseData.users.concurrentUsers}. Seed records: ${caseData.data.seedRecords}. Expected growth per month: ${caseData.data.growthRecordsPerMonth ?? 'unspecified'}.\n\n## Constraints\n\n${bullets(caseData.constraints)}\n\n## Requirements\n\n${requirements}\n\n## Acceptance scenarios\n\n${scenarios}\n\n${renderProduct(caseData, config)}${renderRealism(caseData, config)}${renderPerformance(caseData, config)}## Testing: workflows, not unit tests\n\nThis is a benchmark app, so put test effort into user workflows. Write one Playwright test per acceptance scenario${caseData.edgeCases?.length ? ' and per edge case' : ''} above, titled with its ID (for example \`S3 reviewer rejects with a reason\`), that follows the scenario steps through the real UI against the real backend and database, and checks the expected outcome. Use the \`request\` fixture inside those tests for API-level checks such as 401 and 403 responses, and axe for accessibility. Every test runs on desktop and at 375px. Do not write unit tests for components, routes or routine code; add one only for intricate pure logic where a workflow test cannot pin the cause, and keep it small. Run workflow tests against the seeded data, with its long, empty, unicode and extreme values, not against tidy fixtures. The runner reads the Playwright JSON report and fails validation when a scenario${caseData.edgeCases?.length ? ' or edge case' : ''} has no workflow test.\n\nTest kinds: ${(caseData.acceptance?.testKinds ?? []).join(', ')}. ${caseData.acceptance?.notes ?? ''}\n\nRun and record first-attempt and final checks separately. Report unmet criteria and evidence honestly.\n`
}

async function writeStarter(app, trialId, caseData, c2nVersion, config) {
  const vanilla = caseData.stack.frontend.choice === 'vanilla'
  const todo = what => `node -e "console.error('c2n-benchmark: ${what}'); process.exit(1)"`
  const scripts = vanilla
    ? { dev: 'vite --host 0.0.0.0', build: 'vite build', preview: 'vite preview --port 4173 --strictPort' }
    : { dev: todo('start every service and the app with one command'), build: todo(`scaffold ${caseData.stack.frontend.choice} and wire the build script`) }
  scripts.seed = todo('add an idempotent seed script for the case seed accounts and records, including every data trait in case.json')
  const devDependencies = vanilla ? { vite: '^7.3.0' } : {}
  if (performanceRequired(caseData, config)) {
    scripts['seed:perf'] = todo(`seed ${caseData.performance.datasetRecords} records for performance measurements`)
    scripts['test:perf'] = 'playwright test -c playwright.perf.config.js'
    await mkdir(join(app, 'perf'), { recursive: true })
    await cp(join(root, 'templates', 'starter', 'playwright.perf.config.js'), join(app, 'playwright.perf.config.js'))
    await cp(join(root, 'templates', 'perf', 'perf-helpers.js'), join(app, 'perf', 'helpers.js'))
    await cp(join(root, 'templates', 'perf', 'example.perf.js'), join(app, 'perf', 'example.perf.js'))
  }
  if (needsBrowser(caseData)) {
    scripts['test:e2e'] = 'playwright test'
    scripts['serve:e2e'] = vanilla ? 'npm run build && vite preview --port 4173 --strictPort --host 127.0.0.1' : todo('serve the whole app at http://127.0.0.1:4173')
    devDependencies['@playwright/test'] = config.playwrightVersion ?? '1.63.0'
    devDependencies['@axe-core/playwright'] = config.axeVersion ?? '4.14.1'
    await mkdir(join(app, 'e2e'), { recursive: true })
    await cp(join(root, 'templates', 'starter', 'playwright.config.js'), join(app, 'playwright.config.js'))
    await cp(join(root, 'templates', 'starter', 'smoke.spec.js'), join(app, 'e2e', 'smoke.spec.js'))
    await cp(join(root, 'templates', 'starter', 'chaos.js'), join(app, 'e2e', 'chaos.js'))
    if (designApplies(caseData, config)) for (const file of ['screens.js', 'screens.spec.js']) await cp(join(root, 'templates', 'starter', file), join(app, 'e2e', file))
  }
  await save(join(app, 'package.json'), {
    name: `c2n-trial-${trialId}`, private: true, version: '0.1.0', type: 'module',
    scripts, ...(vanilla ? { dependencies: { '@c2n/components': c2nVersion } } : {}), devDependencies
  })
  const readme = `# ${caseData.title}\n\nTrial: \`${trialId}\`\n\n## Run\n\n\`\`\`bash\nnpm install\nnpm run build\nnpm test\n\`\`\`\n\nReplace this starter README with architecture, data setup and test instructions.\n`
  if (!vanilla) {
    await writeFile(join(app, 'README.md'), readme)
    await cp(join(root, 'templates', 'REPORT.md'), join(app, 'REPORT.md'))
    return
  }
  await mkdir(join(app, 'src'), { recursive: true })
  await writeFile(join(app, 'index.html'), '<!doctype html>\n<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>c2n benchmark</title></head><body><main id="app"></main><script type="module" src="/src/main.js"></script></body></html>\n')
  await writeFile(join(app, 'src', 'main.js'), "import '@c2n/components/theme.css'\nimport '@c2n/components/button'\nimport './style.css'\n\ndocument.querySelector('#app').innerHTML = '<h1>c2n app starter</h1><c2-button>Ready</c2-button>'\n")
  await writeFile(join(app, 'src', 'style.css'), 'body { margin: 0; min-height: 100vh; font-family: system-ui, sans-serif; }\nmain { padding: 2rem; }\n')
  await writeFile(join(app, 'README.md'), readme)
  await cp(join(root, 'templates', 'REPORT.md'), join(app, 'REPORT.md'))
}

function resolveC2nVersion(requested) {
  const exact = /^\d+\.\d+\.\d+$/
  if (requested !== 'latest') {
    if (typeof requested !== 'string' || !exact.test(requested)) fail('c2n version must be latest or an exact version such as 1.0.36')
    return requested
  }

  const result = spawnSync('npm', ['view', '@c2n/components@latest', 'version', '--prefer-online', '--fetch-retries=1'], {
    encoding: 'utf8', timeout: 30000
  })
  const version = result.stdout?.trim()
  if (result.status !== 0 || !exact.test(version)) {
    const reason = result.error?.message || result.stderr?.trim() || 'npm did not return an exact version'
    fail(`Cannot resolve @c2n/components@latest. Check npm registry access or pass --c2n-version X.Y.Z. ${reason}`)
  }
  return version
}

async function start(options) {
  const { agent, case: caseId, mode, model } = options
  assertId(caseId)
  if (!['codex', 'claude'].includes(agent) || !['docs', 'assisted'].includes(mode) || !model?.trim()) fail('start requires --case, --mode docs|assisted, --agent codex|claude and --model')
  const casePath = join(root, 'cases', `${caseId}.json`)
  const caseText = await readFile(casePath, 'utf8')
  const caseData = JSON.parse(caseText)
  const config = await loadConfig()
  validateCase(caseData, config)
  if (caseData.id !== caseId) fail('Case filename and ID differ')
  if (JSON.stringify(caseData.realApp) !== JSON.stringify(config.realApp)) fail('Case realApp differs from benchmark.config.json; copy the current realApp from trial.mjs plan')
  const c2nVersion = resolveC2nVersion(options['c2n-version'] ?? config.c2nVersion)
  const id = `${caseId}-${agent}-${mode}-${new Date().toISOString().replace(/[-:.TZ]/g, '').slice(0, 14)}-${randomBytes(3).toString('hex')}`
  const app = join(apps, id)
  await mkdir(apps, { recursive: true })
  const lock = await open(lockPath, 'wx').catch(error => error.code === 'EEXIST' ? fail('Another trial is active; finish it before starting a new app') : Promise.reject(error))
  try {
    await save(lockPath, { trialId: id, startedAt: new Date().toISOString() })
    await mkdir(app)
    await cp(casePath, join(app, 'case.json'))
    const prompt = renderPrompt(caseData, config)
    await save(join(app, 'benchmark.config.json'), { ...config, c2nVersion })
    await writeFile(join(app, 'PROMPT.md'), prompt)
    if (designApplies(caseData, config)) await writeFile(join(app, 'DESIGN.md'), renderDesignFile(caseData))
    await writeStarter(app, id, caseData, c2nVersion, config)
    await save(join(app, 'ai.json'), {
      schemaVersion: 1, trialId: id, caseId, complexity: caseData.complexity, mode, agent, model,
      c2nVersion, caseSha256: hash(caseText), promptSha256: hash(prompt), startedAt: new Date().toISOString(), firstAttemptAt: null, finishedAt: null,
      status: 'in_progress', availableTools: [], stack: null,
      requirements: caseData.requirements.map(({ id }) => ({ id, firstAttempt: 'pending', firstEvidence: null, final: 'pending', finalEvidence: null })),
      checks: { first: null, final: null }, browserTestsRequired: needsBrowser(caseData),
      reviewer: { independent: false, verdict: 'pending', evidence: null }, reviewRounds: [],
      correctionCycles: 0, humanInterventions: [], apiMistakes: [], documentationLookups: [], componentsUsed: [], customImplementations: [],
      toolingReview: initialToolReview(mode),
      improvementProposals: [], componentProposals: [], componentProposalsNote: null, componentUsage: null, componentFallbacks: [], nativeElements: [], discovery: null, revealedAt: null, discoveryReview: [], repeatedPatterns: null, workflowImprovements: [],
      metrics: { firstCodeSize: null, finalCodeSize: null, inputTokens: null, outputTokens: null, elapsedSeconds: null, bundleJsGzipBytes: null, bundleCssGzipBytes: null, interactionP95Ms: null, initialLoadP95Ms: null, designDetector: null },
      measurementNotes: []
    })
  } catch (error) {
    await rm(app, { recursive: true, force: true })
    await rm(lockPath, { force: true })
    throw error
  } finally { await lock.close() }
  console.log(id)
}

function appPath(id) { assertId(id); return join(apps, id) }

async function check(id, options) {
  const phase = options.phase
  if (!['first', 'final'].includes(phase)) fail('check needs --phase first|final')
  const app = appPath(id)
  const ai = await json(join(app, 'ai.json'))
  if (phase === 'first' && ai.checks.first) fail('first checks already recorded; preserve the original evidence')
  if (phase === 'first' && ai.firstAttemptAt) fail('First attempt is already frozen')
  if (phase === 'final' && !ai.firstAttemptAt) fail('Run the first-attempt checkpoint before final checks')
  const timeoutSeconds = Number(options.timeout ?? 600)
  if (!Number.isFinite(timeoutSeconds) || timeoutSeconds <= 0) fail('--timeout must be a positive number of seconds')
  const pkg = await json(join(app, 'package.json'))
  const spec = await json(join(app, 'case.json'))
  if (!pkg.scripts?.['test:e2e']) fail('App needs a test:e2e script running the Playwright workflow tests, one per acceptance scenario')
  const steps = [['build', ['run', 'build']]]
  if (pkg.scripts.test) steps.push(['test', ['test']])
  steps.push(['e2e', ['run', 'test:e2e']])
  const serialConfig = await readFile(join(app, 'playwright.config.js'), 'utf8').then(text => /workers:\s*1\b/.test(text), () => false)
  if (/--workers[= ]1\b|-j\s*1\b/.test(pkg.scripts['test:e2e']) || serialConfig) console.warn('warning: workflow tests run on one worker; make each test create the records it changes and run them in parallel (templates/starter/playwright.config.js)')
  await mkdir(join(app, 'evidence'), { recursive: true })
  const results = {}
  for (const [label, command] of steps) {
    const started = Date.now()
    const round = phase === 'final' ? (ai.checks.finalHistory?.length ?? 0) + (ai.checks.final ? 1 : 0) + 1 : null
    const prefix = `evidence/${phase}${round > 1 ? `-${round}` : ''}`
    const log = `${prefix}-${label}.txt`
    const report = `${prefix}-e2e.json`
    await rm(join(app, report), { force: true })
    const result = spawnSync('npm', command, { cwd: app, encoding: 'utf8', timeout: timeoutSeconds * 1000, maxBuffer: 8 * 1024 * 1024, env: { ...process.env, C2N_E2E_JSON: join(app, report), npm_config_cache: process.env.npm_config_cache ?? '/tmp/c2n-benchmark-npm-cache' } })
    await writeFile(join(app, log), `$ npm ${command.join(' ')}\nexit: ${result.status ?? 'unknown'}\n\n${result.stdout ?? ''}${result.stderr ?? ''}`)
    results[label] = { command: `npm ${command.join(' ')}`, exitCode: result.status, durationMs: Date.now() - started, log, error: result.error?.message ?? null }
    if (label === 'e2e') {
      const coverage = await scenarioCoverage(join(app, report), spec)
      Object.assign(results.e2e, coverage ? { report, ...coverage } : { report: null, scenarios: null })
    }
  }
  const uncovered = results.e2e.scenarios ? Object.entries(results.e2e.scenarios).filter(([, s]) => !s.tests).map(([id]) => id) : null
  if (!results.e2e.scenarios) console.warn('warning: no Playwright JSON report; keep the C2N_E2E_JSON reporter from the starter playwright.config.js')
  else if (uncovered.length) console.warn(`warning: no workflow test names ${uncovered.join(', ')}`)
  if (phase === 'final' && ai.checks.final) ai.checks.finalHistory = [...(ai.checks.finalHistory ?? []), ai.checks.final]
  results.sourceSha256 = await sourceDigest(app)
  results.at = new Date().toISOString()
  ai.checks[phase] = results
  ai.stack = await detectStack(app, await json(join(app, 'case.json')), await trialConfig(app))
  ai.metrics[phase === 'first' ? 'firstCodeSize' : 'finalCodeSize'] = ai.stack.codeSize
  ai.repeatedPatterns = { phase, ...await detectPatterns(app) }
  const usage = await scanComponents(app, await trialConfig(app))
  if (usage) {
    ai.componentUsage = { phase, ...usage }
    console.warn(`c2n components used: ${usage.distinct} of ${usage.catalogSize} (${usage.families} families, ${usage.advanced} advanced)`)
  }
  if (ai.repeatedPatterns.candidates.length) console.warn(`note: ${ai.repeatedPatterns.candidates.length} repeated c2n composition(s) found; consider proposing new c2n components (node tools/trial.mjs patterns ${id})`)
  await save(join(app, 'ai.json'), ai)
  console.log(JSON.stringify(results, null, 2))
  if (phase === 'final') for (const warning of roundPace(ai, await trialConfig(app)).warnings) console.warn(`warning: ${warning}`)
}

const sourceHashes = sourceFiles

async function measure(id) {
  const app = appPath(id)
  const ai = await json(join(app, 'ai.json'))
  const dist = join(app, 'dist')
  const totals = { js: 0, css: 0 }
  let count = 0
  async function visit(path) {
    for (const entry of await readdir(path, { withFileTypes: true })) {
      const file = join(path, entry.name)
      if (entry.isDirectory()) await visit(file)
      else if (entry.isFile()) {
        const kind = file.endsWith('.js') ? 'js' : file.endsWith('.css') ? 'css' : null
        if (kind) { totals[kind] += gzipSync(await readFile(file)).length; count++ }
      }
    }
  }
  await visit(dist).catch(error => error.code === 'ENOENT' ? fail('No dist directory; run a successful build first') : Promise.reject(error))
  if (!count) fail('No JS or CSS assets found in dist')
  ai.metrics.bundleJsGzipBytes = totals.js
  ai.metrics.bundleCssGzipBytes = totals.css
  await save(join(app, 'ai.json'), ai)
  console.log(JSON.stringify(totals))
}

async function perf(id, options) {
  const app = appPath(id)
  const ai = await json(join(app, 'ai.json'))
  const spec = await json(join(app, 'case.json'))
  const config = await trialConfig(app)
  if (!performanceRequired(spec, config)) fail('This case declares no performance interactions')
  const pkg = await json(join(app, 'package.json'))
  if (!pkg.scripts?.['test:perf']) fail('App needs a test:perf script running perf/*.perf.js')
  const timeoutSeconds = Number(options.timeout ?? 1800)
  if (options.only || options.quick) return perfIteration(app, spec, config, options, timeoutSeconds)
  const round = (ai.metrics.performanceHistory?.length ?? 0) + (ai.metrics.performance ? 1 : 0) + 1
  const base = `evidence/perf${round > 1 ? `-${round}` : ''}`
  await mkdir(join(app, 'evidence'), { recursive: true })
  await rm(join(app, `${base}.jsonl`), { force: true })
  const started = Date.now()
  const result = spawnSync('npm', ['run', 'test:perf'], { cwd: app, encoding: 'utf8', timeout: timeoutSeconds * 1000, maxBuffer: 16 * 1024 * 1024, env: { ...process.env, C2N_PERF_JSON: join(app, `${base}.jsonl`), C2N_CPU_THROTTLE: String(config.performance.cpuThrottle), npm_config_cache: process.env.npm_config_cache ?? '/tmp/c2n-benchmark-npm-cache' } })
  await writeFile(join(app, `${base}.txt`), `$ npm run test:perf\nexit: ${result.status ?? 'unknown'}\n\n${result.stdout ?? ''}${result.stderr ?? ''}`)
  const samplesFile = `${base}.jsonl`
  const evaluation = await evaluatePerformance(join(app, samplesFile), spec, config, samplesFile)
  if (ai.metrics.performance) ai.metrics.performanceHistory = [...(ai.metrics.performanceHistory ?? []), ai.metrics.performance]
  ai.metrics.performance = { at: new Date().toISOString(), sourceSha256: await sourceDigest(app), exitCode: result.status, durationMs: Date.now() - started, log: `${base}.txt`, datasetRecords: spec.performance.datasetRecords, ...evaluation }
  ai.metrics.interactionP95Ms = evaluation.interactionP95Ms
  ai.metrics.initialLoadP95Ms = evaluation.initialLoadP95Ms
  await save(join(app, 'ai.json'), ai)
  for (const r of evaluation.results) console.log(`${r.pass ? 'PASS' : 'FAIL'} ${r.id} ${r.kind} ${JSON.stringify(r.measured)}${r.problems.length ? ` — ${r.problems.join('; ')}` : ''}`)
  console.log(evaluation.allPassed ? 'All performance budgets met' : 'Performance budgets missed')
  for (const warning of roundPace(ai, config).warnings) console.warn(`warning: ${warning}`)
}

// An iteration run while fixing: only the named interactions (--only P8,P11,
// matched against test titles) and, with --quick, a quarter of the samples.
// It is never recorded in ai.json; the recorded run is the full one.
async function perfIteration(app, spec, config, options, timeoutSeconds) {
  const known = spec.performance.interactions.map(i => i.id)
  const only = options.only ? String(options.only).split(',').map(v => v.trim()).filter(Boolean) : known
  const unknown = only.filter(id => !known.includes(id))
  if (unknown.length) fail(`Unknown performance interaction ${unknown.join(', ')}; the case declares ${known.join(', ')}`)
  await mkdir(join(app, 'evidence'), { recursive: true })
  const base = 'evidence/perf-iteration'
  await rm(join(app, `${base}.jsonl`), { force: true })
  const args = ['run', 'test:perf', '--', '--project', config.performance.measureProject ?? 'desktop', ...(options.only ? ['--grep', only.map(id => `\\b${id}\\b`).join('|')] : [])]
  const result = spawnSync('npm', args, { cwd: app, encoding: 'utf8', timeout: timeoutSeconds * 1000, maxBuffer: 16 * 1024 * 1024, env: { ...process.env, C2N_PERF_JSON: join(app, `${base}.jsonl`), C2N_CPU_THROTTLE: String(config.performance.cpuThrottle), ...(options.quick ? { C2N_PERF_QUICK: '1' } : {}), npm_config_cache: process.env.npm_config_cache ?? '/tmp/c2n-benchmark-npm-cache' } })
  await writeFile(join(app, `${base}.txt`), `$ npm ${args.join(' ')}\nexit: ${result.status ?? 'unknown'}\n\n${result.stdout ?? ''}${result.stderr ?? ''}`)
  const loose = { ...config, performance: { ...config.performance, minSamples: Object.fromEntries(Object.keys(config.performance.minSamples).map(type => [type, 1])) } }
  const evaluation = await evaluatePerformance(join(app, `${base}.jsonl`), { ...spec, performance: { ...spec.performance, interactions: spec.performance.interactions.filter(i => only.includes(i.id)) } }, loose, `${base}.jsonl`)
  for (const r of evaluation.results) console.log(`${r.pass ? 'PASS' : 'FAIL'} ${r.id} ${r.kind} ${JSON.stringify(r.measured)}${r.problems.length ? ` — ${r.problems.join('; ')}` : ''}`)
  console.log(`Iteration run${options.quick ? ' with reduced samples' : ''}, not recorded; run trial.mjs perf ${basename(app)} without --only/--quick once at the end of the round. Log: ${base}.txt`)
}

// Records what the pinned design detector finds in the final source and, with
// --url, in the running app at desktop and phone widths. Never fatal.
async function design(id, options) {
  const app = appPath(id)
  const ai = await json(join(app, 'ai.json'))
  const spec = await json(join(app, 'case.json'))
  const config = await trialConfig(app)
  if (!designApplies(spec, config)) fail('This trial predates the design rules; nothing to record')
  const urls = (options.url ?? '').split(',').map(url => url.trim()).filter(Boolean)
  const round = (ai.metrics.designDetectorHistory?.length ?? 0) + (ai.metrics.designDetector ? 1 : 0) + 1
  const file = `evidence/design-detector${round > 1 ? `-${round}` : ''}.json`
  const { detector, scans } = await detectDesign(app, config, { urls, timeoutMs: Number(options.timeout ?? 300) * 1000 })
  await mkdir(join(app, 'evidence'), { recursive: true })
  await save(join(app, file), { detector, scans })
  if (ai.metrics.designDetector) ai.metrics.designDetectorHistory = [...(ai.metrics.designDetectorHistory ?? []), ai.metrics.designDetector]
  const counted = scans.filter(scan => scan.findings !== null)
  ai.metrics.designDetector = { at: new Date().toISOString(), sourceSha256: await sourceDigest(app), detector, file, findings: counted.length ? counted.reduce((sum, scan) => sum + scan.findings, 0) : null, scans: scans.map(({ raw, ...scan }) => scan) }
  await save(join(app, 'ai.json'), ai)
  for (const scan of scans) console.log(scan.findings === null ? `NOT RUN ${scan.label}: ${scan.error}` : `${scan.findings} finding(s) ${scan.label}${scan.findings ? ` ${JSON.stringify(scan.byRule)}` : ''}`)
  console.log(`Wrote ${file}. Findings are a recorded signal, not a verdict: fix real ones, explain the rest in REPORT.md`)
}

function designSummary(ai) {
  const measured = ai.metrics.designDetector
  if (!measured) return ''
  const rows = measured.scans.map(scan => `- ${scan.label}: ${scan.findings === null ? `not run (${scan.error})` : `${scan.findings} finding(s)${scan.findings ? ` ${Object.entries(scan.byRule).map(([rule, count]) => `${rule} ×${count}`).join(', ')}` : ''}`}`).join('\n')
  const visual = ai.reviewer?.visualDesign
  return `## Visual design\n\n- Product Owner visual review: ${visual ?? 'pending'}\n- Detector ${measured.detector} ([raw findings](${measured.file})):\n${rows.replace(/^/gm, '  ')}\n\n`
}

function perfSummary(ai) {
  const measured = ai.metrics.performance
  if (!measured) return `- Interaction p95: ${ai.metrics.interactionP95Ms ?? 'unavailable'} ms\n- Initial load p95: ${ai.metrics.initialLoadP95Ms ?? 'unavailable'} ms\n`
  const samples = measured.samplesFile ? `\n- [Raw measurements](${measured.samplesFile})` : ''
  const rows = measured.results.map(r => `| ${r.id} | ${r.kind} | ${r.pass ? 'pass' : 'fail'} | ${Object.entries(r.measured ?? {}).filter(([, v]) => v != null && !(Array.isArray(v) && !v.length)).map(([k, v]) => `${k} ${v}`).join(', ') || '—'} | ${Object.entries(r.budget).map(([k, v]) => `${k} ≤ ${v}`).join(', ')} |`).join('\n')
  return `- Dataset: ${measured.datasetRecords} records; ${measured.environment?.cpuThrottle ?? '?'}x CPU throttling on ${measured.environment?.cpu ?? 'unknown CPU'}\n- Budgets met: ${measured.results.filter(r => r.pass).length}/${measured.results.length}${samples}\n\n| ID | Kind | Result | Measurements | Budget |\n| --- | --- | --- | --- | --- |\n${rows}\n`
}

const toolsToReview = { skill: 'c2n-components skill', mcp: 'c2n MCP server' }
const toolUsage = {
  excluded: 'Excluded by docs mode',
  used: 'Used in the trial',
  unavailable: 'Unavailable during the trial',
  unused: 'Available but unused'
}
const toolStart = '<!-- c2n-tooling:start -->'
const toolEnd = '<!-- c2n-tooling:end -->'

function initialToolReview(mode) {
  return Object.fromEntries(Object.keys(toolsToReview).map(key => [key, {
    usage: mode === 'docs' ? 'excluded' : null,
    priority: '', finding: '', evidence: '', proposal: '', verification: ''
  }]))
}

async function toolingErrors(app, ai) {
  const errors = []
  const allowed = ai.mode === 'docs' ? ['excluded'] : ['used', 'unavailable', 'unused']
  for (const key of Object.keys(toolsToReview)) {
    const item = ai.toolingReview?.[key]
    const path = `toolingReview.${key}`
    if (!allowed.includes(item?.usage)) errors.push(`${path}.usage must be ${allowed.join(' or ')} in ${ai.mode} mode`)
    for (const field of ['priority', 'finding', 'proposal', 'verification']) {
      if (typeof item?.[field] !== 'string' || !item[field].trim()) errors.push(`Missing ${path}.${field}`)
    }
    const file = item?.evidence
    if (typeof file !== 'string' || file.includes('\n') || file.startsWith('/') ||
        file.split('/').includes('..') || !await stat(join(app, file)).then(s => s.isFile() && s.size > 0, () => false)) {
      errors.push(`${path}.evidence must name a nonempty file relative to the trial`)
    }
  }
  const { skill, mcp } = ai.toolingReview ?? {}
  if (typeof skill?.proposal === 'string' && skill.proposal.trim() && typeof mcp?.proposal === 'string' && skill.proposal.trim() === mcp.proposal.trim()) {
    errors.push('Provide distinct recommendations for the skill and MCP server')
  }
  return errors
}

function toolingSection(ai, brief = false) {
  const entries = Object.entries(toolsToReview).map(([key, title]) => {
    const t = ai.toolingReview[key]
    const label = t.usage === 'used' ? 'Proposal' : 'Hypothesis to test'
    if (brief) return `- **${title} (${t.priority})** — ${toolUsage[t.usage]}. ${t.proposal}`
    return `### ${title} (${t.priority})\n\n${toolUsage[t.usage]}. ${t.finding}\n\n**${label}** — ${t.proposal}\n\n**Verification** — ${t.verification}\n\n[Trial evidence](${t.evidence.split('/').map(encodeURIComponent).join('/')})`
  })
  const body = '## Skill and MCP improvements\n\n' + entries.join(brief ? '\n' : '\n\n')
  return brief ? body : `${toolStart}\n${body}\n${toolEnd}`
}

function updateToolingSection(report, section) {
  const start = report.indexOf(toolStart)
  const end = report.indexOf(toolEnd)
  if (start < 0 && end < 0) return report.trimEnd() + '\n\n' + section + '\n'
  if (start < 0 || end < start || start !== report.lastIndexOf(toolStart) || end !== report.lastIndexOf(toolEnd)) {
    fail('Repair the c2n-tooling markers in REPORT.md before regenerating')
  }
  return report.slice(0, start) + section + report.slice(end + toolEnd.length)
}

async function summary(id) {
  const app = appPath(id)
  const ai = await json(join(app, 'ai.json'))
  const spec = await json(join(app, 'case.json'))
  const errors = await toolingErrors(app, ai)
  if (errors.length) fail(errors.join('\n'))
  const reportPath = join(app, 'REPORT.md')
  const report = await readFile(reportPath, 'utf8')
  const updated = updateToolingSection(report, toolingSection(ai))
  if (report !== updated) await writeFile(reportPath, updated)
  const untested = ai.requirements.filter(r => r.firstAttempt === 'untested').length
  const successes = field => `${ai.requirements.filter(r => r[field] === 'pass').length}/${ai.requirements.length}`
  const table = ai.requirements.map(r => `| ${r.id} | ${r.firstAttempt} | ${r.final} | ${r.acceptance ?? 'pending'} | ${r.finalEvidence ?? '—'} |`).join('\n')
  const proposals = (ai.improvementProposals ?? []).slice(0, 3).map(p => `- **${p.priority}:** ${p.summary} (${p.evidence})`).join('\n') || '- No c2n proposal recorded yet.'
  const components = (ai.componentProposals ?? []).map(p => `- **${p.name}** (${p.priority}): ${p.summary} Replaces ${p.replaces.join(', ')}; repeated ${p.occurrences.length} times (${[...new Set(p.occurrences.map(o => o.file))].join(', ')}).`).join('\n') || `- None. ${ai.componentProposalsNote ?? ''}`.trim()
  const workflow = (ai.workflowImprovements ?? []).slice(0, 3).map(p => `- ${p}`).join('\n') || '- No agent workflow improvement recorded yet.'
  const content = `# ${spec.title} — trial summary\n\n- Trial: \`${id}\`\n- Complexity: ${ai.complexity}\n- Agent / model: ${ai.agent} / ${ai.model}\n- Condition: ${ai.mode}; c2n ${ai.c2nVersion}\n${ai.statusNote ? `- Status: ${ai.status}: ${ai.statusNote}\n` : ''}- Product Owner verdict: ${ai.reviewer.verdict}${ai.reviewer.independent ? ' (independent)' : ' (self-review)'}${ai.reviewer.c2nDefects?.length ? `, with ${ai.reviewer.c2nDefects.length} criteria failing only on c2n defects (${[...new Set(ai.reviewer.c2nDefects.map(d => d.tag))].join(', ')})` : ''}\n- First-attempt success: ${successes('firstAttempt')}${untested ? ` (${untested} untested)` : ''}\n- Final success (developer tests): ${successes('final')}\n- Product Owner acceptance (blind tests, round ${ai.reviewer.round ?? '—'}): ${successes('acceptance')}\n- Correction cycles: ${ai.correctionCycles}\n\n## Product and scope\n\n${spec.problem}\n\n## Requirements\n\n| ID | First attempt | Final | PO acceptance | Evidence |\n| --- | --- | --- | --- | --- |\n${table}\n\n## Performance\n\n- JavaScript bundle, gzip: ${ai.metrics.bundleJsGzipBytes ?? 'unavailable'} bytes\n- CSS bundle, gzip: ${ai.metrics.bundleCssGzipBytes ?? 'unavailable'} bytes\n${perfSummary(ai)}\n${designSummary(ai)}## c2n recommendations\n\n${proposals}\n\n## Proposed c2n components\n\n${components}\n\n${toolingSection(ai, true)}\n\n## Agent workflow improvements\n\n${workflow}\n\nSee [REPORT.md](REPORT.md) for reproduction steps, impact and verification methods.${designApplies(spec, await trialConfig(app)) ? ' See [SCREENS.md](SCREENS.md) for a screenshot of every screen.' : ''}\n`
  await writeFile(join(app, 'SUMMARY.md'), content)
  if (designApplies(spec, await trialConfig(app))) await writeFile(join(app, 'SCREENS.md'), renderScreens(spec, id))
  console.log(`Wrote ${relative(root, join(app, 'SUMMARY.md'))}`)
}

async function checkpoint(id) {
  const app = appPath(id)
  const ai = await json(join(app, 'ai.json'))
  const frozen = await json(join(app, 'case.json'))
  validateCase(frozen, await trialConfig(app))
  if (hash(await readFile(join(app, 'case.json'))) !== ai.caseSha256) fail('Frozen case changed')
  if (!ai.checks.first) fail('Run check --phase first before checkpoint')
  if (ai.requirements.some(r => !['pass', 'fail', 'untested'].includes(r.firstAttempt) || !r.firstEvidence?.trim())) fail('Every first-attempt result needs status and evidence or a reason')
  const snapshot = { trialId: id, at: new Date().toISOString(), caseSha256: ai.caseSha256, promptSha256: ai.promptSha256, requirements: ai.requirements.map(({ id, firstAttempt, firstEvidence }) => ({ id, firstAttempt, firstEvidence })), checks: ai.checks.first, sourceSha256: await sourceHashes(app) }
  const config = await trialConfig(app)
  if (componentRulesApply(frozen, config) && frozen.ui?.components) {
    // Components the agent found without being told: frozen with the first attempt.
    snapshot.discovery = discoveryOf(frozen, config, await scanComponents(app, config))
    ai.discovery = snapshot.discovery
    console.log(`Discovery: ${snapshot.discovery.found} of ${snapshot.discovery.expected} expected c2n components found before the reveal; run trial.mjs reveal ${id}`)
  }
  const file = await open(join(app, 'first-attempt.json'), 'wx').catch(error => error.code === 'EEXIST' ? fail('First attempt already frozen') : Promise.reject(error))
  try { await file.writeFile(`${JSON.stringify(snapshot, null, 2)}\n`) } finally { await file.close() }
  ai.firstAttemptAt = snapshot.at
  await save(join(app, 'ai.json'), ai)
  console.log(`Frozen first attempt for ${id}`)
}

// After the first attempt, show the developer which components the case expects.
async function reveal(id) {
  const app = appPath(id)
  const ai = await json(join(app, 'ai.json'))
  if (!ai.firstAttemptAt) fail('Run the first-attempt checkpoint before revealing the expected components')
  const spec = await json(join(app, 'case.json'))
  const content = renderComponents(spec, await trialConfig(app), { reveal: true })
  if (!content) fail('This case declares no components to reveal')
  await writeFile(join(app, 'COMPONENTS.md'), `# Expected c2n components\n\nRevealed after the first-attempt checkpoint. Discovery before the reveal: ${ai.discovery?.found ?? '?'} of ${ai.discovery?.expected ?? '?'}. For each missed component, add ai.json discoveryReview { tag, cause, searched, evidence }; then use every component below in the final version or record a componentFallbacks entry.\n\n${content}`)
  ai.revealedAt ??= new Date().toISOString()
  await save(join(app, 'ai.json'), ai)
  console.log(`Wrote apps/${id}/COMPONENTS.md; missed before the reveal: ${(ai.discovery?.missed ?? []).map(m => m.tag).join(', ') || 'none'}`)
}

async function validate(id, { complete = false, collect = false } = {}) {
  const app = appPath(id)
  const ai = await json(join(app, 'ai.json'))
  const caseText = await readFile(join(app, 'case.json'))
  const spec = JSON.parse(caseText)
  const config = await trialConfig(app)
  validateCase(spec, config)
  const errors = []
  if (ai.caseSha256 !== hash(caseText)) errors.push('Frozen case changed')
  const prompt = await readFile(join(app, 'PROMPT.md'), 'utf8').catch(() => '')
  if (!prompt || ai.promptSha256 !== hash(prompt) || prompt !== renderPrompt(spec, config)) errors.push('Frozen developer prompt changed')
  if (ai.trialId !== id || ai.caseId !== spec.id || ai.complexity !== spec.complexity) errors.push('Trial metadata differs from case')
  const pkg = await json(join(app, 'package.json'))
  const detected = await detectStack(app, spec, config)
  const c2n = [...detected.c2nManifests]
  if (!c2n.length) errors.push('No package.json in the app depends on @c2n/components')
  for (const [file, version] of c2n) if (version !== ai.c2nVersion) errors.push(`${file} pins @c2n/components ${version}; recorded version is ${ai.c2nVersion}`)
  const exists = name => stat(join(app, name)).then(() => true, () => false)
  if (!await exists('.env.example')) errors.push('Real-app baseline: .env.example is missing')
  for (const script of ['dev', 'seed']) if (!pkg.scripts?.[script] || pkg.scripts[script].includes('c2n-benchmark:')) errors.push(`Real-app baseline: root package.json needs a working ${script} script`)
  const composed = (spec.services ?? []).filter(service => service.runsWith === 'docker-compose')
  if (composed.length && !detected.compose) errors.push('Services run with docker-compose but no docker-compose.yml or compose.yaml exists')
  for (const service of composed) if (detected.compose && !detected.compose.images.some(image => image.toLowerCase().includes(service.local.toLowerCase()))) console.warn(`warning: no compose image matches ${service.kind} service ${service.local}`)
  const stackCheck = stackErrors(detected, ai.customImplementations ?? [], config)
  errors.push(...stackCheck.errors)
  for (const warning of stackCheck.warnings) console.warn(`warning: ${warning}`)
  if (!pkg.scripts?.['test:e2e']) errors.push('App needs a test:e2e script running the workflow tests')
  const coverage = ai.checks.final?.e2e?.scenarios
  if (ai.checks.final && !coverage) errors.push('Final checks have no Playwright JSON report; keep the C2N_E2E_JSON reporter in playwright.config.js')
  for (const scenario of journeys(spec)) if (coverage && !coverage[scenario.id]?.tests) errors.push(`No workflow test names ${scenario.id.startsWith('E') ? 'edge case' : 'scenario'} ${scenario.id}; title each Playwright test with its ID`)
  let first
  try { first = await json(join(app, 'first-attempt.json')) } catch { errors.push('Missing first-attempt.json') }
  if (first) {
    if (first.at !== ai.firstAttemptAt || first.caseSha256 !== ai.caseSha256 || first.promptSha256 !== ai.promptSha256 || JSON.stringify(first.checks) !== JSON.stringify(ai.checks.first)) errors.push('First-attempt checkpoint metadata changed')
    for (const frozen of first.requirements) {
      const current = ai.requirements.find(r => r.id === frozen.id)
      if (!current || current.firstAttempt !== frozen.firstAttempt || current.firstEvidence !== frozen.firstEvidence) errors.push(`First-attempt result changed for ${frozen.id}`)
    }
  }
  if (ai.requirements.length !== spec.requirements.length) errors.push('Requirement count differs from case')
  for (const requirement of spec.requirements) {
    const result = ai.requirements.find(r => r.id === requirement.id)
    if (!result || !['pass', 'fail', 'untested'].includes(result.final) || !result.finalEvidence?.trim()) errors.push(`Final result or evidence missing for ${requirement.id}`)
  }
  if (!ai.checks.final) errors.push('Missing final build/test checks')
  if (performanceRequired(spec, config)) {
    const measured = ai.metrics.performance
    if (!pkg.scripts?.['seed:perf'] || pkg.scripts['seed:perf'].includes('c2n-benchmark:')) errors.push(`Root package.json needs a working seed:perf script loading ${spec.performance.datasetRecords} records`)
    if (!measured) errors.push('Missing performance measurements; run trial.mjs perf after the final check')
    else {
      if (measured.sourceSha256 !== ai.checks.final?.sourceSha256) errors.push('Performance was measured on different source than the last final check; run trial.mjs perf again')
      for (const r of measured.results) if (!r.measured) errors.push(`Performance interaction ${r.id} was not measured (${r.problems.join('; ')})`)
      // A budget missed only because of a c2n defect the Product Owner accepted does not block acceptance.
      const c2nBudgets = new Set((ai.reviewer?.c2nDefects ?? []).flatMap(d => d.budgets ?? []))
      const missed = measured.results.filter(r => !r.pass && !c2nBudgets.has(r.id))
      if (ai.reviewer?.verdict === 'accepted' && missed.length) errors.push(`An accepted app must meet every performance budget not blocked by an accepted c2n defect: ${missed.map(r => `${r.id} ${r.problems.join(', ')}`).join('; ')}`)
    }
  }
  if (designApplies(spec, config)) {
    const frozenDesign = await readFile(join(app, 'DESIGN.md'), 'utf8').catch(() => '')
    if (frozenDesign !== renderDesignFile(spec)) errors.push('DESIGN.md differs from the frozen design direction in case.json')
    errors.push(...screenshotErrors(app, spec))
    if (await readFile(join(app, 'SCREENS.md'), 'utf8').catch(() => '') !== renderScreens(spec, id)) errors.push(`SCREENS.md is missing or stale. Run node tools/trial.mjs summary ${id}`)
    const scanned = ai.metrics.designDetector
    if (!scanned) errors.push(`Missing design detector record; run trial.mjs design ${id} after the final check`)
    else if (scanned.sourceSha256 !== ai.checks.final?.sourceSha256) errors.push('The design detector ran on different source than the last final check; run trial.mjs design again')
    else if (scanned.findings) console.warn(`warning: design detector reports ${scanned.findings} finding(s); address them in REPORT.md`)
  }
  for (const phase of ['first', 'final']) {
    const commands = ['build', 'e2e', ...(ai.checks[phase]?.test ? ['test'] : [])]
    for (const command of commands) if (!Number.isInteger(ai.checks[phase]?.[command]?.exitCode)) errors.push(`${phase} ${command} exit code missing`)
  }
  if (!['accepted', 'rejected', 'blocked'].includes(ai.reviewer?.verdict) || ai.reviewer.evidence !== 'review.json') errors.push('Missing Product Owner verdict; record review.json with trial.mjs review')
  const review = await readFile(join(app, 'review.json'), 'utf8').then(JSON.parse, () => null)
  if (!review) errors.push('Missing review.json from the Product Owner acceptance review')
  else {
    errors.push(...await reviewErrors(app, review, spec, config, { digest: await sourceDigest(app), stamped: true }))
    if (review.verdict !== ai.reviewer?.verdict || review.round !== ai.reviewer?.round) errors.push('ai.json reviewer differs from review.json')
    if (review.sourceSha256 && review.sourceSha256 !== ai.checks.final?.sourceSha256) errors.push('The review covers different source than the last final check')
  }
  if (ai.reviewer?.verdict === 'accepted' && (ai.checks.final?.build?.exitCode !== 0 || ai.checks.final?.e2e?.exitCode !== 0 || (ai.checks.final?.test && ai.checks.final.test.exitCode !== 0))) errors.push('Accepted app must pass the final build and workflow tests')
  if (!Array.isArray(ai.improvementProposals) || !ai.improvementProposals.some(p => p.summary?.trim() && p.priority?.trim() && p.evidence?.trim())) errors.push('Add an evidence-backed c2n improvement proposal')
  errors.push(...await componentProposalErrors(app, { ...ai, componentProposals: ai.componentProposals ?? [] }))
  if (!Array.isArray(ai.workflowImprovements) || !ai.workflowImprovements.some(p => typeof p === 'string' && p.trim())) errors.push('Add an agent workflow improvement')
  if (componentRulesApply(spec, config) && spec.ui?.components && ai.firstAttemptAt) {
    if (!ai.discovery || JSON.stringify(ai.discovery) !== JSON.stringify(first?.discovery)) errors.push('ai.json discovery differs from first-attempt.json; it is frozen at the checkpoint')
    if (!ai.revealedAt) errors.push(`Expected components were never revealed; run trial.mjs reveal ${id}`)
    errors.push(...discoveryReviewErrors(ai))
    // Discovery misses are the evidence for skill and MCP proposals.
    const discoveryMisses = (ai.discoveryReview ?? []).filter(r => ['not-searched', 'not-found'].includes(r.cause)).map(r => r.tag)
    const toolingText = ['skill', 'mcp'].map(target => `${ai.toolingReview?.[target]?.finding ?? ''} ${ai.toolingReview?.[target]?.proposal ?? ''}`).join(' ')
    if (discoveryMisses.length && !discoveryMisses.some(tag => toolingText.includes(tag))) errors.push(`toolingReview must address at least one component the first attempt did not search for or find (${discoveryMisses.join(', ')}): name it in the skill or MCP finding or proposal`)
  }
  const components = await componentErrors(app, spec, ai, config)
  errors.push(...components.errors)
  for (const warning of components.warnings) console.warn(`warning: ${warning}`)
  if (components.usage && JSON.stringify(components.usage.used) !== JSON.stringify(ai.componentUsage?.used)) errors.push('ai.json componentUsage differs from the source; run check --phase final again')
  const tooling = await toolingErrors(app, ai)
  errors.push(...tooling)
  for (const name of ['README.md', 'REPORT.md', 'SUMMARY.md']) {
    try {
      const content = await readFile(join(app, name), 'utf8')
      if (!tooling.length && name !== 'README.md' && !content.includes(toolingSection(ai, name === 'SUMMARY.md'))) {
        errors.push(`${name} needs current skill and MCP proposals. Run node tools/trial.mjs summary ${id}`)
      }
      if (content.length < 100 || content.includes('TODO:') || content.includes('Replace this starter README')) errors.push(`${name} is incomplete`)
    } catch { errors.push(`${name} is missing`) }
  }
  if (complete && ai.reviewer.verdict === 'rejected') errors.push('Product Owner rejected the app')
  if (collect) return errors
  if (errors.length) fail(errors.join('\n'))
  console.log(`Valid trial: ${id}`)
}

// A rejected trial goes through at most three correction rounds. When failures
// persist after the third (or, by the maintainer's choice, after at least one,
// for example defects inside c2n itself), `finish ID --rejected` stops it with status rejected;
// the verdict and every finding stay in the report.
// An app the Product Owner accepted whose only remaining validation errors are
// missed performance budgets can be closed with `finish ID --unfinished`: it is
// recorded as unfinished with those errors, never as completed.
const budgetError = /performance budget|Performance interaction \S+ was not measured/
async function finish(id, { rejected = false, unfinished = false } = {}) {
  const app = appPath(id)
  const ai = await json(join(app, 'ai.json'))
  if (unfinished) {
    if (ai.reviewer?.verdict !== 'accepted') fail('--unfinished applies only to a trial whose last Product Owner round was accepted')
    const errors = await validate(id, { complete: true, collect: true })
    if (!errors.length) fail('The trial is valid; finish it without --unfinished')
    const other = errors.filter(error => !budgetError.test(error))
    if (other.length) fail(`A trial can finish as unfinished only when every remaining error is a missed performance budget:\n${other.join('\n')}`)
    const lock = await json(lockPath)
    if (lock.trialId !== id) fail('Active trial lock belongs to another app')
    ai.finishedAt = new Date().toISOString()
    ai.status = 'unfinished'
    ai.unfinishedReasons = errors
    ai.statusNote ??= `Product Owner accepted round ${ai.reviewer.round}; finished as unfinished: ${errors.join('; ')}`
    await save(join(app, 'ai.json'), ai)
    await summary(id)
    await rm(lockPath)
    console.log(`unfinished: ${id}`)
    return
  }
  if (rejected) {
    if (ai.reviewer?.verdict !== 'rejected') fail('--rejected applies only to a trial whose last Product Owner round was rejected')
    if ((ai.reviewer.round ?? 0) < 2) fail('--rejected needs at least one correction round: fix round 1 findings and request round 2 first')
  }
  await validate(id, { complete: !rejected })
  const lock = await json(lockPath)
  if (lock.trialId !== id) fail('Active trial lock belongs to another app')
  ai.finishedAt = new Date().toISOString()
  ai.status = ai.reviewer.verdict === 'accepted' ? 'completed' : ai.reviewer.verdict === 'rejected' ? 'rejected' : 'blocked'
  await save(join(app, 'ai.json'), ai)
  await rm(lockPath)
  console.log(`${ai.status}: ${id}`)
}

const scopeText = scope => [`Since round ${scope.sinceRound} (${scope.verdict}); wrote review/scope.json`,
  `Failed then: ${scope.failedCriteria.length ? scope.failedCriteria.join('; ') : 'nothing'}`,
  scope.files ? `Changed files: ${scope.files.changed.length} changed, ${scope.files.added.length} added, ${scope.files.removed.length} removed` : 'No file hashes for that round',
  `May carry if untouched: ${scope.carryable.join(', ') || 'nothing'}`, scope.note].join('\n')

async function main() {
  const [command, id, ...rest] = process.argv.slice(2)
  if (command === 'plan') {
    const options = argsOf([id, ...rest].filter(Boolean))
    const config = await loadConfig()
    const planned = await plan({ complexity: options.complexity, stackText: options.stack }, config, apps)
    const product = config.product && { level: config.product.levels[options.complexity], workloads: config.product.workloads, requiredWorkloads: config.product.requiredWorkloads, minStates: config.product.minStates, minExamples: config.product.minExamples, lifecycle: config.product.lifecycle, systemPages: config.product.systemPages }
    const design = config.design && { minScreens: config.complexity[options.complexity]?.minScreens, schemes: config.design.schemes, densities: config.design.densities, minPrinciples: config.design.minPrinciples, minStatusColors: config.design.minStatusColors, craft: config.design.craft, rubric: config.design.rubric }
    console.log(JSON.stringify({ ...planned, components: await planComponents(options.complexity, config, apps), ...(design ? { design } : {}), ...(product ? { product } : {}) }, null, 2))
  } else if (command === 'validate-case') {
    assertId(id)
    const caseData = await json(join(root, 'cases', `${id}.json`))
    const config = await loadConfig()
    validateCase(caseData, config)
    if (caseData.id !== id) fail('Case filename and ID differ')
    if (JSON.stringify(caseData.realApp) !== JSON.stringify(config.realApp)) fail('Case realApp differs from benchmark.config.json; copy the current realApp from trial.mjs plan')
    console.log(`Valid case: ${id}`)
  } else if (command === 'components') {
    const app = appPath(id)
    // Descriptive: trials frozen before the catalog existed are scanned with the current one.
    const config = await trialConfig(app)
    console.log(JSON.stringify(await scanComponents(app, config.components ? config : { ...config, components: (await loadConfig()).components }), null, 2))
  } else if (command === 'patterns') {
    console.log(JSON.stringify(await detectPatterns(appPath(id)), null, 2))
  } else if (command === 'stack') {
    const app = appPath(id)
    console.log(JSON.stringify(await detectStack(app, await json(join(app, 'case.json')), await trialConfig(app)), null, 2))
  } else if (command === 'perf') {
    await perf(id, argsOf(rest))
  } else if (command === 'design') {
    await design(id, argsOf(rest))
  } else if (command === 'perf-check') {
    // Scores a measurement file (for example the Product Owner's clean-copy run) against the case budgets.
    const app = appPath(id)
    const options = argsOf(rest)
    if (!options.file) fail('perf-check needs --file <path relative to the trial folder>')
    const evaluation = await evaluatePerformance(join(app, options.file), await json(join(app, 'case.json')), await trialConfig(app), options.file)
    const out = options.out ?? 'review/perf-results.json'
    await mkdir(dirname(join(app, out)), { recursive: true })
    await save(join(app, out), evaluation)
    for (const r of evaluation.results) console.log(`${r.pass ? 'PASS' : 'FAIL'} ${r.id} ${r.kind} ${JSON.stringify(r.measured)}${r.problems.length ? ` — ${r.problems.join('; ')}` : ''}`)
    console.log(`${evaluation.allPassed ? 'All performance budgets met' : 'Performance budgets missed'}; wrote ${out}`)
  } else if (command === 'review-start') {
    const app = appPath(id)
    const round = await reviewStart(root, app, id, await json(join(app, 'ai.json')), await json(join(app, 'case.json')), await trialConfig(app))
    console.log(`Opened review round ${round}: fill apps/${id}/review.json; acceptance tests live in apps/${id}/acceptance/`)
    const scope = await reviewScope(app)
    if (scope) console.log(scopeText(scope))
  } else if (command === 'review-scope') {
    const scope = await reviewScope(appPath(id))
    console.log(scope ? scopeText(scope) : 'No earlier stamped round; review everything')
  } else if (command === 'review-copy') {
    const options = argsOf(rest)
    console.log(await reviewCopy(appPath(id), id, options.to))
  } else if (command === 'review') {
    const app = appPath(id)
    const ai = await json(join(app, 'ai.json'))
    const review = await reviewRecord(app, ai, await json(join(app, 'case.json')), await trialConfig(app), await sourceDigest(app))
    await save(join(app, 'ai.json'), ai)
    console.log(`Round ${review.round}: ${review.verdict}`)
  } else if (command === 'start') await start(argsOf([id, ...rest].filter(Boolean)))
  else if (command === 'check') await check(id, argsOf(rest))
  else if (command === 'checkpoint') await checkpoint(id)
  else if (command === 'reveal') await reveal(id)
  else if (command === 'measure') await measure(id)
  else if (command === 'summary') await summary(id)
  else if (command === 'validate') await validate(id)
  else if (command === 'finish') await finish(id, { rejected: rest.includes('--rejected'), unfinished: rest.includes('--unfinished') })
  else if (command === 'validate-all') {
    for (const entry of await readdir(apps, { withFileTypes: true }).catch(() => [])) if (entry.isDirectory()) await validate(entry.name)
  } else fail('Usage: trial.mjs plan --complexity simple|medium|complex [--stack "nextjs, postgresql, orm=drizzle"] | validate-case CASE | stack ID | components ID | patterns ID | start --case ID --mode docs|assisted --agent codex|claude --model MODEL [--c2n-version latest|X.Y.Z] | check ID --phase first|final [--timeout SECONDS] | checkpoint ID | reveal ID | measure ID | summary ID | perf ID [--only P1,P2] [--quick] [--timeout SECONDS] | design ID [--url URL[,URL]] [--timeout SECONDS] | perf-check ID --file FILE [--out FILE] | review-start ID | review-scope ID | review-copy ID [--to DIR] | review ID | validate ID | finish ID [--rejected|--unfinished] | validate-all')
}

main().catch(error => { console.error(error.message); process.exitCode = 1 })
