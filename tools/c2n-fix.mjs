#!/usr/bin/env node
import { execFileSync } from 'node:child_process'
import { readFile, readdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const repo = 'code2nguyen/web-components'
const prefix = `https://github.com/${repo}/pull/`
const apps = fileURLToPath(new URL('../apps/', import.meta.url))
const readJson = async path => JSON.parse(await readFile(path, 'utf8'))

export async function listReports(dir = apps) {
  const reports = []
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue
    const folder = join(dir, entry.name)
    const ai = await readJson(join(folder, 'ai.json'))
    if (!['completed', 'unfinished', 'rejected', 'blocked', 'discovery-only'].includes(ai.status)) continue
    if (ai.trialId !== entry.name) throw new Error(`Trial ID mismatch in ${entry.name}`)
    const { title } = await readJson(join(folder, 'case.json'))
    reports.push({ trialId: ai.trialId, status: ai.status, caseId: ai.caseId, title, finishedAt: ai.finishedAt,
      report: join(folder, 'REPORT.md') })
  }
  return reports.sort((a, b) => Date.parse(b.finishedAt) - Date.parse(a.finishedAt))
}

async function selected(trialId, dir) {
  const target = (await listReports(dir)).find(report => report.trialId === trialId)
  if (!target) throw new Error('Choose an exact trial ID from list')
  return target
}

async function optionalJson(path) {
  try { return await readJson(path) } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
}

// The summary is abridged. Keep each structured finding addressable even when
// several findings share one fix or the report already has a library link.
export async function inspectTrial(trialId, dir = apps) {
  const target = await selected(trialId, dir)
  const folder = join(dir, trialId)
  const ai = await readJson(join(folder, 'ai.json'))
  const spec = await readJson(join(folder, 'case.json'))
  const review = await optionalJson(join(folder, 'review.json'))
  const independent = await optionalJson(join(folder, 'review', 'perf-results.json'))
  const findings = Object.create(null)
  const investigate = new Set()
  const untested = result => ['untested', 'blocked', 'skipped', 'unverified', 'not-run'].includes(result)
  const add = (name, items) => {
    if (items == null) return
    if (!Array.isArray(items)) throw new Error('Expected a list for ' + name)
    for (const [i, item] of items.entries()) findings[name + (i + 1)] = item
  }
  for (const field of ['improvementProposals', 'componentProposals', 'workflowImprovements', 'apiMistakes',
    'discoveryReview', 'componentFallbacks', 'customImplementations', 'nativeElements', 'measurementNotes']) add(field, ai[field])
  if (ai.metrics?.designDetector?.findings > 0) findings.design = ai.metrics.designDetector
  add('pattern', ai.repeatedPatterns?.candidates)
  add('review', review?.failedCriteria)
  for (const [tool, entry] of Object.entries(ai.toolingReview ?? {})) {
    if (entry?.finding || entry?.proposal) findings[tool] = entry
  }
  for (const [id, item] of Object.entries(findings)) {
    if (item?.tested === false || untested(item?.status) || untested(item?.result)) investigate.add(id)
  }
  if (ai.status !== 'discovery-only') {
    // A passing developer check cannot fill a gap in independent coverage.
    // Ignore historical first-attempt gaps that were tested by the final round.
    for (const item of ai.requirements ?? []) {
      const key = 'requirement-' + item.id
      if (!item.final || untested(item.final) || untested(item.acceptance)) investigate.add(key)
      if (item.final !== 'pass' || investigate.has(key)) findings[key] = item
    }
    for (const group of ['requirements', 'scenarios', 'baseline', 'checks']) {
      for (const [index, item] of (review?.[group] ?? []).entries()) {
        if (item.result && !untested(item.result)) continue
        const key = group === 'requirements' ? 'requirement-' + item.id : 'review-' + group + '-' + (item.id ?? index + 1)
        findings[key] = { ...findings[key], independent: item }
        investigate.add(key)
      }
    }
    for (const [id, item] of Object.entries(ai.checks?.final?.e2e?.scenarios ?? {})) {
      if (item.tests === 0 || untested(item.result)) {
        findings['scenario-' + id] = item
        investigate.add('scenario-' + id)
      }
    }
    for (const { id } of spec.performance?.interactions ?? []) {
      if (!ai.metrics?.performance?.results?.some(result => result.id === id)) {
        findings['budget-' + id] = { developer: 'Measurement missing' }
        investigate.add('budget-' + id)
      }
    }
    for (const [source, results] of [['developer', ai.metrics?.performance?.results], ['reviewer', independent?.results]]) {
      for (const result of results ?? []) {
        const key = 'budget-' + result.id
        const missing = result.samples === 0 || untested(result.result) ||
          Object.keys(result.budget ?? {}).some(metric => result.measured?.[metric] == null)
        if (missing) investigate.add(key)
        if (!result.pass || missing) (findings[key] ??= {})[source] = result
      }
    }
  }
  const report = await readFile(target.report, 'utf8')
  return { ...target, sections: report.match(/^##+ .+$/gm) ?? [], artifacts: await readdir(folder),
    statusNote: ai.statusNote, componentProposalsNote: ai.componentProposalsNote, reviewRounds: ai.reviewRounds, investigate: [...investigate], findings }
}

export async function checkFollowUp(trialId, dir = apps) {
  const { report, findings, investigate } = await inspectTrial(trialId, dir)
  const sections = (await readFile(report, 'utf8')).split(/^## Follow-up\s*$/m)
  if (sections.length !== 2) throw new Error('Expected one Follow-up section in REPORT.md')
  const rows = sections[1].split(/^## /m)[0].split('\n')
  const remaining = new Set(Object.keys(findings))
  const pending = []
  const triage = ['not-c2n', 'inconclusive', 'already-fixed', 'c2n-pending', 'c2n-approved', 'c2n-declined']
  for (const row of rows) {
    const match = row.match(/^\|\s*([^|]+)\|\s*([a-z][a-z0-9-]*)\s*\|\s*(\S.*)\|\s*$/)
    if (!match) {
      if (/^\|/.test(row) && !/^\|\s*(Finding IDs\s*\||[-:])/.test(row)) throw new Error('Invalid follow-up row: ' + row)
      continue
    }
    const outcome = match[2]
    if (![...triage, 'proposed', 'resolved', 'app', 'deferred', 'unsupported'].includes(outcome)) {
      throw new Error('Invalid follow-up row: ' + row)
    }
    for (const id of match[1].split(',').map(s => s.trim())) {
      if (investigate.includes(id) && !triage.includes(outcome)) {
        throw new Error('Investigate c2n attribution before closing ' + id)
      }
      if (outcome === 'c2n-pending') pending.push(id)
      if (!remaining.delete(id)) throw new Error('Unknown or duplicate finding: ' + id)
    }
  }
  if (pending.length) throw new Error('Ask the user whether to fix confirmed c2n issues: ' + pending.join(', '))
  if (remaining.size) throw new Error('Missing follow-up: ' + [...remaining].join(', '))
  return Object.keys(findings).length
}

function fetchPull(number) {
  return JSON.parse(execFileSync('gh', ['api', `repos/${repo}/pulls/${number}`], { encoding: 'utf8' }))
}

export async function linkPull(trialId, url, scope, dir = apps, fetch = fetchPull) {
  const target = await selected(trialId, dir)
  const number = url?.startsWith(prefix) && url.slice(prefix.length)
  if (!/^[1-9]\d*$/.test(number)) throw new Error(`Expected ${prefix}<number>`)
  if (!scope?.trim() || /[\r\n]/.test(scope)) throw new Error('Provide a one-line description of the findings addressed')
  const pr = await fetch(number)
  if (pr.html_url !== url || pr.base?.repo?.full_name !== repo || pr.base.ref !== 'develop' ||
      (pr.state !== 'open' && !pr.merged_at)) {
    throw new Error('Expected an open or merged web-components PR targeting develop')
  }
  const report = await readFile(target.report, 'utf8')
  const heading = '## Upstream pull requests'
  const line = `- [web-components#${number}](${url}) — ${scope.trim()}`
  if (report.includes(`](${url})`)) return false
  // Keep the link outside the runner-managed skill and MCP recommendation block.
  const next = report.split('\n').includes(heading)
    ? report.replace(/^## Upstream pull requests$/m, () => heading + '\n' + line)
    : report.trimEnd() + '\n\n' + heading + '\n\n' + line + '\n'
  await writeFile(target.report, next)
  return true
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [command, trialId, url, scope, ...rest] = process.argv.slice(2)
  try {
    if (command === 'list') console.log(JSON.stringify(await listReports(), null, 2))
    else if (command === 'inspect' && !url) console.log(JSON.stringify(await inspectTrial(trialId), null, 2))
    else if (command === 'check' && !url) console.log('Findings covered:', await checkFollowUp(trialId))
    else if (command === 'link' && !rest.length) {
      console.log(await linkPull(trialId, url, scope) ? 'Added PR link' : 'PR already linked')
    } else throw new Error('Usage: node tools/c2n-fix.mjs list | inspect <trial-id> | check <trial-id> | link <trial-id> <pr-url> "<findings addressed>"')
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
