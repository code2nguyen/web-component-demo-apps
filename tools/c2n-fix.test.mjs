import assert from 'node:assert/strict'
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { linkPull, listReports } from './c2n-fix.mjs'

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
  await assert.rejects(link('active', url, () => pull), /completed or unfinished trial/)
  await assert.rejects(link('../old', url, () => pull), /completed or unfinished trial/)
  await assert.rejects(link('old', url.replace(repo, 'other/repo'), () => pull), /Expected/)
  await assert.rejects(link('old', url, () => { throw Error('offline') }), /offline/)
  for (const patch of [{ state: 'closed' }, { html_url: url + '1' }, { base: { ...pull.base, ref: 'main' } },
    { base: { ...pull.base, repo: { full_name: 'other/repo' } } }]) {
    await assert.rejects(link('old', url, () => ({ ...pull, ...patch })), /open or merged/)
  }
  assert.equal(await readFile(join(dir, 'old', 'REPORT.md'), 'utf8'), original)
})
