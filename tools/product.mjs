// A product in use: each case declares who uses it (personas with seed
// accounts), the history and workflow states its seed data must show, one
// end-to-end lifecycle journey across roles and screens, a first run with an
// empty account, and the system pages nobody specifies (not found, forbidden,
// session expired, server unavailable).
import { designApplies } from './design.mjs'

const fail = message => { throw new Error(message) }
const text = value => typeof value === 'string' && value.trim().length > 0

export const productApplies = (caseData, config) => Boolean(config?.product) && designApplies(caseData, config)

export function validateProduct(caseData, config) {
  if (!productApplies(caseData, config)) return
  const settings = config.product
  const level = settings.levels[caseData.complexity]
  const product = caseData.product ?? fail('Case needs product: personas, history, states, examples, lifecycle, firstRun and systemPages (the product as people really use it)')

  const personas = product.personas
  if (!Array.isArray(personas) || !personas.length) fail('product.personas needs one named user per role')
  const logins = new Set()
  for (const persona of personas) {
    if (!text(persona?.name) || !text(persona.about)) fail('Each persona needs name and about (their job and what they come to do)')
    if (!caseData.users.roles.includes(persona.role)) fail(`Persona ${persona.name} has unknown role ${persona.role}`)
    if (!settings.workloads[persona.workload]) fail(`Persona ${persona.name} workload must be one of: ${Object.keys(settings.workloads).join(', ')}`)
    if (!caseData.auth.seedAccounts.some(account => account.login === persona.login && account.role === persona.role)) fail(`Persona ${persona.name} needs a login listed in auth.seedAccounts with role ${persona.role}`)
    if (logins.has(persona.login)) fail(`Two personas share the login ${persona.login}`)
    logins.add(persona.login)
  }
  for (const role of caseData.users.roles) if (!personas.some(p => p.role === role)) fail(`product.personas needs a persona for role ${role}`)
  for (const workload of settings.requiredWorkloads) if (!personas.some(p => p.workload === workload)) fail(`product.personas needs a persona with workload ${workload}: ${settings.workloads[workload]}`)

  if (!Number.isInteger(product.history?.months) || !text(product.history.description)) fail('product.history needs months and description (what happened over that time)')
  if (product.history.months < level.minHistoryMonths) fail(`A ${caseData.complexity} case seeds at least ${level.minHistoryMonths} month(s) of history; it has ${product.history.months}`)

  const states = product.states
  if (!Array.isArray(states) || states.length < settings.minStates) fail(`product.states needs at least ${settings.minStates} workflow states of the main record, each with its share of the seed`)
  if (states.some(s => !text(s?.state) || !Number.isInteger(s.share) || s.share < 1) || new Set(states.map(s => s.state)).size !== states.length) fail('product.states entries need a unique state and a share of at least 1 (percent)')
  if (states.reduce((sum, s) => sum + s.share, 0) !== 100) fail('product.states shares must add up to 100')

  const examples = product.examples
  if (!Array.isArray(examples) || examples.length < settings.minExamples || examples.some(e => !text(e))) fail(`product.examples needs at least ${settings.minExamples} record titles as they would read in this domain`)
  const placeholder = new RegExp(settings.placeholderPattern, 'i')
  for (const example of examples) if (placeholder.test(example)) fail(`product.examples "${example}" reads like placeholder text; write what a real user would have typed`)

  const scenarios = new Map(caseData.testScenarios.map(s => [s.id, s]))
  const screens = new Set((caseData.ui?.screens ?? []).map(s => s.id))
  const lifecycle = product.lifecycle
  if (!Array.isArray(lifecycle) || !lifecycle.length) fail('product.lifecycle needs at least one { scenarioId, roles, screens }: a journey that follows one record through the product')
  const minRoles = Math.min(settings.lifecycle.minRoles, caseData.users.roles.length)
  for (const item of lifecycle) {
    const scenario = scenarios.get(item?.scenarioId) ?? fail(`product.lifecycle names unknown scenario ${item?.scenarioId}`)
    if (scenario.steps.length < level.minLifecycleSteps) fail(`Lifecycle scenario ${scenario.id} needs at least ${level.minLifecycleSteps} steps; it has ${scenario.steps.length}`)
    if (new Set(scenario.requirementIds).size < settings.lifecycle.minRequirements) fail(`Lifecycle scenario ${scenario.id} must cover at least ${settings.lifecycle.minRequirements} requirements; a lifecycle crosses features`)
    if (!Array.isArray(item.roles) || item.roles.some(r => !caseData.users.roles.includes(r)) || new Set(item.roles).size < minRoles) fail(`Lifecycle scenario ${scenario.id} needs roles naming at least ${minRoles} role(s) of this case`)
    if (!Array.isArray(item.screens) || item.screens.some(s => !screens.has(s)) || new Set(item.screens).size < settings.lifecycle.minScreens) fail(`Lifecycle scenario ${scenario.id} needs screens naming at least ${settings.lifecycle.minScreens} ui.screens it passes through`)
  }

  const first = product.firstRun
  const firstScenario = scenarios.get(first?.scenarioId) ?? fail('product.firstRun needs { scenarioId, persona }: the journey of a user with no data yet')
  const newcomer = personas.find(p => p.name === first.persona) ?? fail(`product.firstRun persona ${first.persona} is not in product.personas`)
  if (newcomer.workload !== 'new') fail(`product.firstRun persona ${newcomer.name} must have workload new (an account with no records)`)
  if (lifecycle.some(item => item.scenarioId === firstScenario.id)) fail('The first-run scenario and a lifecycle scenario must be different journeys')

  const pages = product.systemPages
  if (!Array.isArray(pages)) fail('product.systemPages must be a list of { page, behaviour }')
  for (const page of pages) if (!settings.systemPages[page?.page] || !text(page.behaviour)) fail(`product.systemPages entries need a page from: ${Object.keys(settings.systemPages).join(', ')} and its behaviour in this product`)
  const authorization = caseData.requirements.some(r => r.areas?.includes('authorization'))
  for (const [id, page] of Object.entries(settings.systemPages)) {
    if (page.when === 'authorization' && !authorization) continue
    if (!pages.some(p => p.page === id)) fail(`product.systemPages needs ${id}: ${page.text}`)
  }
  if (/\bc2-[a-z]/.test(JSON.stringify(product))) fail('product must not name c2- tags; describe people, data and behaviour')
}

const list = values => values.map(value => `- ${value}`).join('\n')

export function renderProduct(caseData, config) {
  if (!productApplies(caseData, config) || !caseData.product) return ''
  const settings = config.product
  const product = caseData.product
  const personas = list(product.personas.map(p => `**${p.name}** (${p.role}, ${p.login}) — ${p.about} Workload: ${p.workload}. ${settings.workloads[p.workload]}`))
  const states = list(product.states.map(s => `${s.state}: about ${s.share}% of records`))
  const lifecycle = list(product.lifecycle.map(item => `${item.scenarioId}: roles ${item.roles.join(', ')}; screens ${item.screens.join(', ')}`))
  const pages = list(product.systemPages.map(p => `**${p.page}** — ${settings.systemPages[p.page].text} In this product: ${p.behaviour}`))
  return `## A product in use\n\n${settings.rule}\n\n### People\n\nSeed these people as accounts and sign in as them in tests. Their names, not the role names, appear wherever the product shows a person.\n\n${personas}\n\n### Lived-in data\n\n${settings.seedGuidance}\n\n- History: ${product.history.months} month(s). ${product.history.description}\n- Workflow states of the main record:\n${states.replace(/^/gm, '  ')}\n- Records read like these, in the wording of the domain:\n${list(product.examples.map(e => `"${e}"`)).replace(/^/gm, '  ')}\n\n### Lifecycle\n\n${settings.lifecycle.rule}\n\n${lifecycle}\n\n### First run\n\n${settings.firstRun} Scenario ${product.firstRun.scenarioId}, as ${product.firstRun.persona}.\n\n### System pages\n\n${settings.systemPagesRule}\n\n${pages}\n\n`
}
