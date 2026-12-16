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
    // Unfinished trials (accepted, one recorded budget missed) carry the same c2n evidence.
    if (!['completed', 'unfinished'].includes(ai.status)) continue
    if (ai.trialId !== entry.name) throw new Error(`Trial ID mismatch in ${entry.name}`)
    const { title } = await readJson(join(folder, 'case.json'))
    reports.push({ trialId: ai.trialId, caseId: ai.caseId, title, finishedAt: ai.finishedAt,
      report: join(folder, 'REPORT.md') })
  }
  return reports.sort((a, b) => Date.parse(b.finishedAt) - Date.parse(a.finishedAt))
}

function fetchPull(number) {
  return JSON.parse(execFileSync('gh', ['api', `repos/${repo}/pulls/${number}`], { encoding: 'utf8' }))
}

export async function linkPull(trialId, url, scope, dir = apps, fetch = fetchPull) {
  const target = (await listReports(dir)).find(report => report.trialId === trialId)
  if (!target) throw new Error('Choose an exact completed or unfinished trial ID from list')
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
    else if (command === 'link' && !rest.length) {
      console.log(await linkPull(trialId, url, scope) ? 'Added PR link' : 'PR already linked')
    } else throw new Error('Usage: node tools/c2n-fix.mjs list | link <trial-id> <pr-url> "<findings addressed>"')
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
