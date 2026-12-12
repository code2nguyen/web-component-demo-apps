#!/usr/bin/env node
import { readFile, readdir } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const apps = join(root, 'apps')
const filter = process.argv[2]
const rate = (requirements, field) => {
  const passes = requirements.filter(item => item[field] === 'pass').length
  return `${passes}/${requirements.length} (${Math.round(100 * passes / requirements.length)}%)`
}
const cell = value => String(value ?? '—').replaceAll('|', '\\|').replaceAll('\n', ' ')

const rows = []
for (const entry of await readdir(apps, { withFileTypes: true }).catch(() => [])) {
  if (!entry.isDirectory()) continue
  let ai
  try { ai = JSON.parse(await readFile(join(apps, entry.name, 'ai.json'), 'utf8')) } catch { continue }
  if (filter && ai.caseId !== filter) continue
  if (!['completed', 'blocked'].includes(ai.status)) continue
  rows.push(ai)
}
rows.sort((a, b) => a.trialId.localeCompare(b.trialId))
if (rows.length === 0) {
  console.log(filter ? `No completed trials for ${filter}.` : 'No completed trials yet.')
  process.exit(0)
}

console.log('| Trial | Case | Agent / model | Mode | c2n | First attempt | Final | Verdict | Corrections |')
console.log('| --- | --- | --- | --- | --- | --- | --- | --- | --- |')
for (const ai of rows) {
  console.log(`| ${[ai.trialId, ai.caseId, `${ai.agent} / ${ai.model}`, ai.mode, ai.c2nVersion, rate(ai.requirements, 'firstAttempt'), rate(ai.requirements, 'final'), ai.reviewer.verdict, ai.correctionCycles].map(cell).join(' | ')} |`)
}

const keys = new Map()
for (const ai of rows) {
  const key = `${ai.caseId} / ${ai.model} / c2n ${ai.c2nVersion}`
  const group = keys.get(key) ?? []
  group.push(ai)
  keys.set(key, group)
}
console.log('\nComparison groups (same case, model and c2n version):')
for (const [key, group] of keys) {
  const modes = new Set(group.map(row => row.mode))
  console.log(`- ${key}: ${group.length} trial(s), ${modes.size > 1 ? 'both conditions present' : 'one condition only'}`)
}
console.log('\nRates count every frozen case requirement; untested requirements remain in the denominator. Model version, test environment and tool availability still need review in each report before attributing differences to c2n tooling.')
