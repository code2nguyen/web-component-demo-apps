#!/usr/bin/env node
import { readFile, readdir } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { componentCatalog, scanComponents } from './components.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const apps = join(root, 'apps')
const filter = process.argv[2]
const rate = (requirements, field) => {
  const passes = requirements.filter(item => item[field] === 'pass').length
  return `${passes}/${requirements.length} (${Math.round(100 * passes / requirements.length)}%)`
}
const stackOf = ai => ['frontend', 'backend', 'database'].map(layer => ai.stack?.layers?.[layer]?.choice ?? '?').join(' / ')
const cell = value => String(value ?? '—').replaceAll('|', '\\|').replaceAll('\n', ' ')

const frameworks = new Map()
const rows = []
const discoveryOnly = []
for (const entry of await readdir(apps, { withFileTypes: true }).catch(() => [])) {
  if (!entry.isDirectory()) continue
  let ai
  try { ai = JSON.parse(await readFile(join(apps, entry.name, 'ai.json'), 'utf8')) } catch { continue }
  if (filter && ai.caseId !== filter) continue
  // A discovery-only trial was stopped after the reveal: it counts in the
  // discovery table and nowhere else.
  if (ai.status === 'discovery-only') { discoveryOnly.push(ai); continue }
  if (!['completed', 'blocked', 'rejected'].includes(ai.status)) continue
  rows.push(ai)
}
rows.sort((a, b) => a.trialId.localeCompare(b.trialId))
if (rows.length === 0) {
  console.log(filter ? `No completed trials for ${filter}.` : 'No completed trials yet.')
  process.exit(0)
}

console.log('| Trial | Case | Stack (frontend / backend / db) | Agent / model | Mode | c2n | First attempt | Final | PO acceptance | Verdict | Corrections | App lines (custom) | UI share |')
console.log('| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |')
for (const ai of rows) {
  console.log(`| ${[ai.trialId, ai.caseId, stackOf(ai), `${ai.agent} / ${ai.model}`, ai.mode, ai.c2nVersion, rate(ai.requirements, 'firstAttempt'), rate(ai.requirements, 'final'), rate(ai.requirements, 'acceptance'), ai.reviewer.verdict, ai.correctionCycles, `${ai.metrics?.finalCodeSize?.appLines ?? '—'} (${(ai.customImplementations ?? []).length})`, ai.metrics?.finalCodeSize?.uiShare == null ? '—' : `${Math.round(ai.metrics.finalCodeSize.uiShare * 100)}%`].map(cell).join(' | ')} |`)
}

const keys = new Map()
for (const ai of rows) {
  const key = `${ai.caseId} / ${stackOf(ai)} / ${ai.model} / c2n ${ai.c2nVersion}`
  const group = keys.get(key) ?? []
  group.push(ai)
  keys.set(key, group)
}
console.log('\nComparison groups (same case, stack, model and c2n version):')
for (const [key, group] of keys) {
  const modes = new Set(group.map(row => row.mode))
  console.log(`- ${key}: ${group.length} trial(s), ${modes.size > 1 ? 'both conditions present' : 'one condition only'}`)
}
for (const ai of rows) {
  const name = ai.stack?.layers?.frontend?.choice ?? '?'
  const item = frameworks.get(name) ?? { trials: 0, first: 0, final: 0, total: 0 }
  item.trials++
  item.total += ai.requirements.length
  item.first += ai.requirements.filter(r => r.firstAttempt === 'pass').length
  item.final += ai.requirements.filter(r => r.final === 'pass').length
  frameworks.set(name, item)
}
console.log('\nBy frontend framework (descriptive; cases differ):')
for (const [name, item] of frameworks) console.log(`- ${name}: ${item.trials} trial(s), first attempt ${Math.round(100 * item.first / item.total)}%, final ${Math.round(100 * item.final / item.total)}%`)
// The same component proposed by independent trials is the strongest signal for c2n.
const proposed = new Map()
for (const ai of rows) for (const p of ai.componentProposals ?? []) {
  const item = proposed.get(p.name) ?? { trials: new Set(), stacks: new Set(), occurrences: 0, summaries: [] }
  item.trials.add(ai.trialId)
  item.stacks.add(ai.stack?.layers?.frontend?.choice ?? '?')
  item.occurrences += p.occurrences?.length ?? 0
  item.summaries.push(p.summary)
  proposed.set(p.name, item)
}
if (proposed.size) {
  console.log('\nProposed c2n components (most independent trials first):')
  console.log('| Component | Trials | Frontends | Repeats in code | First summary |')
  console.log('| --- | --- | --- | --- | --- |')
  for (const [name, item] of [...proposed].sort((a, b) => b[1].trials.size - a[1].trials.size || b[1].occurrences - a[1].occurrences)) {
    console.log(`| ${[name, item.trials.size, [...item.stacks].join(', '), item.occurrences, item.summaries[0]].map(cell).join(' | ')} |`)
  }
}
// How much of the c2n catalog the trials exercise: the benchmark only measures what apps use.
const config = JSON.parse(await readFile(join(root, 'benchmark.config.json'), 'utf8'))
const catalog = componentCatalog(config)
if (catalog) {
  const usedBy = new Map()
  for (const ai of rows) {
    const used = ai.componentUsage?.used ?? (await scanComponents(join(apps, ai.trialId), config).catch(() => null))?.used ?? []
    for (const tag of used) usedBy.set(tag, (usedBy.get(tag) ?? 0) + 1)
  }
  console.log(`\nc2n catalog coverage: ${usedBy.size} of ${catalog.size} components used by at least one trial (${Math.round(100 * usedBy.size / catalog.size)}%).`)
  console.log('| Family | Tier | Used | Never used |')
  console.log('| --- | --- | --- | --- |')
  for (const [family, entry] of Object.entries(catalog.settings.families)) {
    const unused = entry.tags.filter(tag => !usedBy.has(tag))
    console.log(`| ${[family, entry.tier, `${entry.tags.length - unused.length}/${entry.tags.length}`, unused.length > 8 ? `${unused.slice(0, 8).join(', ')}, … (${unused.length})` : unused.join(', ') || '—'].map(cell).join(' | ')} |`)
  }
}
// Discovery: expected components found before the reveal. Comparing docs with assisted
// trials of the same case shows what the c2n skill and MCP add; miss causes show where they fail.
const discovered = [...rows, ...discoveryOnly].filter(ai => ai.discovery?.expected).sort((a, b) => a.trialId.localeCompare(b.trialId))
if (discovered.length) {
  console.log('\nc2n component discovery before the reveal (first attempt):')
  console.log('| Trial | Case | Mode | Found | Centerpiece | Feature | Focus | Surface | Experience | Misses: not searched / not found / rejected / misused |')
  console.log('| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |')
  for (const ai of discovered) {
    const kind = name => { const k = ai.discovery.byKind[name]; return k ? `${k.found}/${k.expected}` : '—' }
    const causes = ['not-searched', 'not-found', 'found-rejected', 'found-misused'].map(cause => (ai.discoveryReview ?? []).filter(r => r.cause === cause).length).join(' / ')
    console.log(`| ${[ai.trialId, ai.caseId, ai.mode, `${ai.discovery.found}/${ai.discovery.expected} (${Math.round(100 * ai.discovery.rate)}%)`, kind('centerpiece'), kind('feature'), kind('focus'), kind('surface'), kind('experience'), causes].map(cell).join(' | ')} |`)
  }
  for (const mode of ['docs', 'assisted']) {
    const group = discovered.filter(ai => ai.mode === mode)
    if (group.length) console.log(`- ${mode}: ${group.length} trial(s), ${Math.round(100 * group.reduce((n, ai) => n + ai.discovery.found, 0) / group.reduce((n, ai) => n + ai.discovery.expected, 0))}% of expected components found unaided`)
  }
  console.log('In assisted trials, "not found" misses are failures of the c2n skill or MCP to surface a component; "not searched" misses mean the agent never recognised the need, which recipes in the skill can address.')
}
console.log('\nFinal counts requirements passed by the developer tests; PO acceptance counts requirements passed by the Product Owner blind acceptance run. A gap between them shows misread or untested requirements.')
console.log('\nRates count every frozen case requirement; untested requirements remain in the denominator. Model version, test environment and tool availability still need review in each report before attributing differences to c2n tooling.')
