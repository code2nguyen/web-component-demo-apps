// Performance budgets: validate a case's declared interactions and evaluate
// the measurements written by templates/perf/perf-helpers.js.
import { readFile } from 'node:fs/promises'

const fail = message => { throw new Error(message) }

export const performanceLevel = (caseData, config) => config.complexity?.[caseData.complexity]?.performance ?? null
export const performanceRequired = (caseData, config) => Boolean(performanceLevel(caseData, config) || caseData.performance?.interactions?.length)

export function budgetFor(interaction, config) {
  const defaults = config.performance.kinds[interaction.kind]?.budget ?? {}
  return { ...defaults, ...(interaction.budget ?? {}) }
}

export function validatePerformance(caseData, config) {
  const settings = config?.performance
  if (!settings) return
  const level = performanceLevel(caseData, config)
  const perf = caseData.performance
  if (!level && !perf?.interactions?.length) return
  if (!perf || !Number.isInteger(perf.datasetRecords)) fail('Case needs performance.datasetRecords (records loaded by npm run seed:perf)')
  if (level && perf.datasetRecords < level.minDatasetRecords) fail(`A ${caseData.complexity} case measures performance on at least ${level.minDatasetRecords} records`)
  const interactions = perf.interactions ?? fail('Case needs performance.interactions')
  const scenarioIds = new Set(caseData.testScenarios.map(s => s.id))
  const seen = new Set()
  for (const item of interactions) {
    if (!/^P[1-9][0-9]*$/.test(item.id ?? '') || seen.has(item.id)) fail('performance.interactions need unique IDs P1, P2, ...')
    seen.add(item.id)
    if (!settings.kinds[item.kind]) fail(`Interaction ${item.id} kind must be one of: ${Object.keys(settings.kinds).join(', ')}`)
    if (!item.description?.trim()) fail(`Interaction ${item.id} needs a description of the exact user action and the visible result`)
    if (!item.scenarioIds?.length || item.scenarioIds.some(id => !scenarioIds.has(id))) fail(`Interaction ${item.id} needs scenarioIds naming the scenarios it belongs to`)
    const defaults = settings.kinds[item.kind].budget
    for (const [key, value] of Object.entries(item.budget ?? {})) {
      if (!(key in defaults) || typeof value !== 'number') fail(`Interaction ${item.id} budget key ${key} is not a ${item.kind} budget (${Object.keys(defaults).join(', ')})`)
      if (value > defaults[key]) fail(`Interaction ${item.id} budget ${key}=${value} is looser than the default ${defaults[key]}; budgets may only be stricter`)
    }
  }
  if (level) {
    if (interactions.length < level.minInteractions) fail(`A ${caseData.complexity} case declares at least ${level.minInteractions} performance interactions`)
    const kinds = new Set(interactions.map(i => i.kind))
    for (const kind of level.requiredKinds) if (!kinds.has(kind)) fail(`A ${caseData.complexity} case needs a ${kind} performance interaction`)
  }
}

export function renderPerformance(caseData, config) {
  const perf = caseData.performance
  if (!perf?.interactions?.length) return `## Performance targets\n\nInteraction p95: ${perf?.interactionP95Ms ?? 'not specified'} ms. Initial load p95: ${perf?.initialLoadP95Ms ?? 'not specified'} ms. Dataset: ${perf?.datasetRecords ?? caseData.data.seedRecords} records.\n\n`
  const describe = budget => Object.entries(budget).map(([key, value]) => `${key} ≤ ${value}`).join(', ')
  const rows = perf.interactions.map(i => `| ${i.id} | ${i.kind} | ${i.description} | ${i.scenarioIds.join(', ')} | ${describe(budgetFor(i, config))} |`).join('\n')
  return `## Performance: smooth with large data\n\nUsers must feel every interaction as instant and smooth with ${perf.datasetRecords.toLocaleString('en')} records loaded by \`npm run seed:perf\`. Design for it from the start: server-side or indexed filtering and sorting, pagination or virtualization for long lists and grids, no layout thrash, no long main-thread tasks during input, code splitting for heavy screens. Measure, do not guess.\n\n| ID | Kind | Interaction | Scenarios | Budget (p95, ${config.performance.cpuThrottle}x CPU throttling) |\n| --- | --- | --- | --- | --- |\n${rows}\n\nEvery interaction also keeps input-to-paint (inpP95Ms) ≤ ${config.performance.inpP95Ms} ms. Write one measurement per ID in \`perf/*.perf.js\` with the helpers in \`perf/helpers.js\` (\`measureInteraction\`, \`measureScroll\`, \`measureLoad\`), run \`npm run seed:perf\` and record results with \`node tools/trial.mjs perf <trial-id>\`. Report a missed budget honestly with its cause and the c2n component involved.\n\n`
}

const metricKeys = { interaction: ['completeP95Ms'], scroll: ['frameP95Ms', 'droppedPct'], load: ['lcpP95Ms', 'clsMax', 'usableP95Ms'] }

export async function evaluatePerformance(file, caseData, config) {
  const settings = config.performance
  const lines = (await readFile(file, 'utf8').catch(() => '')).split('\n').filter(Boolean).map(line => JSON.parse(line))
  const results = []
  for (const interaction of caseData.performance?.interactions ?? []) {
    const type = settings.kinds[interaction.kind].type
    const budget = budgetFor(interaction, config)
    const measured = lines.filter(line => line.id === interaction.id && line.project === settings.measureProject).at(-1)
    const problems = []
    if (!measured) problems.push(`not measured on the ${settings.measureProject} project`)
    else {
      if (measured.type !== type) problems.push(`measured as ${measured.type}, expected ${type}`)
      if ((measured.samples ?? 0) < settings.minSamples[type]) problems.push(`${measured.samples} samples, need ${settings.minSamples[type]}`)
      if (type === 'scroll' && !measured.movedPx) problems.push('the scroller did not move')
      for (const [key, limit] of Object.entries(budget)) if (!(measured[key] <= limit)) problems.push(`${key} ${measured[key]} > ${limit}`)
      if (type === 'interaction' && !(measured.inpP95Ms <= settings.inpP95Ms)) problems.push(`inpP95Ms ${measured.inpP95Ms} > ${settings.inpP95Ms}`)
    }
    const values = measured ? Object.fromEntries([...metricKeys[type], ...(type === 'interaction' ? ['completeP50Ms', 'inpP95Ms', 'blockingP95Ms'] : [])].map(key => [key, measured[key] ?? null])) : null
    const mobile = lines.filter(line => line.id === interaction.id && line.project !== settings.measureProject).at(-1)
    results.push({ id: interaction.id, kind: interaction.kind, budget, measured: values, samples: measured?.samples ?? 0, mobile: mobile ? Object.fromEntries(metricKeys[type].map(key => [key, mobile[key] ?? null])) : null, pass: problems.length === 0, problems })
  }
  const environment = lines[0] ? { cpuThrottle: lines[0].cpuThrottle, cpu: lines[0].cpu, viewport: lines.find(l => l.project === settings.measureProject)?.viewport ?? null } : null
  const worst = (types, key) => {
    const values = results.filter(r => types.includes(settings.kinds[r.kind].type) && r.measured?.[key] != null).map(r => r.measured[key])
    return values.length ? Math.max(...values) : null
  }
  return { results, environment, allPassed: results.length > 0 && results.every(r => r.pass), interactionP95Ms: worst(['interaction'], 'completeP95Ms'), initialLoadP95Ms: worst(['load'], 'usableP95Ms'), samplesFile: null }
}
