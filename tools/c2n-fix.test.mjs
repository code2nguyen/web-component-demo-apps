import assert from 'node:assert/strict'
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { checkFollowUp, inspectTrial, linkPull, listReports } from './c2n-fix.mjs'

const repo = 'code2nguyen/web-components'
const url = `https://github.com/${repo}/pull/42`
const pull = { html_url: url, state: 'open', base: { repo: { full_name: repo }, ref: 'develop' } }
const original = '# Report\n\n<!-- c2n-tooling:start -->\nEvidence\n<!-- c2n-tooling:end -->\n'

async function fixture(t) {
  const dir = await mkdtemp(join(tmpdir(), 'c2n-fix-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  for (const [trialId, status, day] of [['old', 'completed', 1], ['new', 'completed', 2], ['active', 'in_progress', 3]]) {
    const folder = join(dir, trialId)
    await mkdir(folder)
    const ai = { trialId, status, caseId: 'desk', finishedAt: new Date(2026, 1, day).toISOString() }
    await writeFile(join(folder, 'ai.json'), JSON.stringify(ai))
    await writeFile(join(folder, 'case.json'), JSON.stringify({ title: 'Desk' }))
    await writeFile(join(folder, 'REPORT.md'), original)
  }
  return dir
}

test('lists completed reports newest first and links each verified PR once outside generated content', async t => {
  const dir = await fixture(t)
  const reports = await listReports(dir)
  assert.deepEqual(reports.map(r => r.trialId), ['new', 'old'])
  const link = () => linkPull('old', url, 'Fix search', dir, number => {
    assert.equal(number, '42')
    return pull
  })
  assert.equal(await link(), true)
  assert.equal(await link(), false)
  const other = url + '1'
  await linkPull('old', other, 'Fix docs', dir, () => ({ ...pull, html_url: other, state: 'closed', merged_at: '2026-01-01' }))
  const report = await readFile(reports[1].report, 'utf8')
  assert.ok(report.startsWith(original))
  assert.equal(report.split('## Upstream pull requests').length, 2)
  assert.equal(report.split(`](${url})`).length, 2)
  assert.ok(report.includes(`](${other}) — Fix docs`))
  assert.equal(await readFile(reports[0].report, 'utf8'), original)
})

test('invalid targets, unverified PRs and failed lookups leave the report unchanged', async t => {
  const dir = await fixture(t)
  const link = (trial, address, fetch) => linkPull(trial, address, 'Fix search', dir, fetch)
  await assert.rejects(link('active', url, () => pull), /exact trial ID/)
  await assert.rejects(link('../old', url, () => pull), /exact trial ID/)
  await assert.rejects(link('old', url.replace(repo, 'other/repo'), () => pull), /Expected/)
  await assert.rejects(link('old', url, () => { throw Error('offline') }), /offline/)
  for (const patch of [{ state: 'closed' }, { html_url: url + '1' }, { base: { ...pull.base, ref: 'main' } },
    { base: { ...pull.base, repo: { full_name: 'other/repo' } } }]) {
    await assert.rejects(link('old', url, () => ({ ...pull, ...patch })), /open or merged/)
  }
  assert.equal(await readFile(join(dir, 'old', 'REPORT.md'), 'utf8'), original)
})

test('all finished outcomes support inspection and verified links, including rejected reports', async t => {
  const dir = await fixture(t)
  for (const status of ['rejected', 'blocked', 'unfinished', 'discovery-only']) {
    const path = join(dir, 'old', 'ai.json')
    const ai = JSON.parse(await readFile(path, 'utf8'))
    await writeFile(path, JSON.stringify({ ...ai, status }))
    assert.equal((await inspectTrial('old', dir)).status, status)
    assert.equal(await linkPull('old', url, 'Fix search', dir, () => pull), status === 'rejected')
  }
  await assert.rejects(inspectTrial('active', dir), /exact trial ID/)
})

test('follow-up covers the full workflow list, review-only failures and both sources of a missed budget', async t => {
  const dir = await fixture(t)
  const folder = join(dir, 'old')
  const path = join(folder, 'ai.json')
  const ai = JSON.parse(await readFile(path, 'utf8'))
  await writeFile(join(folder, 'case.json'), JSON.stringify({ title: 'Desk', performance: { interactions: [{ id: 'P4' }] } }))
  ai.workflowImprovements = ['one', 'two', 'three', 'four']
  ai.metrics = { performance: { results: [{ id: 'P1', pass: true }, { id: 'P2', pass: false }] } }
  await writeFile(path, JSON.stringify(ai))
  await mkdir(join(folder, 'review'))
  await writeFile(join(folder, 'review', 'perf-results.json'), JSON.stringify({ results: [{ id: 'P2', pass: false }, { id: 'P3', pass: false }] }))
  await writeFile(join(folder, 'review.json'), JSON.stringify({ failedCriteria: ['performance'] }))
  const { findings, report } = await inspectTrial('old', dir)
  assert.equal(findings.workflowImprovements4, 'four')
  assert.equal(findings.review1, 'performance')
  assert.deepEqual(Object.keys(findings['budget-P2']), ['developer', 'reviewer'])
  assert.ok(!findings['budget-P1'])
  assert.equal(findings['budget-P4'].developer, 'Measurement missing')
  await assert.rejects(checkFollowUp('old', dir), /Follow-up/)
  const start = original + '\n## Follow-up\n\n| workflowImprovements1, workflowImprovements2, workflowImprovements3 | proposed | Updated the skill. |\n'
  const rest = '| budget-P2, budget-P3, review1 | deferred | See the rejected performance review. |\n| budget-P4 | inconclusive | No trace available. Repeat the load check. |\n'
  const last = '| workflowImprovements4 | app | App-specific routing assumption. |\n'
  await writeFile(report, start + rest + '## Other\n' + last)
  await assert.rejects(checkFollowUp('old', dir), /Missing follow-up: workflowImprovements4/)
  await writeFile(report, start + rest + last.replace('app |', 'unknown |'))
  await assert.rejects(checkFollowUp('old', dir), /Invalid follow-up row/)
  await writeFile(report, start + rest + last + last)
  await assert.rejects(checkFollowUp('old', dir), /duplicate finding/)
  await writeFile(report, start + rest + last)
  assert.equal(await checkFollowUp('old', dir), 8)
  assert.equal(await readFile(report, 'utf8'), start + rest + last)
})

test('Codex and Claude share both the benchmark and fix workflows', async () => {
  for (const skill of ['c2n-fix', 'c2n-benchmark']) {
    const load = folder => readFile(new URL('../' + folder + '/skills/' + skill + '/SKILL.md', import.meta.url), 'utf8')
    assert.equal(await load('.agents'), await load('.claude'))
  }
})

test('untested final and independent results require attribution and a decision on confirmed c2n defects', async t => {
  const dir = await fixture(t)
  const folder = join(dir, 'old')
  const path = join(folder, 'ai.json')
  const ai = JSON.parse(await readFile(path, 'utf8'))
  ai.requirements = [
    { id: 'R1', firstAttempt: 'untested', final: 'pass', acceptance: 'pass' },
    { id: 'R2', final: 'untested' },
    { id: 'R3', final: 'pass', acceptance: 'blocked' },
    { id: 'R4', final: 'pass', acceptance: 'untested' }
  ]
  ai.checks = { final: { e2e: { scenarios: { S1: { tests: 0 } } } } }
  ai.metrics = { performance: { results: [{ id: 'P1', samples: 0, pass: false }] } }
  await writeFile(path, JSON.stringify(ai))
  await writeFile(join(folder, 'review.json'), JSON.stringify({
    requirements: [{ id: 'R3', result: 'blocked', notes: 'Browser missing' }],
    scenarios: [{ id: 'S2', result: 'blocked' }],
    baseline: [{ item: 'Keyboard', result: 'untested' }],
    checks: [{ id: 'layout', result: 'skipped' }]
  }))
  const { findings, investigate, report } = await inspectTrial('old', dir)
  assert.equal(findings['requirement-R3'].independent.notes, 'Browser missing')
  assert.deepEqual(investigate, ['requirement-R2', 'requirement-R3', 'requirement-R4',
    'review-scenarios-S2', 'review-baseline-1', 'review-checks-layout', 'scenario-S1', 'budget-P1'])
  const record = outcome => writeFile(report, original + '\n## Follow-up\n\n| Finding IDs | Outcome | Evidence |\n| --- | --- | --- |\n' +
    '| requirement-R2 | ' + outcome + ' | See isolated keyboard reproduction and decision. |\n' +
    '| ' + investigate.slice(1).join(', ') + ' | inconclusive | Browser missing. Retry in Chromium. |\n')
  for (const outcome of ['app', 'unsupported', 'deferred', 'resolved', 'proposed']) {
    await record(outcome)
    await assert.rejects(checkFollowUp('old', dir), /Investigate c2n attribution/)
  }
  await record('c2n-pending')
  await assert.rejects(checkFollowUp('old', dir), /Ask the user.*requirement-R2/)
  for (const outcome of ['not-c2n', 'already-fixed', 'c2n-approved', 'c2n-declined']) {
    await record(outcome)
    assert.equal(await checkFollowUp('old', dir), 8)
  }
  await writeFile(path, JSON.stringify({ ...ai, status: 'discovery-only' }))
  assert.deepEqual((await inspectTrial('old', dir)).investigate, [])
})

test('explicitly untested proposals need investigation even without a failed requirement', async t => {
  const dir = await fixture(t)
  const path = join(dir, 'old', 'ai.json')
  const ai = JSON.parse(await readFile(path, 'utf8'))
  ai.improvementProposals = [{ status: 'untested' }, { tested: false }, { tested: true }]
  await writeFile(path, JSON.stringify(ai))
  assert.deepEqual((await inspectTrial('old', dir)).investigate, ['improvementProposals1', 'improvementProposals2'])
})
