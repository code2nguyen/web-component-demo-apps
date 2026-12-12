import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { cp, mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'

const source = resolve(dirname(fileURLToPath(import.meta.url)), '..')

test('a trial keeps its case and first attempt frozen through final review', async () => {
  const root = await mkdtemp(join(tmpdir(), 'c2n-trial-test-'))
  try {
    await mkdir(join(root, 'tools'))
    await mkdir(join(root, 'cases'))
    await mkdir(join(root, 'templates'))
    await cp(join(source, 'tools', 'trial.mjs'), join(root, 'tools', 'trial.mjs'))
    await cp(join(source, 'templates', 'REPORT.md'), join(root, 'templates', 'REPORT.md'))
    await cp(join(source, 'benchmark.config.json'), join(root, 'benchmark.config.json'))
    await writeFile(join(root, 'package.json'), '{"type":"module"}\n')
    const spec = {
      schemaVersion: 1, id: 'fixture', complexity: 'simple', origin: { request: 'Create a simple test app.' },
      title: 'Fixture app', domain: 'testing', problem: 'Test the trial runner.',
      architecture: { frontend: 'Vite', backend: 'none', database: 'none', rationale: 'A single static page needs no server.' },
      users: { roles: ['tester'], expectedUsers: 2, concurrentUsers: 1 }, data: { seedRecords: 3 },
      constraints: ['Use @c2n/components'],
      requirements: [{ id: 'R1', text: 'Show a page.', priority: 'must' }, { id: 'R2', text: 'Show a button.', priority: 'must' }, { id: 'R3', text: 'Show a heading.', priority: 'must' }],
      testScenarios: [{ id: 'S1', requirementIds: ['R1', 'R2', 'R3'], steps: ['Open the page.'], expected: 'The page is visible.' }],
      acceptance: { testKinds: ['unit', 'build'] }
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
    const pkgPath = join(app, 'package.json')
    const pkg = JSON.parse(await readFile(pkgPath, 'utf8'))
    assert.match(pkg.scripts.test, /no app tests yet/)
    assert.equal(pkg.scripts['test:e2e'], undefined)
    pkg.scripts.test = 'node --test'
    await writeFile(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`)
    const ai = JSON.parse(await readFile(aiPath, 'utf8'))
    ai.checks.first = { build: { exitCode: 1 }, test: { exitCode: 0 } }
    for (const r of ai.requirements) { r.firstAttempt = 'fail'; r.firstEvidence = 'evidence/first-build.txt' }
    await writeFile(aiPath, `${JSON.stringify(ai, null, 2)}\n`)
    assert.equal(run('checkpoint', id).status, 0)
    assert.notEqual(run('checkpoint', id).status, 0)
    const after = JSON.parse(await readFile(aiPath, 'utf8'))
    after.requirements[0].firstAttempt = 'pass'
    for (const r of after.requirements) { r.final = 'pass'; r.finalEvidence = 'evidence/final-test.txt' }
    after.checks.final = { build: { exitCode: 0 }, test: { exitCode: 0 } }
    after.reviewer = { independent: false, verdict: 'accepted', evidence: 'REPORT.md#review' }
    after.improvementProposals = [{ priority: 'P2', summary: 'Improve one documented API', evidence: 'REPORT.md#proposal' }]
    after.workflowImprovements = ['Check package exports before writing markup.']
    await writeFile(aiPath, `${JSON.stringify(after, null, 2)}\n`)
    await writeFile(join(app, 'REPORT.md'), '# Report\n\nThis contains a substantive test fixture report with observations and evidence for the final review.\n')
    await writeFile(join(app, 'README.md'), '# Fixture app\n\nThis test fixture describes the app, its frozen specification, how to install dependencies, and how to run tests and build it.\n')
    assert.equal(run('summary', id).status, 0)
    assert.match(run('validate', id).stderr, /First-attempt result changed/)
    after.requirements[0].firstAttempt = 'fail'
    await writeFile(aiPath, `${JSON.stringify(after, null, 2)}\n`)
    assert.equal(run('validate', id).status, 0)
    await writeFile(join(app, 'PROMPT.md'), `${prompt}\nA changed instruction.\n`)
    assert.match(run('validate', id).stderr, /Frozen developer prompt changed/)
    await writeFile(join(app, 'PROMPT.md'), prompt)
    const changed = { ...spec, title: 'Changed case' }
    await writeFile(join(app, 'case.json'), `${JSON.stringify(changed)}\n`)
    assert.match(run('validate', id).stderr, /Frozen case changed/)
    await writeFile(join(app, 'case.json'), `${JSON.stringify(spec)}\n`)
    assert.equal(run('finish', id).status, 0)
    assert.equal(JSON.parse(await readFile(aiPath, 'utf8')).status, 'completed')
    const assisted = run('start', '--case', 'fixture', '--mode', 'assisted', '--agent', 'codex', '--model', 'test-model')
    assert.equal(assisted.status, 0, assisted.stderr)
    assert.equal(await readFile(join(root, 'apps', assisted.stdout.trim(), 'PROMPT.md'), 'utf8'), prompt)
  } finally { await rm(root, { recursive: true, force: true }) }
})

test('cases must fit the complexity rubric and browser cases get a Playwright starter', async () => {
  const root = await mkdtemp(join(tmpdir(), 'c2n-trial-test-'))
  try {
    await mkdir(join(root, 'tools'))
    await mkdir(join(root, 'cases'))
    await cp(join(source, 'tools', 'trial.mjs'), join(root, 'tools', 'trial.mjs'))
    await cp(join(source, 'templates'), join(root, 'templates'), { recursive: true })
    await cp(join(source, 'benchmark.config.json'), join(root, 'benchmark.config.json'))
    await cp(join(source, 'cases', 'expense-v1.json'), join(root, 'cases', 'expense-v1.json'))
    const run = (...args) => spawnSync(process.execPath, [join(root, 'tools', 'trial.mjs'), ...args], { cwd: root, encoding: 'utf8' })
    const spec = JSON.parse(await readFile(join(root, 'cases', 'expense-v1.json'), 'utf8'))
    const tooSmall = { ...spec, id: 'too-small', requirements: spec.requirements.slice(0, 4), testScenarios: spec.testScenarios.slice(0, 4) }
    await writeFile(join(root, 'cases', 'too-small.json'), JSON.stringify(tooSmall))
    assert.match(run('start', '--case', 'too-small', '--mode', 'docs', '--agent', 'claude', '--model', 'm').stderr, /medium case needs 5-8 requirements/)
    const noBrowser = { ...spec, id: 'no-browser', acceptance: { testKinds: ['unit', 'build'] } }
    await writeFile(join(root, 'cases', 'no-browser.json'), JSON.stringify(noBrowser))
    assert.match(run('start', '--case', 'no-browser', '--mode', 'docs', '--agent', 'claude', '--model', 'm').stderr, /must list test kind "browser"/)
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
    assert.match(run('check', started.stdout.trim(), '--phase', 'first').stderr, /add a test:e2e script/)
  } finally { await rm(root, { recursive: true, force: true }) }
})
